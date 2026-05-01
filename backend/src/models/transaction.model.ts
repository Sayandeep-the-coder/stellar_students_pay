import mongoose, { Schema, Document } from 'mongoose';

export interface ITransaction extends Document {
  senderStellarId: string;
  senderPublicKey: string;
  receiverStellarId: string;
  receiverPublicKey: string;
  amountXLM: number;
  amountINR: number;
  xlmPriceINR: number;
  networkFee: number;
  txHash: string;
  memo: string;
  type: 'payment' | 'qr_payment' | 'p2p' | 'cashback' | 'signup_bonus' | 'referral_bonus' | 'streak_bonus' | 'learn_reward';
  status: 'pending' | 'confirmed' | 'failed';
  cashbackXLM: number;
  cashbackTxHash: string | null;
  escrowId: string | null;
  createdAt: Date;
}

const transactionSchema = new Schema<ITransaction>(
  {
    senderStellarId: { type: String, required: true, index: true },
    senderPublicKey: { type: String, required: true },
    receiverStellarId: { type: String, required: true, index: true },
    receiverPublicKey: { type: String, required: true },
    amountXLM: { type: Number, required: true },
    amountINR: { type: Number, required: true },
    xlmPriceINR: { type: Number, required: true },
    networkFee: { type: Number, default: 0.00001 },
    txHash: { type: String, required: true, unique: true },
    memo: { type: String, default: '' },
    type: {
      type: String,
      enum: ['payment', 'qr_payment', 'p2p', 'cashback', 'signup_bonus', 'referral_bonus', 'streak_bonus', 'learn_reward'],
      required: true,
    },
    status: { type: String, enum: ['pending', 'confirmed', 'failed'], default: 'pending' },
    cashbackXLM: { type: Number, default: 0 },
    cashbackTxHash: { type: String, default: null },
    escrowId: { type: String, default: null },
  },
  { timestamps: true }
);

transactionSchema.index({ senderStellarId: 1, createdAt: -1 });
transactionSchema.index({ receiverStellarId: 1, createdAt: -1 });
transactionSchema.index({ txHash: 1 });

export const Transaction = mongoose.model<ITransaction>('Transaction', transactionSchema);
