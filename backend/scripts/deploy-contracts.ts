import 'dotenv/config';
import * as StellarSdk from '@stellar/stellar-sdk';
import fs from 'fs';
import path from 'path';

const SOROBAN_RPC_URL = process.env.SOROBAN_RPC_URL || 'https://soroban-testnet.stellar.org';
const NETWORK_PASSPHRASE = process.env.NETWORK_PASSPHRASE || StellarSdk.Networks.TESTNET;
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || '';

const rpc = new StellarSdk.SorobanRpc.Server(SOROBAN_RPC_URL);
const adminKeypair = StellarSdk.Keypair.fromSecret(ADMIN_SECRET_KEY);

async function deployWasm(wasmPath: string): Promise<string> {
  console.log(`[Deploy] Uploading WASM: ${path.basename(wasmPath)}...`);
  const wasm = fs.readFileSync(wasmPath);

  const account = await rpc.getAccount(adminKeypair.publicKey());
  const op = StellarSdk.Operation.uploadContractWasm({ wasm });

  const tx = new StellarSdk.TransactionBuilder(account, {
    fee: StellarSdk.BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(op)
    .setTimeout(60)
    .build();

  const simulated = await rpc.simulateTransaction(tx);
  if (StellarSdk.SorobanRpc.Api.isSimulationError(simulated)) {
    throw new Error(`Simulation failed: ${JSON.stringify(simulated)}`);
  }

  const prepared = StellarSdk.SorobanRpc.assembleTransaction(tx, simulated).build();
  prepared.sign(adminKeypair);

  const sendResponse = await rpc.sendTransaction(prepared);
  if (sendResponse.status === 'ERROR') throw new Error(`Deploy failed: ${sendResponse.errorResult}`);

  // Poll for result
  let getResponse = await rpc.getTransaction(sendResponse.hash);
  while (getResponse.status === 'NOT_FOUND') {
    await new Promise(r => setTimeout(r, 1000));
    getResponse = await rpc.getTransaction(sendResponse.hash);
  }

  if (getResponse.status === 'SUCCESS' && getResponse.resultMetaXdr) {
    const wasmId = getResponse.resultMetaXdr.v3().sorobanMeta()?.returnValue().bytes().toString('hex');
    console.log(`[Deploy] WASM ID: ${wasmId}`);
    return wasmId!;
  }

  throw new Error(`Failed to get WASM ID: ${getResponse.status}`);
}

async function instantiateContract(wasmId: string, salt: string): Promise<string> {
  console.log(`[Deploy] Instantiating contract with salt: ${salt}...`);
  const account = await rpc.getAccount(adminKeypair.publicKey());

  const op = StellarSdk.Operation.createCustomContract({
    contractClass: { wasmId: Buffer.from(wasmId, 'hex') },
    constructorArgs: [],
    address: adminKeypair.publicKey(),
    salt: Buffer.from(salt),
  });

  const tx = new StellarSdk.TransactionBuilder(account, {
    fee: StellarSdk.BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(op)
    .setTimeout(60)
    .build();

  const simulated = await rpc.simulateTransaction(tx);
  if (StellarSdk.SorobanRpc.Api.isSimulationError(simulated)) {
    throw new Error(`Simulation failed: ${JSON.stringify(simulated)}`);
  }

  const prepared = StellarSdk.SorobanRpc.assembleTransaction(tx, simulated).build();
  prepared.sign(adminKeypair);

  const sendResponse = await rpc.sendTransaction(prepared);
  let getResponse = await rpc.getTransaction(sendResponse.hash);
  while (getResponse.status === 'NOT_FOUND') {
    await new Promise(r => setTimeout(r, 1000));
    getResponse = await rpc.getTransaction(sendResponse.hash);
  }

  if (getResponse.status === 'SUCCESS' && getResponse.resultMetaXdr) {
    const contractId = getResponse.resultMetaXdr.v3().sorobanMeta()?.returnValue().address().toString();
    console.log(`[Deploy] Contract ID: ${contractId}`);
    return contractId!;
  }

  throw new Error('Failed to get Contract ID');
}

async function main() {
  if (!ADMIN_SECRET_KEY) {
    console.error('ADMIN_SECRET_KEY not set in .env');
    return;
  }

  const contractsDir = path.join(process.cwd(), '../contracts/target/wasm32-unknown-unknown/release');
  const wasmFiles = {
    reward_vault: 'reward_vault.wasm',
    merchant_escrow: 'merchant_escrow.wasm',
    streak_tracker: 'streak_tracker.wasm',
    learn_and_earn: 'learn_and_earn.wasm',
  };

  const results: Record<string, string> = {};

  for (const [name, filename] of Object.entries(wasmFiles)) {
    try {
      const wasmPath = path.join(contractsDir, filename);
      if (!fs.existsSync(wasmPath)) {
        console.warn(`[Skip] ${filename} not found`);
        continue;
      }

      const wasmId = await deployWasm(wasmPath);
      const contractId = await instantiateContract(wasmId, `stellar_student_pay_${name}_v1`);
      results[name] = contractId;
    } catch (err: any) {
      console.error(`[Error] Failed to deploy ${name}:`, err.message);
    }
  }

  console.log('\n--- Deployment Result ---');
  console.log(JSON.stringify(results, null, 2));
  console.log('-------------------------\n');
  console.log('Next: Update REWARD_VAULT_CONTRACT_ID etc. in .env');
}

main().catch(console.error);
