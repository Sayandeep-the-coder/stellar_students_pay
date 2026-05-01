import { contractService, ContractService } from '../services/contract.service.js';
import * as StellarSdk from '@stellar/stellar-sdk';

const REWARD_VAULT_CONTRACT_ID = process.env.REWARD_VAULT_CONTRACT_ID || '';

/**
 * TypeScript caller for the RewardVault Soroban contract.
 * Handles cashback, signup bonus, and referral bonus payouts.
 */
export class RewardVaultCaller {
  /**
   * Pay 2% cashback to a student after a payment.
   */
  static async payCashback(studentPublicKey: string, paymentAmountXLM: number) {
    if (!REWARD_VAULT_CONTRACT_ID) {
      console.warn('[RewardVault] No contract ID configured — skipping cashback');
      return null;
    }

    const args = [
      ContractService.addressToScVal(studentPublicKey),
      ContractService.amountToScVal(paymentAmountXLM),
    ];

    return contractService.invokeContract(REWARD_VAULT_CONTRACT_ID, 'pay_cashback', args);
  }

  /**
   * Pay signup bonus (5 XLM) to a new student.
   */
  static async paySignupBonus(studentPublicKey: string) {
    if (!REWARD_VAULT_CONTRACT_ID) {
      console.warn('[RewardVault] No contract ID configured — skipping signup bonus');
      return null;
    }

    const args = [ContractService.addressToScVal(studentPublicKey)];
    return contractService.invokeContract(REWARD_VAULT_CONTRACT_ID, 'pay_signup_bonus', args);
  }

  /**
   * Pay referral bonus (10 XLM) to the referrer.
   */
  static async payReferralBonus(referrerPublicKey: string, newUserPublicKey: string) {
    if (!REWARD_VAULT_CONTRACT_ID) {
      console.warn('[RewardVault] No contract ID configured — skipping referral bonus');
      return null;
    }

    const args = [
      ContractService.addressToScVal(referrerPublicKey),
      ContractService.addressToScVal(newUserPublicKey),
    ];

    return contractService.invokeContract(REWARD_VAULT_CONTRACT_ID, 'pay_referral_bonus', args);
  }

  /**
   * Get vault balance.
   */
  static async getVaultBalance() {
    if (!REWARD_VAULT_CONTRACT_ID) return null;
    return contractService.readContract(REWARD_VAULT_CONTRACT_ID, 'vault_balance', []);
  }

  /**
   * Get total distributed amount.
   */
  static async getTotalDistributed() {
    if (!REWARD_VAULT_CONTRACT_ID) return null;
    return contractService.readContract(REWARD_VAULT_CONTRACT_ID, 'total_distributed', []);
  }
}
