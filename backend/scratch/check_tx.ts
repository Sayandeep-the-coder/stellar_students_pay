import * as StellarSdk from '@stellar/stellar-sdk';
import 'dotenv/config';

const SOROBAN_RPC_URL = process.env.SOROBAN_RPC_URL || 'https://soroban-testnet.stellar.org';

async function checkTx() {
  const rpc = new StellarSdk.rpc.Server(SOROBAN_RPC_URL);
  const hash = 'ded4244eef52ba8107937d84b223fee92b84807c2c0c967ab2453eb0fd57df9b';
  const resp = await rpc.getTransaction(hash);
  console.log(JSON.stringify(resp, null, 2));
}

checkTx().catch(console.error);
