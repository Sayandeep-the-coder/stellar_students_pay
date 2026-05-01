import * as StellarSdk from '@stellar/stellar-sdk';
import 'dotenv/config';
import { execSync } from 'child_process';
import * as fs from 'fs';

const NETWORK_PASSPHRASE = 'Test SDF Network ; September 2015';
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || '';
const XLM_TOKEN_ADDRESS = process.env.XLM_TOKEN_ADDRESS || '';

async function deployAndInit() {
  const keypair = StellarSdk.Keypair.fromSecret(ADMIN_SECRET_KEY);
  const adminAddress = keypair.publicKey();
  console.log('Admin:', adminAddress);

  const env = { ...process.env, STELLAR_NETWORK_PASSPHRASE: NETWORK_PASSPHRASE };
  
  // 1. RewardVault
  console.log('\n--- Deploying RewardVault ---');
  const rewardVaultId = execSync(`stellar contract deploy --wasm reward_vault.wasm --network testnet --source-account ${ADMIN_SECRET_KEY}`, { env }).toString().trim();
  console.log('RewardVault ID:', rewardVaultId);

  // 2. MerchantEscrow
  console.log('\n--- Deploying MerchantEscrow ---');
  const merchantEscrowId = execSync(`stellar contract deploy --wasm merchant_escrow.wasm --network testnet --source-account ${ADMIN_SECRET_KEY}`, { env }).toString().trim();
  console.log('MerchantEscrow ID:', merchantEscrowId);

  // 3. StreakTracker
  console.log('\n--- Deploying StreakTracker ---');
  const streakTrackerId = execSync(`stellar contract deploy --wasm streak_tracker.wasm --network testnet --source-account ${ADMIN_SECRET_KEY}`, { env }).toString().trim();
  console.log('StreakTracker ID:', streakTrackerId);

  // 4. LearnEarn
  console.log('\n--- Deploying LearnEarn ---');
  const learnEarnId = execSync(`stellar contract deploy --wasm learn_earn.wasm --network testnet --source-account ${ADMIN_SECRET_KEY}`, { env }).toString().trim();
  console.log('LearnEarn ID:', learnEarnId);

  const rpc = new StellarSdk.rpc.Server('https://soroban-testnet.stellar.org');

  async function invoke(contractId: string, method: string, args: any[]) {
    console.log(`Initializing ${contractId}...`);
    const account = await rpc.getAccount(adminAddress);
    const contract = new StellarSdk.Contract(contractId);
    const tx = new StellarSdk.TransactionBuilder(account, {
      fee: '100000',
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(contract.call(method, ...args))
      .setTimeout(30)
      .build();

    const simulated = await rpc.simulateTransaction(tx);
    if (StellarSdk.rpc.Api.isSimulationError(simulated)) {
        console.error(`Simulation failed for ${method}:`, JSON.stringify(simulated, null, 2));
        throw new Error(`Simulation failed for ${method}`);
    }
    const prepared = StellarSdk.rpc.assembleTransaction(tx, simulated).build();
    prepared.sign(keypair);
    const resp = await rpc.sendTransaction(prepared);
    
    let statusResp = await rpc.getTransaction(resp.hash);
    while (statusResp.status === 'NOT_FOUND') {
        await new Promise(r => setTimeout(r, 1000));
        statusResp = await rpc.getTransaction(resp.hash);
    }
    console.log(`${method} result:`, statusResp.status);
  }

  // Init RewardVault
  await invoke(rewardVaultId, 'initialize', [
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(adminAddress), { type: 'address' }),
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(XLM_TOKEN_ADDRESS), { type: 'address' }),
    StellarSdk.nativeToScVal(200, { type: 'u32' }),
    StellarSdk.nativeToScVal(50000000n, { type: 'i128' }),
    StellarSdk.nativeToScVal(100000000n, { type: 'i128' }),
  ]);

  // Init MerchantEscrow
  await invoke(merchantEscrowId, 'initialize', [
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(adminAddress), { type: 'address' }),
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(XLM_TOKEN_ADDRESS), { type: 'address' }),
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(rewardVaultId), { type: 'address' }),
  ]);

  // Init StreakTracker
  await invoke(streakTrackerId, 'initialize', [
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(adminAddress), { type: 'address' }),
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(XLM_TOKEN_ADDRESS), { type: 'address' }),
    StellarSdk.nativeToScVal(50000000n, { type: 'i128' }), // 5 XLM
    StellarSdk.nativeToScVal(250000000n, { type: 'i128' }), // 25 XLM
    StellarSdk.nativeToScVal(1000000000n, { type: 'i128' }), // 100 XLM
  ]);

  // Init LearnEarn
  await invoke(learnEarnId, 'initialize', [
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(adminAddress), { type: 'address' }),
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(XLM_TOKEN_ADDRESS), { type: 'address' }),
  ]);

  console.log('\n--- ALL DONE ---');
  console.log(`REWARD_VAULT_CONTRACT_ID=${rewardVaultId}`);
  console.log(`MERCHANT_ESCROW_CONTRACT_ID=${merchantEscrowId}`);
  console.log(`STREAK_TRACKER_CONTRACT_ID=${streakTrackerId}`);
  console.log(`LEARN_EARN_CONTRACT_ID=${learnEarnId}`);
  console.log(`XLM_TOKEN_ADDRESS=${XLM_TOKEN_ADDRESS}`);
}

deployAndInit().catch(console.error);
