import * as StellarSdk from '@stellar/stellar-sdk';
import 'dotenv/config';

const SOROBAN_RPC_URL = process.env.SOROBAN_RPC_URL || 'https://soroban-testnet.stellar.org';
const NETWORK_PASSPHRASE = process.env.NETWORK_PASSPHRASE || StellarSdk.Networks.TESTNET;
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || '';
const REWARD_VAULT_ID = process.env.REWARD_VAULT_CONTRACT_ID || '';
const XLM_TOKEN_ADDRESS = process.env.XLM_TOKEN_ADDRESS || '';

async function initializeRewardVault() {
  if (!ADMIN_SECRET_KEY || !REWARD_VAULT_ID) {
    console.error('Missing env vars');
    return;
  }

  const rpc = new StellarSdk.rpc.Server(SOROBAN_RPC_URL);
  const keypair = StellarSdk.Keypair.fromSecret(ADMIN_SECRET_KEY);
  const adminAddress = keypair.publicKey();

  console.log(`Initializing RewardVault ${REWARD_VAULT_ID} with admin ${adminAddress}`);

  const account = await rpc.getAccount(adminAddress);
  const contract = new StellarSdk.Contract(REWARD_VAULT_ID);

  // cashback_rate: 200 (2%)
  // signup_bonus: 5 XLM (50000000)
  // referral_bonus: 10 XLM (100000000)
  const args = [
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(adminAddress), { type: 'address' }),
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(XLM_TOKEN_ADDRESS), { type: 'address' }),
    StellarSdk.nativeToScVal(200, { type: 'u32' }),
    StellarSdk.nativeToScVal(50000000n, { type: 'i128' }),
    StellarSdk.nativeToScVal(100000000n, { type: 'i128' }),
  ];

  const transaction = new StellarSdk.TransactionBuilder(account, {
    fee: '100000',
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call('initialize', ...args))
    .setTimeout(30)
    .build();

  console.log('Simulating...');
  const simulated = await rpc.simulateTransaction(transaction);
  if (StellarSdk.rpc.Api.isSimulationError(simulated)) {
    console.error('Simulation failed:', JSON.stringify(simulated, null, 2));
    return;
  }

  const prepared = StellarSdk.rpc.assembleTransaction(transaction, simulated).build();
  prepared.sign(keypair);

  console.log('Submitting...');
  const sendResponse = await rpc.sendTransaction(prepared);
  if (sendResponse.status === 'ERROR') {
    console.error('Submission failed:', sendResponse);
    return;
  }

  console.log('Waiting for confirmation...', sendResponse.hash);
  let getResponse = await rpc.getTransaction(sendResponse.hash);
  while (getResponse.status === 'NOT_FOUND') {
    await new Promise(r => setTimeout(r, 1000));
    getResponse = await rpc.getTransaction(sendResponse.hash);
  }

  console.log('Result:', getResponse.status);
}

initializeRewardVault().catch(console.error);
