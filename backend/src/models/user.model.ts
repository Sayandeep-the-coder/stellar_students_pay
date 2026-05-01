import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  // Auth
  name: string;
  phone: string;
  email: string;
  passwordHash: string;
  college: string;
  collegeCode: string;
  year?: number;
  role: 'student' | 'merchant' | 'admin';

  // Stellar Identity
  stellarId: string;
  stellarPublicKey: string;
  encryptedSecretKey: string;

  // Wallet Security
  walletPasswordHash: string;
  failedWalletAttempts: number;
  walletLockedUntil: Date | null;
  lastWalletActivity: Date | null;

  // Rewards
  referralCode: string;
  referredBy: mongoose.Types.ObjectId | null;
  totalEarnedXLM: number;
  rewardStreak: number;
  lastActiveDate: Date | null;

  // KYC
  kycStatus: 'pending' | 'verified' | 'rejected';

  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    // Auth
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    passwordHash: { type: String, required: true },
    college: { type: String, required: true },
    collegeCode: { type: String, required: true, lowercase: true },
    year: { type: Number },
    role: { type: String, enum: ['student', 'merchant', 'admin'], default: 'student' },

    // Stellar Identity
    stellarId: { type: String, required: true, unique: true, index: true },
    stellarPublicKey: { type: String, required: true, unique: true },
    encryptedSecretKey: { type: String, required: true },

    // Wallet Security
    walletPasswordHash: { type: String, required: true },
    failedWalletAttempts: { type: Number, default: 0 },
    walletLockedUntil: { type: Date, default: null },
    lastWalletActivity: { type: Date, default: null },

    // Rewards
    referralCode: { type: String, unique: true },
    referredBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    totalEarnedXLM: { type: Number, default: 0 },
    rewardStreak: { type: Number, default: 0 },
    lastActiveDate: { type: Date, default: null },

    // KYC
    kycStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  },
  { timestamps: true }
);

// Indexes for fast lookups (removed redundant index:true in schema)
userSchema.index({ stellarId: 1 });
userSchema.index({ phone: 1 });
userSchema.index({ stellarPublicKey: 1 });
userSchema.index({ referralCode: 1 });
userSchema.index({ email: 1 });

export const User = mongoose.model<IUser>('User', userSchema);
