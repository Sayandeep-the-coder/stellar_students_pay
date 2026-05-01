import crypto from 'crypto';

const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16;

/**
 * AES-256-CBC encryption for Stellar secret keys.
 * The wallet password is used to derive the encryption key.
 * Secret keys are encrypted at rest and only decrypted in RAM for signing.
 */
export class CryptoService {
  /**
   * Derive a 32-byte key from a passphrase using SHA-256.
   */
  private static deriveKey(passphrase: string): Buffer {
    return crypto.createHash('sha256').update(passphrase).digest();
  }

  /**
   * Encrypt plaintext with AES-256-CBC.
   * Returns "IV:CIPHERTEXT" (both hex-encoded).
   */
  static encrypt(plainText: string, passphrase: string): string {
    const key = this.deriveKey(passphrase);
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    let encrypted = cipher.update(plainText, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return `${iv.toString('hex')}:${encrypted}`;
  }

  /**
   * Decrypt "IV:CIPHERTEXT" with AES-256-CBC.
   * Returns the original plaintext.
   */
  static decrypt(cipherText: string, passphrase: string): string {
    const key = this.deriveKey(passphrase);
    const [ivHex, encrypted] = cipherText.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }
}
