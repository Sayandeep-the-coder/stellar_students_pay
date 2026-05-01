# STELLAR_ID.md
## Stellar Student Pay — Stellar ID System
## The UPI ID of Stellar

---

## 1. What Is a Stellar ID?

Just like UPI gives every user a human-readable payment address:
```
UPI ID:       sayandeep@okaxis
Stellar ID:   sayandeep@kgec.stellar
```

A **Stellar ID** is a human-readable identifier that:
- Is unique across the entire platform
- Maps to the user's Stellar wallet public key
- Is used for sending/receiving payments (no wallet address needed)
- Is tied to the user's auth account in our backend
- Is registered on-chain via Stellar's **Federation Protocol**

---

## 2. Stellar ID Format

```
{username}@{college}.stellar

Examples:
  sayandeep@kgec.stellar
  rahul@jadavpur.stellar
  priya@iitbombay.stellar
  canteen@kgec.stellar        ← merchant ID
  fest2026@kgec.stellar       ← event ID
```

Rules:
- Username: lowercase, alphanumeric, 3–20 chars
- College: short college code (kgec, iitb, ju, etc.)
- Unique per platform — no duplicates
- Cannot be changed after registration (like UPI ID)

---

## 3. How It Works — Full Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    STELLAR ID SYSTEM                        │
│                                                             │
│  User registers with phone + college email + password       │
│                          │                                  │
│                          ▼                                  │
│  Backend generates:                                         │
│    → Stellar keypair (publicKey + secretKey)                │
│    → Assigns Stellar ID: sayandeep@kgec.stellar             │
│    → Encrypts secretKey with wallet password (AES-256)      │
│    → Stores in MongoDB:                                     │
│        stellarId: "sayandeep@kgec.stellar"                  │
│        publicKey: "GABC...XYZ"                              │
│        encryptedSecretKey: "AES256_ENCRYPTED"               │
│                          │                                  │
│                          ▼                                  │
│  Federation Server registers:                               │
│    sayandeep@kgec.stellar → GABC...XYZ                      │
│    (Publicly resolvable via Stellar Federation Protocol)    │
│                          │                                  │
│                          ▼                                  │
│  Smart Contract activates wallet:                           │
│    RewardVault.pay_signup_bonus(publicKey)                  │
│    → 5 XLM lands in wallet on Stellar mainnet               │
└─────────────────────────────────────────────────────────────┘
```

---

## 4. Payment Using Stellar ID

### Sender Flow
```
1. Student opens app
2. Types: "sayandeep@kgec.stellar"  ← just like typing a UPI ID
3. App queries Federation Server → resolves to GABC...XYZ
4. Student enters amount in INR: ₹50
5. App shows: "Send ₹50 (= 0.0023 XLM) to Sayandeep at KGEC?"
6. Student enters WALLET PASSWORD
7. Backend decrypts secretKey in RAM
8. Stellar transaction signed + submitted
9. On-chain in 5 seconds
10. Cashback contract auto-triggers
```

### Receiver Flow
```
1. Payment arrives at GABC...XYZ on Stellar network
2. Backend detects via Horizon event stream
3. WebSocket push to receiver app
4. Receiver sees: "₹50 received from rahul@kgec.stellar 🎉"
5. Balance updates in real-time
```

---

## 5. Wallet Password vs App Password

This is the most important UX design decision.

```
APP PASSWORD (login)          WALLET PASSWORD (transactions)
─────────────────────         ──────────────────────────────
Used to: log into app         Used to: authorize transactions
Stored as: bcrypt hash        Stored as: AES-256 key to decrypt
Changes: via forgot password      secret key
                              Changes: requires re-encryption
Similar to: Instagram login   Similar to: UPI PIN
```

**Every transaction requires Wallet Password.**
The wallet password decrypts the Stellar secret key in-memory.
Secret key signs the transaction.
Secret key immediately cleared from RAM.
Transaction goes on-chain.

This is exactly how UPI PIN works — you don't stay "logged in" for payments. Every payment needs the PIN.

---

## 6. Federation Server

Stellar Federation Protocol allows resolving human-readable addresses to wallet public keys. We run our own Federation Server.

### How Federation Works
```
Step 1: User types sayandeep@kgec.stellar in payment field

Step 2: App queries our Federation Server:
  GET https://federation.stellarstudenypay.com/federation
      ?q=sayandeep@kgec.stellar
      &type=name

Step 3: Federation Server responds:
  {
    "stellar_address": "sayandeep@kgec.stellar",
    "account_id": "GABC...XYZ",
    "memo_type": "text",
    "memo": "KGEC Student"
  }

Step 4: App uses account_id (GABC...XYZ) for Stellar transaction
```

### Federation Server Implementation (Backend)
```typescript
// routes/federation.routes.ts
// This is a PUBLIC endpoint — no auth required
// Stellar wallets + third-party apps can query it

app.get('/federation', async (c) => {
  const q = c.req.query('q')         // sayandeep@kgec.stellar
  const type = c.req.query('type')   // "name"

  if (type !== 'name') {
    return c.json({ error: 'unsupported type' }, 400)
  }

  const user = await UserModel.findOne({ stellarId: q })
  if (!user) {
    return c.json({ error: 'not found' }, 404)
  }

  return c.json({
    stellar_address: user.stellarId,
    account_id: user.stellarPublicKey,
    memo_type: 'text',
    memo: `${user.name} · ${user.college}`
  })
})
```

### stellar.toml (Published at your domain)
```toml
# https://stellarstudenypay.com/.well-known/stellar.toml
# This tells Stellar network where to find our federation server

FEDERATION_SERVER="https://federation.stellarstudenypay.com/federation"
AUTH_SERVER="https://api.stellarstudenypay.com/auth"
NETWORK_PASSPHRASE="Public Global Stellar Network ; September 2015"

[[ACCOUNTS]]
# Platform reserve wallet
"GABC...PLATFORM"

[[ACCOUNTS]]
# Reward vault wallet
"GDEF...REWARDVAULT"
```

---

## 7. Data Model — How Auth Links to Wallet

```
MongoDB: users collection
─────────────────────────────────────────────────
{
  // Auth fields (managed by backend)
  _id: ObjectId,
  name: "Sayandeep",
  phone: "+919876543210",
  email: "sayandeep@kgec.ac.in",
  passwordHash: "$2b$12$...",         ← app login password (bcrypt)
  walletPasswordHash: "$2b$12$...",   ← wallet PIN (bcrypt, separate)

  // Stellar Identity
  stellarId: "sayandeep@kgec.stellar",  ← THE UPI-LIKE ID
  stellarPublicKey: "GABC...XYZ",       ← public, shareable
  encryptedSecretKey: "IV:CIPHERTEXT",  ← AES-256 encrypted with wallet password

  // Profile
  college: "KGEC",
  collegeCode: "kgec",
  year: 4,
  role: "student",

  // Rewards
  referralCode: "SAYAN123",
  referredBy: ObjectId,
  totalEarnedXLM: 45.23,
  rewardStreak: 7,
  lastActiveDate: ISODate,

  // Security
  kycStatus: "verified",
  lastWalletActivity: ISODate,
  failedWalletAttempts: 0,       ← lockout after 5 failed attempts
  walletLockedUntil: null,

  createdAt: ISODate,
  updatedAt: ISODate
}
```

---

## 8. Transaction Authorization Flow

Every single transaction follows this exact flow:

```
[CLIENT]
User enters: amount + receiver Stellar ID + wallet password
         │
         ▼
[BACKEND] POST /pay
  Step 1: Verify JWT (app login) — is user logged in?
  Step 2: Verify wallet password — bcrypt compare
  Step 3: Check wallet not locked (failed attempts < 5)
  Step 4: Fetch receiver's publicKey from Federation Server
  Step 5: Convert INR → XLM (CoinGecko cached price)
  Step 6: Fetch sender's Stellar account (Horizon API)
  Step 7: Decrypt secretKey using wallet password (AES-256)
  Step 8: Build Stellar transaction object
  Step 9: Sign transaction with secretKey
  Step 10: Clear secretKey from memory ← CRITICAL
  Step 11: Submit signed transaction to Stellar Horizon
         │
         ▼
[STELLAR NETWORK]
  Transaction validated by Stellar validators
  Confirmed in ~5 seconds
  On-chain forever — verifiable by anyone
         │
         ▼
[SMART CONTRACTS] (async via queue)
  MerchantEscrow.deposit() — if merchant payment
  RewardVault.pay_cashback() — 2% back to sender
         │
         ▼
[BACKEND]
  Store transaction in MongoDB
  Emit WebSocket event to both parties
  Send push notification
         │
         ▼
[CLIENT]
  "✅ Sent ₹50 to sayandeep@kgec.stellar"
  "🎉 +0.046 XLM cashback earned"
```

---

## 9. Security Rules for Wallet Password

```
1. NEVER sent over network after initial setup
   ← Backend only receives it to decrypt key, then discards

2. NEVER stored in plain text anywhere
   ← Stored as bcrypt hash (separate from app password)

3. Wallet locks after 5 wrong attempts
   ← 30-minute lockout, email alert sent

4. Wallet password change = re-encrypt all keys
   ← Old encrypted key deleted, new one generated

5. Secret key decrypted in RAM for < 100ms
   ← Cleared immediately after signing

6. 2FA option for high-value transactions (> ₹1000)
   ← OTP to registered phone
```

---

## 10. Stellar ID Registration Sequence

```
Client                Backend               Stellar Network
  │                      │                        │
  │── POST /auth/register ──►                     │
  │   { name, phone,      │                       │
  │     email, password,  │                       │
  │     walletPassword,   │                       │
  │     college }         │                       │
  │                       │                       │
  │              Generate Stellar keypair          │
  │              Encrypt secretKey (AES-256)       │
  │              Assign stellarId                  │
  │                       │                       │
  │              ◄── Fund account (2 XLM) ────────│
  │                       │── Stellar tx ────────►│
  │                       │   (platform → user)   │
  │                       │                       │
  │              Register in Federation Server     │
  │              Store in MongoDB                  │
  │                       │                       │
  │              Queue: RewardVault.pay_signup_bonus()
  │                       │                       │
  │◄── 200 OK ────────────│                       │
  │  { token, stellarId,  │                       │
  │    publicKey }        │                       │
  │                       │                       │
  │     [5-10 seconds later]                      │
  │◄── WebSocket: "5 XLM signup bonus arrived 🎉" │
```

---

## 11. Stellar ID Lookup (from any Stellar wallet)

Because we implement standard Stellar Federation Protocol, any Stellar-compatible wallet in the world can pay a student using just their Stellar ID.

```
Lobstr wallet user → types sayandeep@kgec.stellar
→ Lobstr queries our federation server
→ Gets GABC...XYZ
→ Sends XLM directly to student

Student receives XLM from outside our app
→ Our backend detects via Horizon stream
→ Student notified instantly
```

This means students can receive XLM from **anywhere in the world** — not just from within our app. That's the power of building on the open Stellar standard.
