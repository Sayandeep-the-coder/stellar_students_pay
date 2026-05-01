import { Worker, Job } from 'bullmq';
import { RewardVaultCaller } from '../contracts/reward-vault.js';
import { RewardService } from '../services/reward.service.js';
import { NotifyService } from '../services/notify.service.js';

const REDIS_URL = process.env.REDIS_URL || '';
const connection = REDIS_URL
  ? { url: REDIS_URL }
  : { host: '127.0.0.1', port: 6379 };

interface ContractJob {
  type: 'cashback' | 'signup_bonus' | 'referral_bonus' | 'streak_checkin' | 'learn_earn';
  studentPublicKey: string;
  studentStellarId: string;
  userId: string; // The student/user who triggered the event
  paymentAmountXLM?: number;
  cashbackXLM?: number;
  txHash?: string;
  referrerPublicKey?: string;
  referrerUserId?: string;
  referrerStellarId?: string;
  moduleId?: string;
}

/**
 * Contract worker.
 * Processes async smart contract invocations from the queue.
 */
export function startContractWorker() {
  const worker = new Worker<ContractJob>(
    'contract-calls',
    async (job: Job<ContractJob>) => {
      console.log(`[Worker] Processing job ${job.id}: ${job.data.type}`);

      switch (job.data.type) {
        case 'cashback':
          await handleCashback(job.data);
          break;
        case 'signup_bonus':
          await handleSignupBonus(job.data);
          break;
        case 'referral_bonus':
          await handleReferralBonus(job.data);
          break;
        default:
          console.warn(`[Worker] Unknown job type: ${job.data.type}`);
      }
    },
    { connection, concurrency: 5 }
  );

  worker.on('completed', (job) => {
    console.log(`[Worker] Job ${job.id} completed: ${job.data.type}`);
  });

  worker.on('failed', (job, error) => {
    console.error(`[Worker] Job ${job?.id} failed:`, error.message);
  });

  worker.on('error', (error) => {
    console.warn('[Worker] Worker error (Redis may not be running):', error.message);
  });

  console.log('[Worker] Contract worker started');
  return worker;
}

async function handleCashback(data: ContractJob) {
  try {
    const result = await RewardVaultCaller.payCashback(
      data.studentPublicKey,
      data.paymentAmountXLM || 0
    );

    // Record in MongoDB
    await RewardService.recordReward({
      userId: data.userId,
      stellarId: data.studentStellarId,
      type: 'cashback',
      amountXLM: data.cashbackXLM || 0,
      triggerTxHash: data.txHash || undefined,
      rewardTxHash: result?.txHash || undefined,
    });

    // Notify user via WebSocket
    NotifyService.emitToUser(data.studentStellarId, 'cashback:earned', {
      xlmEarned: data.cashbackXLM,
      message: `2% cashback earned 🎉`,
      txHash: result?.txHash,
    });
  } catch (error: any) {
    console.error('[Worker] Cashback failed:', error.message);
    // Record as failed
    await RewardService.recordReward({
      userId: data.userId,
      stellarId: data.studentStellarId,
      type: 'cashback',
      amountXLM: data.cashbackXLM || 0,
      triggerTxHash: data.txHash || undefined,
      metadata: { error: error.message },
    });
    throw error; // Retry
  }
}

async function handleSignupBonus(data: ContractJob) {
  try {
    const result = await RewardVaultCaller.paySignupBonus(data.studentPublicKey);

    await RewardService.recordReward({
      userId: data.userId,
      stellarId: data.studentStellarId,
      type: 'signup_bonus',
      amountXLM: 5.0,
      rewardTxHash: result?.txHash || undefined,
    });

    NotifyService.emitToUser(data.studentStellarId, 'bonus:signup', {
      xlmEarned: 5.0,
      message: '5 XLM signup bonus arrived 🎉',
      txHash: result?.txHash,
    });
  } catch (error: any) {
    console.error('[Worker] Signup bonus failed:', error.message);
    throw error;
  }
}

async function handleReferralBonus(data: ContractJob) {
  try {
    if (!data.referrerPublicKey || !data.referrerUserId || !data.referrerStellarId) {
      throw new Error('Missing referrer information');
    }

    const result = await RewardVaultCaller.payReferralBonus(
      data.referrerPublicKey,
      data.studentPublicKey
    );

    // Record reward for the REFERRER
    await RewardService.recordReward({
      userId: data.referrerUserId,
      stellarId: data.referrerStellarId,
      type: 'referral_bonus',
      amountXLM: 10.0,
      rewardTxHash: result?.txHash || undefined,
      metadata: { 
        referredUserStellarId: data.studentStellarId,
        referredUserPublicKey: data.studentPublicKey 
      },
    });

    // Notify the REFERRER
    NotifyService.emitToUser(data.referrerStellarId, 'bonus:referral', {
      xlmEarned: 10.0,
      message: `10 XLM referral bonus earned from ${data.studentStellarId}! 🎉`,
      txHash: result?.txHash,
    });
  } catch (error: any) {
    console.error('[Worker] Referral bonus failed:', error.message);
    throw error;
  }
}
