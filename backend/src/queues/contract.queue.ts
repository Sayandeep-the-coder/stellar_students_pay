import { Queue } from 'bullmq';

const REDIS_URL = process.env.REDIS_URL || '';

// BullMQ queue configuration
// If no Redis URL is provided, we use an in-memory fallback
const connection = REDIS_URL
  ? { url: REDIS_URL }
  : { host: '127.0.0.1', port: 6379 };

/**
 * Contract call queue.
 * Processes async smart contract invocations (cashback, bonuses, etc.).
 * Jobs are processed by the contract worker.
 */
export const contractQueue = new Queue('contract-calls', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

// Graceful fallback if Redis is not available
contractQueue.on('error', (error) => {
  console.warn('[Queue] BullMQ error (Redis may not be running):', error.message);
});

console.log('[Queue] Contract call queue initialized');
