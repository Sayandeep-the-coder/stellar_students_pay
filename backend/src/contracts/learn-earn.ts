import { contractService, ContractService } from '../services/contract.service.js';
import * as StellarSdk from '@stellar/stellar-sdk';

const LEARN_EARN_CONTRACT_ID = process.env.LEARN_EARN_CONTRACT_ID || '';

/**
 * TypeScript caller for the LearnAndEarn Soroban contract.
 */
export class LearnEarnCaller {
  /**
   * Complete a module and pay XLM reward.
   */
  static async completeModule(
    studentPublicKey: string,
    moduleId: string,
    proof: string
  ) {
    if (!LEARN_EARN_CONTRACT_ID) {
      console.warn('[LearnAndEarn] No contract ID — skipping module completion');
      return null;
    }

    const args = [
      ContractService.addressToScVal(studentPublicKey),
      StellarSdk.nativeToScVal(moduleId, { type: 'string' }),
      StellarSdk.nativeToScVal(proof, { type: 'string' }),
    ];

    return contractService.invokeContract(LEARN_EARN_CONTRACT_ID, 'complete_module', args);
  }

  /**
   * Check if a student has completed a module.
   */
  static async isCompleted(studentPublicKey: string, moduleId: string) {
    if (!LEARN_EARN_CONTRACT_ID) return null;

    const args = [
      ContractService.addressToScVal(studentPublicKey),
      StellarSdk.nativeToScVal(moduleId, { type: 'string' }),
    ];

    return contractService.readContract(LEARN_EARN_CONTRACT_ID, 'is_completed', args);
  }
}
