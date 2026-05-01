import mongoose, { Schema, Document } from 'mongoose';

export interface IReward extends Document {
  userId: mongoose.Types.ObjectId;
  stellarId: string;
  type: 'cashback' | 'signup_bonus' | 'referral_bonus' | 'streak_milestone' | 'learn_earn';
  amountXLM: number;
  triggerTxHash: string | null;
  rewardTxHash: string | null;
  status: 'pending' | 'paid' | 'failed';
  metadata: Record<string, unknown>;
  createdAt: Date;
}

const rewardSchema = new Schema<IReward>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    stellarId: { type: String, required: true, index: true },
    type: {
      type: String,
      enum: ['cashback', 'signup_bonus', 'referral_bonus', 'streak_milestone', 'learn_earn'],
      required: true,
    },
    amountXLM: { type: Number, required: true },
    triggerTxHash: { type: String, default: null },
    rewardTxHash: { type: String, default: null },
    status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

rewardSchema.index({ userId: 1, createdAt: -1 });
rewardSchema.index({ stellarId: 1, type: 1 });

export const Reward = mongoose.model<IReward>('Reward', rewardSchema);
