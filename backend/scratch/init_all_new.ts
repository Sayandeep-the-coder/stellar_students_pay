import * as StellarSdk from '@stellar/stellar-sdk';
import 'dotenv/config';

const NETWORK_PASSPHRASE = 'Test SDF Network ; September 2015';
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || '';
const XLM_TOKEN_ADDRESS = process.env.XLM_TOKEN_ADDRESS || '';
const REWARD_VAULT_ID = process.env.REWARD_VAULT_CONTRACT_ID || '';
const MERCHANT_ESCROW_ID = process.env.MERCHANT_ESCROW_CONTRACT_ID || '';
const STREAK_TRACKER_ID = process.env.STREAK_TRACKER_CONTRACT_ID || '';
const LEARN_EARN_ID = process.env.LEARN_EARN_CONTRACT_ID || '';

async function initAll() {
  const keypair = StellarSdk.Keypair.fromSecret(ADMIN_SECRET_KEY);
  const adminAddress = keypair.publicKey();
  console.log('Admin:', adminAddress);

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
        console.error(`Simulation failed for ${method} on ${contractId}:`, JSON.stringify(simulated, null, 2));
        return;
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
  await invoke(REWARD_VAULT_ID, 'initialize', [
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(adminAddress), { type: 'address' }),
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(XLM_TOKEN_ADDRESS), { type: 'address' }),
    StellarSdk.nativeToScVal(200, { type: 'u32' }),
    StellarSdk.nativeToScVal(50000000n, { type: 'i128' }),
    StellarSdk.nativeToScVal(100000000n, { type: 'i128' }),
  ]);

  // Init MerchantEscrow
  await invoke(MERCHANT_ESCROW_ID, 'initialize', [
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(adminAddress), { type: 'address' }),
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(XLM_TOKEN_ADDRESS), { type: 'address' }),
  ]);

  // Init StreakTracker
  await invoke(STREAK_TRACKER_ID, 'initialize', [
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(adminAddress), { type: 'address' }),
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(XLM_TOKEN_ADDRESS), { type: 'address' }),
    StellarSdk.nativeToScVal(50000000n, { type: 'i128' }), // 5 XLM
    StellarSdk.nativeToScVal(250000000n, { type: 'i128' }), // 25 XLM
    StellarSdk.nativeToScVal(1000000000n, { type: 'i128' }), // 100 XLM
  ]);

  // Init LearnEarn
  await invoke(LEARN_EARN_ID, 'initialize', [
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(adminAddress), { type: 'address' }),
    StellarSdk.nativeToScVal(StellarSdk.Address.fromString(XLM_TOKEN_ADDRESS), { type: 'address' }),
  ]);

  console.log('\n--- INITIALIZATION DONE ---');
}

initAll().catch(console.error);
