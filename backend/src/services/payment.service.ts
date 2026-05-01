import { IUser, User } from '../models/user.model.js';
import { Transaction } from '../models/transaction.model.js';
import { stellarService } from './stellar.service.js';
import { CryptoService } from './crypto.service.js';
import { StellarIdService } from './stellarId.service.js';
import { PriceService } from './price.service.js';
import { contractQueue } from '../queues/contract.queue.js';
import { NotifyService } from './notify.service.js';

/**
 * Payment service.
 * Implements the full 16-step payment flow from ARCHITECTURE.md:
 *
 * 1.  Verify JWT ✓ (auth middleware)
 * 2.  bcrypt.compare wallet password ✓ (walletAuth middleware)
 * 3.  Check failedAttempts ✓ (walletAuth middleware)
 * 4.  Resolve receiver Stellar ID via Federation
 * 5.  Get XLM/INR price (CoinGecko, cached)
 * 6.  Load sender's Stellar account (Horizon)
 * 7.  Decrypt secret key (AES-256, in RAM)
 * 8.  Build Stellar transaction
 * 9.  Sign transaction
 * 10. Clear secret key from memory
 * 11. Submit to Stellar Horizon
 * 12. Store transaction in MongoDB
 * 13. Push cashback job to contract queue
 * 14. Reset failedAttempts
 * 15. Emit WebSocket events
 * 16. Return result to client
 */
export class PaymentService {
  /**
   * Pay by Stellar ID (P2P or merchant).
   */
  static async payByStellarId(
    sender: IUser,
    walletPassword: string,
    receiverStellarId: string,
    amountINR: number,
    memo?: string
  ) {
    // Step 4: Resolve receiver via Federation
    const receiver = await StellarIdService.resolve(receiverStellarId);
    if (!receiver) {
      throw new Error(`Stellar ID "${receiverStellarId}" not found`);
    }

    // Step 5: Convert INR → XLM
    const { xlm: amountXLM, price: xlmPriceINR } = await PriceService.inrToXlm(amountINR);
    if (amountXLM <= 0) throw new Error('Amount too small');

    // Step 7: Decrypt sender's secret key in RAM
    let senderSecretKey: string | null = null;
    try {
      senderSecretKey = CryptoService.decrypt(sender.encryptedSecretKey, walletPassword);

      // Steps 8-11: Build, sign, submit
      const result = await stellarService.sendPayment(
        senderSecretKey,
        receiver.account_id,
        amountXLM.toFixed(7),
        memo || `StellarStudentPay: ${sender.stellarId} → ${receiverStellarId}`
      );

      // Step 10: Clear secret key
      senderSecretKey = null;

      // Steps 12-15: Post-submission updates (Wrap in separate try-catch to not fail the whole request if on-chain part succeeded)
      try {
        // Step 12: Store transaction in MongoDB
        const cashbackXLM = Number((amountXLM * 0.02).toFixed(7)); // 2% cashback

        await Transaction.create({
          senderStellarId: sender.stellarId,
          senderPublicKey: sender.stellarPublicKey,
          receiverStellarId: receiverStellarId,
          receiverPublicKey: receiver.account_id,
          amountXLM,
          amountINR,
          xlmPriceINR,
          txHash: result.txHash,
          memo: memo || '',
          type: 'payment',
          status: 'confirmed',
          cashbackXLM,
        });

        // Step 13: Queue cashback
        try {
          await contractQueue.add('cashback', {
            type: 'cashback',
            studentPublicKey: sender.stellarPublicKey,
            studentStellarId: sender.stellarId,
            paymentAmountXLM: amountXLM,
            cashbackXLM,
            userId: sender._id!.toString(),
            txHash: result.txHash,
          });
        } catch (err) {
          console.error('[Payment] Failed to queue cashback:', err);
        }

        // Referral Bonus Trigger: If this is the user's first payment and they were referred
        try {
          if (sender.referredBy) {
            const txCount = await Transaction.countDocuments({ senderStellarId: sender.stellarId });
            // txCount is 1 because we just created the transaction record above
            if (txCount === 1) {
              const referrer = await User.findById(sender.referredBy);
              if (referrer && referrer.stellarPublicKey) {
                console.log(`[Payment] Triggering referral bonus for ${referrer.stellarId} due to ${sender.stellarId}'s first payment`);
                await contractQueue.add('referral_bonus', {
                  type: 'referral_bonus',
                  studentPublicKey: sender.stellarPublicKey,
                  studentStellarId: sender.stellarId,
                  userId: sender._id!.toString(),
                  referrerPublicKey: referrer.stellarPublicKey,
                  referrerUserId: referrer._id!.toString(),
                  referrerStellarId: referrer.stellarId,
                });
              }
            }
          }
        } catch (referralErr) {
          console.error('[Payment] Failed to trigger referral bonus:', referralErr);
        }

        // Step 14: Update last wallet activity
        sender.lastWalletActivity = new Date();
        sender.failedWalletAttempts = 0;
        await sender.save();

        // Step 15: WebSocket events
        NotifyService.emitToUser(sender.stellarId, 'payment:sent', {
          txHash: result.txHash,
          amountXLM,
          amountINR,
          receiverStellarId,
        });

        NotifyService.emitToUser(receiverStellarId, 'payment:received', {
          txHash: result.txHash,
          amountXLM,
          amountINR,
          senderStellarId: sender.stellarId,
        });
      } catch (postError) {
        // If we got here, the transaction succeeded on Stellar but failed to update in our DB
        console.error('[Payment] On-chain success, but DB update failed:', postError);
        // We still continue to return the success result to the user
      }

      // Step 16: Return result
      return {
        success: true,
        txHash: result.txHash,
        stellarExplorerUrl: `https://stellar.expert/explorer/testnet/tx/${result.txHash}`,
        amountXLM,
        amountINR,
        xlmPriceINR,
        cashbackXLM: Number((amountXLM * 0.02).toFixed(7)),
        receiverStellarId,
        memo: memo || '',
      };
    } finally {
      // CRITICAL: Ensure secret key is always cleared
      senderSecretKey = null;
    }
  }

  /**
   * Get transaction history for a user (sender or receiver).
   */
  static async getTransactions(stellarId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [transactions, total] = await Promise.all([
      Transaction.find({
        $or: [
          { senderStellarId: stellarId },
          { receiverStellarId: stellarId },
        ],
      })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Transaction.countDocuments({
        $or: [
          { senderStellarId: stellarId },
          { receiverStellarId: stellarId },
        ],
      }),
    ]);

    return {
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }
}
