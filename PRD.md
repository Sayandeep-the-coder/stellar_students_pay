# PRD.md
## Stellar Student Pay — Product Requirements Document
**Version:** 2.0.0 (Backend + Smart Contract Edition)
**Author:** Sayandeep | KGEC
**Date:** April 2026

---

## 1. Vision

> Make XLM useful for normal students — payments, rewards, savings, tipping — without them ever feeling like they are "doing crypto."

Every feature in this app is powered by **two layers working together:**
- **Backend (Node.js + Hono)** — handles speed, UX, user data, off-chain logic
- **Smart Contracts (Soroban / Rust)** — handles money, rewards, trust, on-chain proof

---

## 2. The Two-Layer Rule

| If a feature involves... | Use |
|---|---|
| User accounts, auth, sessions | Backend only |
| Sending XLM payments | Backend (build + sign tx) |
| Paying out rewards / cashback | Smart Contract |
| Real-time price conversion | Backend (CoinGecko API) |
| Storing transaction history | Backend (MongoDB) |
| Streak milestone XLM payout | Smart Contract |
| Quiz verification (Learn & Earn) | Backend verifies → Contract pays |
| Merchant escrow + release | Smart Contract |
| Push notifications / email | Backend only |
| Dispute refunds | Admin triggers → Contract refunds |

---

## 3. Features — Phase by Phase

---

### PHASE 1 — MVP (Month 1–2)
**Theme: Core wallet + QR payments at KGEC**

---

#### F1 — Student Wallet (Backend)

**What it does:** Creates a Stellar wallet automatically when a student signs up. Student never sees a seed phrase. Wallet is managed by the app.

**Backend responsibilities:**
- Generate Stellar keypair (publicKey + secretKey)
- Encrypt secretKey with AES-256 using user's hashed password
- Store encrypted key in MongoDB — never plain text
- Fetch XLM balance from Stellar Horizon API
- Show balance in both XLM and INR (CoinGecko conversion)
- Full transaction history from MongoDB

**Smart Contract:** ❌ Not needed at wallet level

**API endpoints:**
```
POST /auth/register   → creates wallet on signup
GET  /wallet/balance  → XLM + INR balance
GET  /wallet/address  → public key + QR code
GET  /transactions    → history from MongoDB
```

---

#### F2 — QR Pay (Backend + Smart Contract)

**What it does:** Student scans merchant QR, pays in XLM (shown as INR), money lands in escrow, then released to merchant.

**Backend responsibilities:**
- Receive QR scan data (merchantId)
- Convert INR amount → XLM via CoinGecko
- Decrypt student secret key in RAM (<100ms)
- Build + sign Stellar transaction
- Submit to Stellar Horizon
- Receive confirmation → push job to contract queue
- Store transaction in MongoDB
- WebSocket push to both student and merchant

**Smart Contract — MerchantEscrow:**
- `deposit()` — locks XLM from student in escrow on-chain
- `release()` — backend triggers after merchant QR confirms
- `refund()` — if dispute, admin triggers refund to student

**Why contract here:** Student and merchant don't have to trust our backend to handle their money correctly. The escrow contract is open-source and verifiable.

**Flow:**
```
Student pays → Backend signs tx → Horizon submits →
MerchantEscrow.deposit() → Backend confirms →
MerchantEscrow.release() → Merchant receives XLM
```

---

#### F3 — Signup Bonus (Backend + Smart Contract)

**What it does:** New student gets 5 XLM bonus on first signup.

**Backend responsibilities:**
- Detect new registration
- Push "signup bonus" job to contract queue
- Record bonus in MongoDB once contract confirms

**Smart Contract — RewardVault:**
- `pay_signup_bonus(student_address)` — sends 5 XLM from vault to student
- Emits on-chain event as proof

**Why contract:** Signup bonus is a financial promise. If backend paid it manually, students must trust us. With contract, anyone can verify every bonus on Stellar Explorer.

---

#### F4 — 2% Cashback Rewards (Backend + Smart Contract)

**What it does:** Every payment gives student 2% cashback in real XLM, automatically.

**Backend responsibilities:**
- After payment confirmation, calculate 2% of XLM amount
- Push cashback job to Bull queue (async — don't make user wait)
- Record cashback in MongoDB after contract confirms

**Smart Contract — RewardVault:**
- `pay_cashback(student, payment_amount)` — sends 2% XLM from vault
- Cashback rate stored in contract (immutable unless admin updates)
- Emits on-chain event

**Why async queue:** Contract calls take 3–10 seconds. User gets "Payment sent ✅" immediately. Cashback arrives 5–10 seconds later via WebSocket push.

---

#### F5 — Referral Bonus (Backend + Smart Contract)

**What it does:** When referred friend makes their first payment, referrer gets 10 XLM.

**Backend responsibilities:**
- Track referral codes in MongoDB
- Detect first payment by referred user
- Push referral job to contract queue

**Smart Contract — RewardVault:**
- `pay_referral_bonus(referrer, new_user)` — sends 10 XLM to referrer
- Cannot be called twice for same referral pair (contract enforces)

---

#### F6 — Merchant Dashboard (Backend only)

**What it does:** Merchants see daily/weekly earnings, transaction count, top customers.

**Backend responsibilities:**
- MongoDB aggregation queries for analytics
- Horizon API queries for incoming XLM transactions
- Withdraw flow: XLM → INR via off-ramp partner
- QR code generation (Cloudinary)

**Smart Contract:** ❌ Not needed (analytics are read-only)

---

### PHASE 2 — Utility Layer (Month 3–4)
**Theme: More ways to use XLM + Daily engagement**

---

#### F7 — Streak Rewards (Backend + Smart Contract)

**What it does:** Use the app daily → build streak → hit milestones → earn bonus XLM automatically.

**Backend responsibilities:**
- Track last active date in MongoDB
- Trigger `check_in()` on streak contract daily when user opens app
- Read streak data from contract for UI display
- Push milestone notification when bonus is earned

**Smart Contract — StreakTracker:**
- `check_in(student)` — updates streak on-chain, checks milestone
- If streak = 7 days → auto-sends 5 XLM from contract to student
- If streak = 30 days → auto-sends 25 XLM
- If streak = 100 days → auto-sends 100 XLM
- `get_streak(student)` → returns current streak, longest streak
- Streak resets if student misses a day (contract enforces, not backend)

**Why contract:** Milestone payouts are financial. Students must trust that hitting 30 days = 25 XLM guaranteed. Backend could lie. Contract cannot.

---

#### F8 — Learn & Earn (Backend + Smart Contract)

**What it does:** Students complete short lessons about Stellar/XLM → earn XLM per module.

**Backend responsibilities:**
- Serve lesson content (text, video links, quiz questions)
- Verify quiz answers (multiple choice, backend checks correctness)
- After verification → call contract to release reward
- Track which modules completed in MongoDB

**Smart Contract — LearnAndEarn:**
- `complete_module(student, module_id, proof)` — admin signs completion proof
- Sends XLM reward from contract to student
- Stores completion on-chain — cannot claim same module twice
- `is_completed(student, module_id)` → returns bool

**Why split:** Quiz logic is complex (answer checking, content) → backend. But reward payout is money → contract.

---

#### F9 — Send to Friends (Backend)

**What it does:** Send XLM to any student by phone number or username. No wallet address needed.

**Backend responsibilities:**
- Look up receiver's Stellar public key by phone (MongoDB)
- Build + sign + submit Stellar payment transaction
- WebSocket push to receiver instantly
- Store in MongoDB transaction history

**Smart Contract:** ❌ Direct P2P payments do not need escrow. Horizon handles it natively.

---

#### F10 — Event Ticketing (Backend + Smart Contract)

**What it does:** Buy event tickets (college fests, sports) in XLM. QR ticket on phone. Scan at entry.

**Backend responsibilities:**
- Store event details, ticket inventory in MongoDB
- Generate unique QR ticket after payment
- Ticket scanner (entry staff scans QR)
- Mark ticket as used in MongoDB

**Smart Contract — MerchantEscrow (reused):**
- Ticket purchase uses same escrow contract
- Organizer receives XLM after event ends (not before)
- If event cancelled → automatic refund to all ticket buyers

**Why contract for events:** Organizers could take money and cancel event. Escrow contract holds funds until event ends. Students protected automatically.

---

### PHASE 3 — Growth Engine (Month 5–7)
**Theme: Multi-campus + Gamification**

---

#### F11 — Campus Leaderboard (Backend)

**What it does:** Live leaderboard of top XLM earners on your campus. Drives competition.

**Backend:** MongoDB aggregation, updated every 5 minutes, cached in Redis.

**Smart Contract:** ❌ Leaderboard is read-only display data.

---

#### F12 — Badges & Achievements (Backend + Smart Contract)

**What it does:** Earn NFT-like achievement badges on Stellar for milestones.

**Backend responsibilities:**
- Track milestone conditions (first payment, 100 txns, etc.)
- Trigger badge mint when condition met

**Smart Contract:**
- Mint Soroban token (SEP-0011 style) as badge
- Badge stored on-chain — verifiable, permanent, portable
- Student owns badge even if app shuts down

---

#### F13 — Multi-College Onboarding (Backend)

**What it does:** Admin panel to onboard new colleges. Each college gets its own merchant pool and leaderboard.

**Backend:** Full college management, merchant approval, analytics per campus.

**Smart Contract:** ❌ Administrative data only.

---

### PHASE 4 — India Scale (Month 8–10)
**Theme: Remittance + Off-ramp**

---

#### F14 — Parent to Student Remittance (Backend + Smart Contract)

**What it does:** Parents send money from hometown. Student receives XLM instantly. Withdraws as cash.

**Backend responsibilities:**
- Parent onboarding (simple KYC)
- INR deposit → convert to XLM
- Horizon payment to student wallet
- Cash withdrawal via local agent network

**Smart Contract — RewardVault (extended):**
- Remittance above ₹10,000 locked in time-locked contract
- Released to student after 24hr cooling period (anti-fraud)

---

#### F15 — Creator Tipping (Backend + Smart Contract)

**What it does:** Tip YouTubers, devs, writers, open-source contributors in XLM.

**Backend responsibilities:**
- Creator profiles, wallet linking
- Tip feed, discovery

**Smart Contract:**
- `tip(creator, amount)` — direct on-chain transfer
- Creator sets minimum tip threshold in contract
- Aggregate tips paid out weekly automatically

---

## 4. Success Metrics

| Phase | Wallets | Daily Txns | Colleges | XLM Volume |
|---|---|---|---|---|
| Phase 1 (Month 2) | 500 | 100 | 1 (KGEC) | 1,000 XLM |
| Phase 2 (Month 4) | 2,000 | 500 | 1 | 5,000 XLM |
| Phase 3 (Month 6) | 10,000 | 2,000 | 5 | 25,000 XLM |
| Phase 4 (Month 10) | 50,000 | 10,000 | 50 | 200,000 XLM |
| Phase 5 (Month 12) | 100,000 | 25,000 | 100 | 500,000 XLM |

---

## 5. Non-Functional Requirements

| Requirement | Target |
|---|---|
| Payment confirmation | < 5 seconds (Stellar native) |
| Cashback delivery | < 15 seconds (async contract) |
| API response time | < 300ms |
| App load time | < 2 seconds |
| Uptime | 99.9% |
| Contract audit | Before mainnet deploy |
| Secret key exposure | Never (AES-256 encrypted) |

---

## 6. Revenue Model

| Stream | Who Pays | Rate | Phase |
|---|---|---|---|
| Merchant transaction fee | Merchants | 0.1% per tx | Phase 1 |
| Premium student plan | Students | ₹49/month | Phase 2 |
| College admin SaaS | Colleges | ₹5,000/month | Phase 3 |
| Remittance spread | Senders | 0.2% | Phase 4 |
| B2B white-label | Other edtech | Custom | Phase 5 |
| SDF Grant | Stellar Foundation | $9,000 | Phase 1 |
