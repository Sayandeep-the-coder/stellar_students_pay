# ARCHITECTURE.md
## Stellar Student Pay — Technical Architecture
**Version:** 3.0.0 (Stellar ID + Wallet Password + On-Chain Edition)

---

## 1. Core Design Philosophy

```
┌─────────────────────────────────────────────────────────────┐
│                  THREE LAYER SYSTEM                         │
│                                                             │
│  Layer 1 — IDENTITY    (Backend)                           │
│  Stellar ID like UPI ID → linked to wallet public key      │
│  Auth data stored in MongoDB                               │
│                                                             │
│  Layer 2 — TRANSACTION (Backend + Stellar Network)         │
│  Wallet password → decrypt key → sign tx → on-chain        │
│  Every payment verified by Stellar validators              │
│                                                             │
│  Layer 3 — TRUST       (Smart Contracts)                   │
│  Rewards, cashback, escrow, streaks — all on-chain         │
│  Cannot be manipulated by our backend                      │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Full System Architecture

```
┌───────────────────────────────────────────────────────────────────┐
│                          CLIENTS                                  │
│     Mobile App (React Native)       Web App (Next.js)             │
│                                                                   │
│  User enters:                                                     │
│  → Stellar ID (sayandeep@kgec.stellar) to pay/receive            │
│  → Wallet Password to authorize every transaction                 │
└──────────────────────┬────────────────────────┬───────────────────┘
                       │                        │
                       ▼                        ▼
┌──────────────────────────────────────────────────────────────────┐
│                        BACKEND (Node.js + Hono)                  │
│                                                                  │
│  ┌──────────────┐  ┌─────────────────┐  ┌──────────────────────┐ │
│  │  Auth Service│  │  Stellar ID /   │  │  Contract Caller     │ │
│  │  JWT + bcrypt│  │  Federation     │  │  (Soroban Invoker)   │ │
│  └──────────────┘  │  Server         │  └──────────┬───────────┘ │
│                    └────────┬────────┘             │             │
│  ┌──────────────┐           │           ┌──────────▼───────────┐ │
│  │  Payment     │           │           │  Bull Queue          │ │
│  │  Service     │           │           │  (async contract     │ │
│  │  (sign + tx) │           │           │   calls)             │ │
│  └──────┬───────┘           │           └──────────────────────┘ │
└─────────┼─────────────────── ┼───────────────────────────────────┘
          │                    │
          ▼                    ▼
┌─────────────────┐  ┌──────────────────────┐
│   DATA LAYER    │  │  FEDERATION SERVER    │
│                 │  │                       │
│  MongoDB Atlas  │  │  Stellar ID lookup    │
│  (users, txns,  │  │  GET /federation      │
│   rewards)      │  │  ?q=sayan@kgec.stellar│
│                 │  │  → GABC...XYZ         │
│  Redis          │  └──────────────────────┘
│  (cache, queue, │
│   sessions)     │
└─────────────────┘
          │
          ▼
┌───────────────────────────────────────────────────────────────────┐
│                      STELLAR NETWORK                              │
│                                                                   │
│  ┌────────────────────────┐   ┌───────────────────────────────┐  │
│  │   Horizon API          │   │   Soroban Smart Contracts     │  │
│  │                        │   │                               │  │
│  │   - Submit tx          │   │   RewardVault                 │  │
│  │   - Stream events      │   │   MerchantEscrow              │  │
│  │   - Query balances     │   │   StreakTracker                │  │
│  │   - Transaction history│   │   LearnAndEarn                │  │
│  └────────────────────────┘   │   Badges                      │  │
│                               └───────────────────────────────┘  │
└───────────────────────────────────────────────────────────────────┘
```

---

## 3. Stellar ID ↔ Auth ↔ Wallet — How They Link

```
┌───────────────────────────────────────────────────────┐
│                  MongoDB: users                        │
│                                                        │
│  ← AUTH LAYER →              ← WALLET LAYER →          │
│  name: "Sayandeep"           stellarPublicKey: "GABC..." │
│  phone: "+91987..."          encryptedSecretKey: "IV:CIPHER" │
│  email: "s@kgec.ac.in"      walletPasswordHash: "$2b$..."  │
│  passwordHash: "$2b$..."                               │
│                                                        │
│  ← IDENTITY LAYER →                                    │
│  stellarId: "sayandeep@kgec.stellar"  ← THE UPI ID    │
│                                                        │
│  ← REWARD LAYER →                                      │
│  referralCode: "SAYAN123"                              │
│  totalEarnedXLM: 45.23                                 │
│  rewardStreak: 7                                       │
└───────────────────────────────────────────────────────┘

These are NOT three separate systems.
They are THREE VIEWS of the same user record.
One signup → all three layers created instantly.
```

---

## 4. Registration Flow (One Signup → Everything Created)

```
Client sends:
{
  name, phone, email,
  appPassword,         ← to log in to app
  walletPassword,      ← to authorize transactions (UPI PIN equivalent)
  college: "KGEC"
}

Backend does ALL of this in one transaction:

Step 1 → Hash appPassword (bcrypt, 12 rounds)
Step 2 → Hash walletPassword (bcrypt, 12 rounds) — stored separately
Step 3 → Generate Stellar keypair
           publicKey:  "GABC...XYZ"  ← public, stored plain
           secretKey:  "SXYZ...ABC"  ← NEVER stored plain
Step 4 → Encrypt secretKey with walletPassword (AES-256-CBC)
           encryptedSecretKey: "IV:CIPHERTEXT"
Step 5 → Assign Stellar ID: "sayandeep@kgec.stellar"
Step 6 → Save full user document to MongoDB
Step 7 → Register in Federation Server (in-memory map or Redis)
           "sayandeep@kgec.stellar" → "GABC...XYZ"
Step 8 → Fund new wallet with 1 XLM (Stellar account activation)
           Platform wallet → GABC...XYZ (Horizon API)
Step 9 → Queue: RewardVault.pay_signup_bonus("GABC...XYZ")
Step 10 → Return JWT + stellarId + publicKey to client
```

---

## 5. Transaction Authorization (Wallet Password Flow)

```
Client sends:
POST /pay
{
  receiverStellarId: "rahul@kgec.stellar",
  amountINR: 50,
  walletPassword: "user_wallet_pin",     ← entered fresh every time
  memo: "Lunch"
}
Headers: Authorization: Bearer JWT_TOKEN

Backend:
Step 1  → Verify JWT (is user logged in?)
Step 2  → bcrypt.compare(walletPassword, user.walletPasswordHash)
           ✅ match → continue
           ❌ fail → increment failedAttempts, return 401
Step 3  → Check failedAttempts < 5 (else wallet locked 30min)
Step 4  → Query Federation Server for receiverStellarId
           GET /federation?q=rahul@kgec.stellar
           ← { account_id: "GDEF...XYZ" }
Step 5  → CoinGecko: get XLM/INR price (Redis cached 30s)
           amountXLM = 50 / 21739.13 = 0.0023 XLM
Step 6  → Horizon: load sender's Stellar account
Step 7  → AES-256 decrypt: encryptedSecretKey → secretKey (in RAM)
Step 8  → Build Stellar transaction:
           - payment operation (sender → receiver, 0.0023 XLM)
           - memo: "StellarStudentPay: Lunch"
           - timeout: 30 seconds
Step 9  → Sign transaction with secretKey
Step 10 → secretKey = null  ← CLEARED FROM MEMORY
Step 11 → Submit signed transaction to Stellar Horizon
Step 12 → Horizon returns txHash (confirmed in ~5 seconds)
Step 13 → Store transaction in MongoDB
Step 14 → Push job to contract queue:
           { type: "cashback", sender, amountXLM, txHash }
Step 15 → Reset failedAttempts = 0
Step 16 → Emit WebSocket to both sender and receiver

Client receives:
{
  success: true,
  txHash: "TXHASH...",
  stellarExplorerUrl: "https://stellar.expert/tx/TXHASH",
  amountXLM: 0.0023,
  amountINR: 50,
  receiverStellarId: "rahul@kgec.stellar"
}

[5-10 seconds later via WebSocket]
{ type: "cashback", xlmEarned: 0.000046, message: "2% cashback earned 🎉" }
```

---

## 6. Backend Folder Structure

```
apps/api/src/
├── index.ts
│
├── routes/
│   ├── auth.routes.ts          # register, login, refresh
│   ├── federation.routes.ts    # GET /federation (public, Stellar standard)
│   ├── wallet.routes.ts        # balance, address, history
│   ├── payment.routes.ts       # POST /pay, POST /pay/qr, POST /pay/id
│   ├── reward.routes.ts        # cashback history, streak, leaderboard
│   ├── merchant.routes.ts      # register, dashboard, withdraw
│   ├── learn.routes.ts         # modules, quiz, complete
│   └── admin.routes.ts         # KYC, college management
│
├── services/
│   ├── auth.service.ts         # JWT, bcrypt, registration
│   ├── stellarId.service.ts    # Stellar ID generation + federation ⭐
│   ├── payment.service.ts      # Decrypt key, sign, submit tx ⭐
│   ├── stellar.service.ts      # Horizon API wrapper
│   ├── contract.service.ts     # Soroban RPC wrapper ⭐
│   ├── price.service.ts        # CoinGecko XLM/INR (Redis cached)
│   ├── reward.service.ts       # Cashback calculation
│   ├── notify.service.ts       # WebSocket + push + email
│   └── crypto.service.ts       # AES encrypt/decrypt ⭐
│
├── contracts/                  # Soroban contract callers
│   ├── reward-vault.ts         # pay_cashback, pay_signup_bonus
│   ├── streak-tracker.ts       # check_in, get_streak
│   ├── merchant-escrow.ts      # deposit, release, refund
│   └── learn-earn.ts           # complete_module, is_completed
│
├── models/
│   ├── user.model.ts           # includes stellarId + encryptedSecretKey
│   ├── transaction.model.ts
│   ├── reward.model.ts
│   └── merchant.model.ts
│
├── middleware/
│   ├── auth.middleware.ts      # JWT verify
│   ├── walletAuth.middleware.ts # wallet password verify ⭐
│   └── ratelimit.middleware.ts
│
├── queues/
│   ├── contract.queue.ts       # Bull queue for async contract calls
│   └── notify.queue.ts
│
└── workers/
    ├── contract.worker.ts      # processes contract queue
    └── horizon.worker.ts       # streams Stellar events
```

---

## 7. Smart Contracts Folder Structure

```
contracts/
├── Cargo.toml                  # workspace
├── reward_vault/src/lib.rs     # cashback, signup, referral payouts
├── streak_tracker/src/lib.rs   # daily check-in, milestone XLM
├── merchant_escrow/src/lib.rs  # payment escrow, release, refund
├── learn_and_earn/src/lib.rs   # module completion + XLM reward
└── badges/src/lib.rs           # on-chain achievement badges (Phase 3)
```

---

## 8. Federation Server Design

```typescript
// In-memory map (Phase 1) → Redis (Phase 2) → Distributed (Phase 3)

// Redis structure:
// federation:id:sayandeep@kgec.stellar → "GABC...XYZ"
// federation:key:GABC...XYZ → "sayandeep@kgec.stellar"

// Public endpoint (no auth, Stellar standard)
GET /federation?q=sayandeep@kgec.stellar&type=name
→ {
    stellar_address: "sayandeep@kgec.stellar",
    account_id: "GABC...XYZ",
    memo_type: "text",
    memo: "Sayandeep · KGEC"
  }

// stellar.toml served at:
// https://stellarstudenypay.com/.well-known/stellar.toml
// → tells the world where our federation server lives
// → any Stellar wallet can now pay our users by Stellar ID
```

---

## 9. Tech Stack Summary

| Layer | Technology |
|---|---|
| Web Frontend | Next.js 14 + Tailwind + shadcn/ui |
| Mobile | React Native (Expo) |
| Backend | Node.js + Hono |
| Auth | JWT (app) + bcrypt (wallet password) |
| Database | MongoDB Atlas |
| Cache + Queue | Upstash Redis + Bull |
| Stellar Payments | Stellar Horizon API + stellar-sdk |
| Smart Contracts | Soroban (Rust) |
| Contract RPC | Soroban RPC |
| Federation | Custom server (Stellar Federation Protocol) |
| Email | Resend SDK |
| Deploy | Vercel (web) + Render (API) + Stellar Mainnet (contracts) |

---

## 10. Environment Variables

```env
# Auth
JWT_SECRET=
BCRYPT_ROUNDS=12
AES_ENCRYPTION_KEY=          # 32 bytes for AES-256

# Database
MONGODB_URI=
REDIS_URL=

# Stellar
HORIZON_URL=https://horizon.stellar.org
SOROBAN_RPC_URL=https://soroban-mainnet.stellar.org
PLATFORM_SECRET_KEY=         # funds new wallets
ADMIN_SECRET_KEY=            # calls smart contracts
XLM_TOKEN_ADDRESS=

# Smart Contract IDs
REWARD_VAULT_CONTRACT_ID=
STREAK_TRACKER_CONTRACT_ID=
MERCHANT_ESCROW_CONTRACT_ID=
LEARN_EARN_CONTRACT_ID=

# External
COINGECKO_API_KEY=
RESEND_API_KEY=
CLOUDINARY_URL=

# Federation
FEDERATION_DOMAIN=stellarstudenypay.com
```

---

## 11. Deployment Order

```
1 → MongoDB Atlas
2 → Upstash Redis
3 → Backend on Render (with federation server built-in)
4 → stellar.toml published at domain root
5 → Soroban contracts → Stellar testnet
6 → Initialize contracts + add IDs to .env
7 → Next.js web on Vercel
8 → Full flow test on testnet
9 → Soroban contracts → Stellar mainnet
10 → Go live 🚀
```
