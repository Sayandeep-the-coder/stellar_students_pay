import * as StellarSdk from '@stellar/stellar-sdk';

const SOROBAN_RPC_URL = process.env.SOROBAN_RPC_URL || 'https://soroban-testnet.stellar.org';
const NETWORK_PASSPHRASE = process.env.NETWORK_PASSPHRASE || StellarSdk.Networks.TESTNET;
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || '';

/**
 * Soroban smart contract service.
 * Handles invoking contract functions on the Stellar network.
 */
export class ContractService {
  private rpc: StellarSdk.rpc.Server;

  constructor() {
    this.rpc = new StellarSdk.rpc.Server(SOROBAN_RPC_URL);
  }

  /**
   * Invoke a Soroban contract function.
   */
  async invokeContract(
    contractId: string,
    method: string,
    args: StellarSdk.xdr.ScVal[],
    signerSecretKey?: string
  ): Promise<{ txHash: string; result: StellarSdk.xdr.ScVal | null }> {
    const secretKey = signerSecretKey || ADMIN_SECRET_KEY;
    if (!secretKey) throw new Error('No signer key provided for contract invocation');

    const keypair = StellarSdk.Keypair.fromSecret(secretKey);
    const account = await this.rpc.getAccount(keypair.publicKey());

    const contract = new StellarSdk.Contract(contractId);

    const transaction = new StellarSdk.TransactionBuilder(account, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(contract.call(method, ...args))
      .setTimeout(30)
      .build();

    // Simulate first
    const simulated = await this.rpc.simulateTransaction(transaction);
    if (StellarSdk.rpc.Api.isSimulationError(simulated)) {
      throw new Error(`Contract simulation failed: ${JSON.stringify(simulated)}`);
    }

    // Assemble and sign
    const prepared = StellarSdk.rpc.assembleTransaction(transaction, simulated).build();
    prepared.sign(keypair);

    // Submit
    const sendResponse = await this.rpc.sendTransaction(prepared);

    if (sendResponse.status === 'ERROR') {
      throw new Error(`Contract submission failed: ${sendResponse.errorResult}`);
    }

    // Wait for confirmation
    let getResponse: any;
    try {
      getResponse = await this.rpc.getTransaction(sendResponse.hash);
      while (getResponse.status === 'NOT_FOUND') {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        getResponse = await this.rpc.getTransaction(sendResponse.hash);
      }
    } catch (error) {
      // Handle SDK parsing errors but treat as potential success if we have the hash
      console.warn(`[ContractService] Failed to parse transaction result for ${sendResponse.hash}, but submission was OK.`);
      return { txHash: sendResponse.hash, result: null };
    }

    if (getResponse.status === 'SUCCESS') {
      let result = null;
      try {
        result = getResponse.resultMetaXdr?.v3()?.sorobanMeta()?.returnValue() || null;
      } catch (e) {
        console.warn('[ContractService] Could not parse return value, but transaction succeeded.');
      }
      return {
        txHash: sendResponse.hash,
        result,
      };
    }

    throw new Error(`Contract transaction failed with status: ${getResponse.status}`);
  }

  /**
   * Read contract state (view function — no transaction needed).
   */
  async readContract(
    contractId: string,
    method: string,
    args: StellarSdk.xdr.ScVal[]
  ): Promise<StellarSdk.xdr.ScVal | null> {
    const account = ADMIN_SECRET_KEY
      ? StellarSdk.Keypair.fromSecret(ADMIN_SECRET_KEY).publicKey()
      : 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';

    const serverAccount = await this.rpc.getAccount(account);
    const contract = new StellarSdk.Contract(contractId);

    const transaction = new StellarSdk.TransactionBuilder(serverAccount, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(contract.call(method, ...args))
      .setTimeout(30)
      .build();

    const simulated = await this.rpc.simulateTransaction(transaction);
    if (StellarSdk.rpc.Api.isSimulationError(simulated)) {
      throw new Error(`Contract read failed: ${JSON.stringify(simulated)}`);
    }

    if (StellarSdk.rpc.Api.isSimulationSuccess(simulated) && simulated.result) {
      return simulated.result.retval;
    }

    return null;
  }

  /**
   * Helper: Convert a Stellar address to ScVal for contract calls.
   */
  static addressToScVal(address: string): StellarSdk.xdr.ScVal {
    return StellarSdk.nativeToScVal(StellarSdk.Address.fromString(address), { type: 'address' });
  }

  /**
   * Helper: Convert a number to i128 ScVal.
   */
  static amountToScVal(amount: number, decimals = 7): StellarSdk.xdr.ScVal {
    const scaled = BigInt(Math.round(amount * 10 ** decimals));
    return StellarSdk.nativeToScVal(scaled, { type: 'i128' });
  }
}

export const contractService = new ContractService();
