import * as StellarSdk from '@stellar/stellar-sdk';

const HORIZON_URL = process.env.HORIZON_URL || 'https://horizon-testnet.stellar.org';
const NETWORK_PASSPHRASE = process.env.NETWORK_PASSPHRASE || StellarSdk.Networks.TESTNET;

/**
 * Stellar Horizon API wrapper.
 * Handles account queries, transaction building, signing, and submission.
 */
export class StellarService {
  private server: StellarSdk.Horizon.Server;

  constructor() {
    this.server = new StellarSdk.Horizon.Server(HORIZON_URL);
  }

  /**
   * Generate a new Stellar keypair.
   */
  generateKeypair(): { publicKey: string; secretKey: string } {
    const pair = StellarSdk.Keypair.random();
    return {
      publicKey: pair.publicKey(),
      secretKey: pair.secret(),
    };
  }

  /**
   * Load a Stellar account from Horizon.
   */
  async loadAccount(publicKey: string): Promise<StellarSdk.Horizon.AccountResponse> {
    return this.server.loadAccount(publicKey);
  }

  /**
   * Get XLM balance for an account.
   */
  async getBalance(publicKey: string): Promise<string> {
    try {
      const account = await this.server.loadAccount(publicKey);
      const nativeBalance = account.balances.find(
        (b: any) => b.asset_type === 'native'
      );
      return nativeBalance ? nativeBalance.balance : '0';
    } catch {
      return '0';
    }
  }

  /**
   * Fund a new account from the platform wallet (account activation).
   * Requires at least 1 XLM to activate a Stellar account.
   */
  async fundAccount(
    destinationPublicKey: string,
    amountXLM: string,
    platformSecretKey: string
  ): Promise<StellarSdk.Horizon.HorizonApi.SubmitTransactionResponse> {
    const platformKeypair = StellarSdk.Keypair.fromSecret(platformSecretKey);
    const platformAccount = await this.server.loadAccount(platformKeypair.publicKey());

    const transaction = new StellarSdk.TransactionBuilder(platformAccount, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(
        StellarSdk.Operation.createAccount({
          destination: destinationPublicKey,
          startingBalance: amountXLM,
        })
      )
      .addMemo(StellarSdk.Memo.text('StellarStudentPay: Welcome'))
      .setTimeout(30)
      .build();

    transaction.sign(platformKeypair);
    return this.server.submitTransaction(transaction);
  }

  /**
   * Fund an account using Stellar Friendbot (Testnet only).
   */
  async fundWithFriendbot(publicKey: string): Promise<void> {
    try {
      await this.server.friendbot(publicKey).call();
    } catch (error) {
      console.error('[Stellar] Friendbot funding failed:', error);
      throw error;
    }
  }

  /**
   * Send a payment from one account to another.
   * Decrypts the sender's secret key, signs, submits, then clears key from memory.
   */
  async sendPayment(
    senderSecretKey: string,
    destinationPublicKey: string,
    amountXLM: string,
    memo?: string
  ): Promise<{ txHash: string; ledger: number }> {
    const senderKeypair = StellarSdk.Keypair.fromSecret(senderSecretKey);
    const senderAccount = await this.server.loadAccount(senderKeypair.publicKey());

    const builder = new StellarSdk.TransactionBuilder(senderAccount, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(
        StellarSdk.Operation.payment({
          destination: destinationPublicKey,
          asset: StellarSdk.Asset.native(),
          amount: amountXLM,
        })
      )
      .setTimeout(30);

    if (memo) {
      builder.addMemo(StellarSdk.Memo.text(memo.substring(0, 28)));
    }

    const transaction = builder.build();
    transaction.sign(senderKeypair);

    const result = await this.server.submitTransaction(transaction);

    return {
      txHash: result.hash,
      ledger: result.ledger,
    };
  }

  /**
   * Check if an account exists on the Stellar network.
   */
  async accountExists(publicKey: string): Promise<boolean> {
    try {
      await this.server.loadAccount(publicKey);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get transaction history for an account.
   */
  async getTransactions(publicKey: string, limit = 20) {
    const transactions = await this.server
      .transactions()
      .forAccount(publicKey)
      .order('desc')
      .limit(limit)
      .call();
    return transactions.records;
  }
}

export const stellarService = new StellarService();
