import mongoose, { Schema, Document } from 'mongoose';

export interface IMerchant extends Document {
  userId: mongoose.Types.ObjectId;
  businessName: string;
  stellarId: string;
  category: string;
  qrData: string;
  college: string;
  isActive: boolean;
  totalReceivedXLM: number;
  totalTransactions: number;
  createdAt: Date;
}

const merchantSchema = new Schema<IMerchant>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    businessName: { type: String, required: true },
    stellarId: { type: String, required: true, unique: true },
    category: { type: String, default: 'general' },
    qrData: { type: String, required: true },
    college: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    totalReceivedXLM: { type: Number, default: 0 },
    totalTransactions: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Merchant = mongoose.model<IMerchant>('Merchant', merchantSchema);
