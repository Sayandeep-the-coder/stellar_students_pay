import { contractService, ContractService } from '../services/contract.service.js';

const STREAK_TRACKER_CONTRACT_ID = process.env.STREAK_TRACKER_CONTRACT_ID || '';

/**
 * TypeScript caller for the StreakTracker Soroban contract.
 */
export class StreakTrackerCaller {
  /**
   * Record a daily check-in for a student.
   * Contract auto-pays milestone bonuses (7d → 5 XLM, 30d → 25 XLM, 100d → 100 XLM).
   */
  static async checkIn(studentPublicKey: string) {
    if (!STREAK_TRACKER_CONTRACT_ID) {
      console.warn('[StreakTracker] No contract ID — skipping check-in');
      return null;
    }

    const args = [ContractService.addressToScVal(studentPublicKey)];
    return contractService.invokeContract(STREAK_TRACKER_CONTRACT_ID, 'check_in', args);
  }

  /**
   * Get streak data for a student.
   */
  static async getStreak(studentPublicKey: string) {
    if (!STREAK_TRACKER_CONTRACT_ID) return null;

    const args = [ContractService.addressToScVal(studentPublicKey)];
    return contractService.readContract(STREAK_TRACKER_CONTRACT_ID, 'get_streak', args);
  }
}
