import { contractService, ContractService } from '../services/contract.service.js';
import * as StellarSdk from '@stellar/stellar-sdk';

const MERCHANT_ESCROW_CONTRACT_ID = process.env.MERCHANT_ESCROW_CONTRACT_ID || '';

/**
 * TypeScript caller for the MerchantEscrow Soroban contract.
 * Handles deposit, release, and refund of escrow payments.
 */
export class MerchantEscrowCaller {
  /**
   * Deposit XLM into escrow for a merchant payment.
   */
  static async deposit(
    studentPublicKey: string,
    merchantPublicKey: string,
    amountXLM: number,
    paymentId: string
  ) {
    if (!MERCHANT_ESCROW_CONTRACT_ID) {
      console.warn('[MerchantEscrow] No contract ID — skipping escrow deposit');
      return null;
    }

    const args = [
      ContractService.addressToScVal(studentPublicKey),
      ContractService.addressToScVal(merchantPublicKey),
      ContractService.amountToScVal(amountXLM),
      StellarSdk.nativeToScVal(paymentId, { type: 'string' }),
    ];

    return contractService.invokeContract(MERCHANT_ESCROW_CONTRACT_ID, 'deposit', args);
  }

  /**
   * Release escrow funds to the merchant.
   */
  static async release(paymentId: string) {
    if (!MERCHANT_ESCROW_CONTRACT_ID) return null;

    const args = [StellarSdk.nativeToScVal(paymentId, { type: 'string' })];
    return contractService.invokeContract(MERCHANT_ESCROW_CONTRACT_ID, 'release', args);
  }

  /**
   * Refund escrow funds to the student.
   */
  static async refund(paymentId: string) {
    if (!MERCHANT_ESCROW_CONTRACT_ID) return null;

    const args = [StellarSdk.nativeToScVal(paymentId, { type: 'string' })];
    return contractService.invokeContract(MERCHANT_ESCROW_CONTRACT_ID, 'refund', args);
  }
}
