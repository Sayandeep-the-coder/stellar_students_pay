import * as StellarSdk from '@stellar/stellar-sdk';
import 'dotenv/config';

const HORIZON_URL = process.env.HORIZON_URL || 'https://horizon-testnet.stellar.org';
const NETWORK_PASSPHRASE = process.env.NETWORK_PASSPHRASE || StellarSdk.Networks.TESTNET;
const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || '';
const REWARD_VAULT_ID = process.env.REWARD_VAULT_CONTRACT_ID || '';

async function fundVault() {
  const server = new StellarSdk.Horizon.Server(HORIZON_URL);
  const keypair = StellarSdk.Keypair.fromSecret(ADMIN_SECRET_KEY);
  
  const account = await server.loadAccount(keypair.publicKey());
  const transaction = new StellarSdk.TransactionBuilder(account, {
    fee: StellarSdk.BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(StellarSdk.Operation.payment({
      destination: REWARD_VAULT_ID,
      asset: StellarSdk.Asset.native(),
      amount: '100', // 100 XLM
    }))
    .setTimeout(30)
    .build();

  transaction.sign(keypair);
  const resp = await server.submitTransaction(transaction);
  console.log('Funded! Hash:', resp.hash);
}

fundVault().catch(console.error);
