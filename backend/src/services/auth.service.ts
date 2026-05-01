import bcrypt from 'bcrypt';
import { User, IUser } from '../models/user.model.js';
import { stellarService } from './stellar.service.js';
import { CryptoService } from './crypto.service.js';
import { StellarIdService } from './stellarId.service.js';
import { generateToken } from '../middleware/auth.middleware.js';
import { contractQueue } from '../queues/contract.queue.js';

const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS || '12');
const PLATFORM_SECRET_KEY = process.env.PLATFORM_SECRET_KEY || '';
const INITIAL_FUND_XLM = '2'; // Minimum to activate + small reserve

export interface RegisterInput {
  name: string;
  phone: string;
  email: string;
  password: string;
  walletPassword: string;
  college: string;
  collegeCode: string;
  year?: number;
  referralCode?: string;
}

export interface LoginInput {
  phone: string;
  password: string;
}

/**
 * Authentication service.
 * Handles the complete 10-step registration flow and login.
 */
export class AuthService {
  /**
   * Register a new student.
   * Steps:
   * 1. Hash app password (bcrypt)
   * 2. Hash wallet password (bcrypt)
   * 3. Generate Stellar keypair
   * 4. Encrypt secret key with wallet password (AES-256)
   * 5. Generate Stellar ID
   * 6. Save user to MongoDB
   * 7. Register in Federation Server
   * 8. Fund wallet (Stellar account activation)
   * 9. Queue signup bonus (RewardVault contract)
   * 10. Return JWT + Stellar ID + publicKey
   */
  static async register(input: RegisterInput) {
    // Check if phone or email already exists
    const existingPhone = await User.findOne({ phone: input.phone });
    if (existingPhone) throw new Error('Phone number already registered');

    const existingEmail = await User.findOne({ email: input.email });
    if (existingEmail) throw new Error('Email already registered');

    // Step 1: Hash app password
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    // Step 2: Hash wallet password
    const walletPasswordHash = await bcrypt.hash(input.walletPassword, BCRYPT_ROUNDS);

    // Step 3: Generate Stellar keypair
    const { publicKey, secretKey } = stellarService.generateKeypair();

    // Step 4: Encrypt secret key with wallet password
    const encryptedSecretKey = CryptoService.encrypt(secretKey, input.walletPassword);

    // Step 5: Generate Stellar ID
    const username = await StellarIdService.generateUsername(input.name, input.collegeCode);
    const stellarId = StellarIdService.buildStellarId(username, input.collegeCode);

    // Generate referral code
    const referralCode = StellarIdService.generateReferralCode(input.name);

    // Step 5.5: Check referral validity
    let referredBy = null;
    if (input.referralCode) {
      const referrer = await User.findOne({ referralCode: input.referralCode });
      if (!referrer) {
        throw new Error('Invalid referral code');
      }
      referredBy = referrer._id;
      console.log(`[Auth] User referred by: ${referrer.stellarId}`);
    }

    // Step 6: Save user to MongoDB
    const user = await User.create({
      name: input.name,
      phone: input.phone,
      email: input.email.toLowerCase(),
      passwordHash,
      walletPasswordHash,
      college: input.college,
      collegeCode: input.collegeCode.toLowerCase(),
      year: input.year,
      stellarId,
      stellarPublicKey: publicKey,
      encryptedSecretKey,
      referralCode,
      referredBy,
    });

    // Step 7: Register in Federation Server
    StellarIdService.register(stellarId, publicKey);

    // Step 8: Fund wallet (account activation)
    if (PLATFORM_SECRET_KEY) {
      try {
        await stellarService.fundAccount(publicKey, INITIAL_FUND_XLM, PLATFORM_SECRET_KEY);
        console.log(`[Auth] Funded ${stellarId} with ${INITIAL_FUND_XLM} XLM`);
      } catch (error) {
        console.error(`[Auth] Failed to fund ${stellarId} via platform wallet:`, error);
        // Fallback to friendbot on testnet
        try {
          await stellarService.fundWithFriendbot(publicKey);
          console.log(`[Auth] Funded ${stellarId} via Friendbot`);
        } catch (fbError) {
          console.error(`[Auth] Friendbot fallback failed for ${stellarId}:`, fbError);
        }
      }
    } else {
      console.warn('[Auth] No PLATFORM_SECRET_KEY set — using Friendbot for activation');
      try {
        await stellarService.fundWithFriendbot(publicKey);
        console.log(`[Auth] Funded ${stellarId} via Friendbot`);
      } catch (fbError) {
        console.error(`[Auth] Friendbot failed for ${stellarId}:`, fbError);
      }
    }

    // Step 9: Queue signup bonus (async contract call)
    try {
      await contractQueue.add('signup_bonus', {
        type: 'signup_bonus',
        studentPublicKey: publicKey,
        studentStellarId: stellarId,
        userId: user._id!.toString(),
      });
    } catch (error) {
      console.error('[Auth] Failed to queue signup bonus:', error);
    }

    // Step 10: Generate JWT
    const token = generateToken(user);

    return {
      token,
      user: {
        id: user._id,
        name: user.name,
        stellarId: user.stellarId,
        publicKey: user.stellarPublicKey,
        college: user.college,
        referralCode: user.referralCode,
      },
    };
  }

  /**
   * Login with phone + password.
   */
  static async login(input: LoginInput) {
    const user = await User.findOne({ phone: input.phone });
    if (!user) throw new Error('Invalid phone number or password');

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) throw new Error('Invalid phone number or password');

    const token = generateToken(user);

    return {
      token,
      user: {
        id: user._id,
        name: user.name,
        stellarId: user.stellarId,
        publicKey: user.stellarPublicKey,
        college: user.college,
        referralCode: user.referralCode,
      },
    };
  }

  /**
   * Get user profile from ID.
   */
  static async getProfile(userId: string) {
    const user = await User.findById(userId).select('-passwordHash -walletPasswordHash -encryptedSecretKey');
    if (!user) throw new Error('User not found');
    return user;
  }
}
