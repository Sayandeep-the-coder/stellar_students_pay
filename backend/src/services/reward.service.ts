import { Reward } from '../models/reward.model.js';
import { User } from '../models/user.model.js';
import { Transaction } from '../models/transaction.model.js';
import { PriceService } from './price.service.js';

/**
 * Reward tracking and query service.
 * Records all rewards in MongoDB after contract confirms on-chain.
 */
export class RewardService {
  /**
   * Record a reward event.
   */
  static async recordReward(data: {
    userId: string;
    stellarId: string;
    type: 'cashback' | 'signup_bonus' | 'referral_bonus' | 'streak_milestone' | 'learn_earn';
    amountXLM: number;
    triggerTxHash?: string;
    rewardTxHash?: string;
    metadata?: Record<string, unknown>;
  }) {
    const reward = await Reward.create({
      userId: data.userId,
      stellarId: data.stellarId,
      type: data.type,
      amountXLM: data.amountXLM,
      triggerTxHash: data.triggerTxHash || null,
      rewardTxHash: data.rewardTxHash || null,
      status: data.rewardTxHash ? 'paid' : 'pending',
      metadata: data.metadata || {},
    });

    // Also create a Transaction entry for unified history
    if (data.rewardTxHash) {
      const { inr: amountINR, price: xlmPriceINR } = await PriceService.xlmToInr(data.amountXLM);
      const user = await User.findById(data.userId);
      
      await Transaction.create({
        senderStellarId: 'SYSTEM_REWARD',
        senderPublicKey: 'SYSTEM',
        receiverStellarId: data.stellarId,
        receiverPublicKey: user?.stellarPublicKey || 'SYSTEM',
        amountXLM: data.amountXLM,
        amountINR,
        xlmPriceINR,
        txHash: data.rewardTxHash,
        memo: `Reward: ${data.type.replace('_', ' ')}`,
        type: data.type,
        status: 'confirmed',
      });
    }

    // Update user's total earned
    await User.findByIdAndUpdate(data.userId, {
      $inc: { totalEarnedXLM: data.amountXLM },
    });

    return reward;
  }

  /**
   * Get reward history for a user.
   */
  static async getRewards(stellarId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [rewards, total] = await Promise.all([
      Reward.find({ stellarId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Reward.countDocuments({ stellarId }),
    ]);

    return { rewards, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
  }

  /**
   * Get total earned XLM by type for a user.
   */
  static async getRewardSummary(stellarId: string) {
    const [user, summary] = await Promise.all([
      User.findOne({ stellarId }).select('totalEarnedXLM rewardStreak').lean(),
      Reward.aggregate([
        { $match: { stellarId, status: 'paid' } },
        {
          $group: {
            _id: '$type',
            totalXLM: { $sum: '$amountXLM' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const totalEarnedXLM = user?.totalEarnedXLM || 0;
    const { inr: totalEarnedINR } = await PriceService.xlmToInr(totalEarnedXLM);
    const streak = user?.rewardStreak || 0;
    const bonusMultiplier = (1 + Math.min(streak * 0.05, 0.5)).toFixed(1) + 'x';
    const milestonesCount = summary.reduce((sum, item) => sum + item.count, 0);

    const rewardLevel = totalEarnedXLM < 10 ? 1 : 
                        totalEarnedXLM < 50 ? 2 : 
                        totalEarnedXLM < 200 ? 3 : 
                        totalEarnedXLM < 500 ? 4 : 5;

    return {
      totalEarnedXLM,
      totalEarnedINR,
      streak,
      bonusMultiplier,
      milestonesCount,
      rewardLevel,
      breakdown: summary.map((item) => ({
        type: item._id,
        totalXLM: item.totalXLM,
        count: item.count,
      })),
    };
  }

  /**
   * Get campus leaderboard (top earners).
   */
  static async getLeaderboard(college?: string, limit = 20) {
    const match: Record<string, unknown> = {};
    if (college) match.college = college;

    const leaderboard = await User.find(match)
      .select('name stellarId college totalEarnedXLM rewardStreak')
      .sort({ totalEarnedXLM: -1 })
      .limit(limit)
      .lean();

    return leaderboard.map((user, index) => ({
      rank: index + 1,
      name: user.name,
      stellarId: user.stellarId,
      college: user.college,
      totalEarnedXLM: user.totalEarnedXLM,
      streak: user.rewardStreak,
    }));
  }
}
