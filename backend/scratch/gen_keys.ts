import { Keypair } from '@stellar/stellar-sdk';

const platform = Keypair.random();
const admin = Keypair.random();

console.log('PLATFORM_PUBLIC_KEY=' + platform.publicKey());
console.log('PLATFORM_SECRET_KEY=' + platform.secret());
console.log('ADMIN_PUBLIC_KEY=' + admin.publicKey());
console.log('ADMIN_SECRET_KEY=' + admin.secret());
