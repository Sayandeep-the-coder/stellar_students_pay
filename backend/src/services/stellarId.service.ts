import { User } from '../models/user.model.js';

// In-memory federation map (Phase 1)
// Phase 2: migrate to Redis
const federationMap = new Map<string, string>(); // stellarId → publicKey
const reverseMap = new Map<string, string>();     // publicKey → stellarId

/**
 * Stellar ID generation, uniqueness validation, and Federation Protocol service.
 */
export class StellarIdService {
  /**
   * Generate a Stellar ID from username and college code.
   * Format: username@collegecode.stellar
   */
  static buildStellarId(username: string, collegeCode: string): string {
    return `${username.toLowerCase()}@${collegeCode.toLowerCase()}.stellar`;
  }

  /**
   * Generate a username from the user's name.
   * Removes spaces, lowercases, truncates to 20 chars.
   * Appends random digits if collision.
   */
  static async generateUsername(name: string, collegeCode: string): Promise<string> {
    // Base: first name lowercase, alphanumeric only
    let base = name.toLowerCase().split(' ')[0].replace(/[^a-z0-9]/g, '');
    if (base.length < 3) base = name.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 10);
    if (base.length < 3) base = 'user';

    // Try base first
    let candidate = base;
    let stellarId = this.buildStellarId(candidate, collegeCode);
    let exists = await User.findOne({ stellarId });

    if (!exists && !federationMap.has(stellarId)) {
      return candidate;
    }

    // Append random digits
    for (let i = 0; i < 20; i++) {
      const suffix = Math.floor(Math.random() * 9999).toString().padStart(4, '0');
      candidate = `${base}${suffix}`.substring(0, 20);
      stellarId = this.buildStellarId(candidate, collegeCode);
      exists = await User.findOne({ stellarId });
      if (!exists && !federationMap.has(stellarId)) {
        return candidate;
      }
    }

    throw new Error('Could not generate a unique Stellar ID. Try a different name.');
  }

  /**
   * Register a Stellar ID → publicKey mapping in the federation server.
   */
  static register(stellarId: string, publicKey: string): void {
    federationMap.set(stellarId, publicKey);
    reverseMap.set(publicKey, stellarId);
  }

  /**
   * Resolve a Stellar ID to a public key (Federation Protocol lookup).
   */
  static async resolve(stellarId: string): Promise<{
    stellar_address: string;
    account_id: string;
    memo_type: string;
    memo: string;
    name?: string;
    college?: string;
  } | null> {
    // Check in-memory first
    const publicKey = federationMap.get(stellarId);
    if (publicKey) {
      const user = await User.findOne({ stellarId });
      return {
        stellar_address: stellarId,
        account_id: publicKey,
        memo_type: 'text',
        memo: user ? `${user.name} · ${user.college}` : 'Stellar Student Pay',
        name: user?.name,
        college: user?.college,
      };
    }

    // Fallback to MongoDB
    const user = await User.findOne({ stellarId });
    if (user) {
      // Cache it
      federationMap.set(stellarId, user.stellarPublicKey);
      reverseMap.set(user.stellarPublicKey, stellarId);
      return {
        stellar_address: stellarId,
        account_id: user.stellarPublicKey,
        memo_type: 'text',
        memo: `${user.name} · ${user.college}`,
        name: user.name,
        college: user.college,
      };
    }

    return null;
  }

  /**
   * Reverse lookup: public key → Stellar ID.
   */
  static async reverseLookup(publicKey: string): Promise<string | null> {
    const cached = reverseMap.get(publicKey);
    if (cached) return cached;

    const user = await User.findOne({ stellarPublicKey: publicKey });
    if (user) {
      reverseMap.set(publicKey, user.stellarId);
      federationMap.set(user.stellarId, publicKey);
      return user.stellarId;
    }

    return null;
  }

  /**
   * Generate a unique referral code.
   */
  static generateReferralCode(name: string): string {
    const base = name.toUpperCase().replace(/[^A-Z]/g, '').substring(0, 5);
    const rand = Math.floor(Math.random() * 9999).toString().padStart(4, '0');
    return `${base}${rand}`;
  }

  /**
   * Load all federation mappings from MongoDB into memory (startup).
   */
  static async loadFederationCache(): Promise<void> {
    const users = await User.find({}, 'stellarId stellarPublicKey').lean();
    for (const user of users) {
      federationMap.set(user.stellarId, user.stellarPublicKey);
      reverseMap.set(user.stellarPublicKey, user.stellarId);
    }
    console.log(`[Federation] Loaded ${users.length} mappings into cache`);
  }
}
