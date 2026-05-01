# ROADMAP.md
## Stellar Student Pay — Development Roadmap
**Version:** 2.0.0 (Backend + Smart Contract Edition)

> Every phase lists backend tasks AND smart contract tasks separately.
> Both must be completed before moving to the next phase.

---

## Phase 1 — MVP (Month 1–2)
**Goal:** First 500 students paying at KGEC canteen

### Backend Tasks
- [ ] Monorepo setup (apps/web, apps/api, contracts/)
- [ ] GitHub Actions CI/CD pipeline
- [ ] MongoDB Atlas + Upstash Redis setup
- [ ] Hono API scaffold with TypeScript
- [ ] JWT auth (register, login, refresh)
- [ ] Stellar keypair generation on signup
- [ ] AES-256 secret key encryption + storage
- [ ] Horizon API integration (balance, transactions)
- [ ] CoinGecko price feed (XLM/INR, cached in Redis 30s)
- [ ] QR payment route (POST /pay/qr)
- [ ] Transaction signing + Horizon submission
- [ ] MongoDB transaction storage
- [ ] Socket.io WebSocket (payment confirmed events)
- [ ] Bull queue setup (contract call queue)
- [ ] Contract worker (processes queue jobs)
- [ ] Merchant registration + KYC flow
- [ ] Merchant QR code generation (Cloudinary)
- [ ] Resend email (welcome, payment receipt)
- [ ] Render.com deploy

### Smart Contract Tasks (Rust / Soroban)
- [ ] Soroban dev environment setup (Rust + stellar-cli)
- [ ] **RewardVault contract** — Phase 1 functions:
  - [ ] `initialize()` — set admin, cashback rate, bonus amounts
  - [ ] `pay_cashback()` — 2% XLM on every payment
  - [ ] `pay_signup_bonus()` — 5 XLM on first signup
  - [ ] `pay_referral_bonus()` — 10 XLM when referred user pays
  - [ ] `vault_balance()` — view vault XLM balance
  - [ ] `total_distributed()` — view total paid out
- [ ] **MerchantEscrow contract** — Phase 1 functions:
  - [ ] `initialize()` — set admin
  - [ ] `deposit()` — lock student XLM in escrow
  - [ ] `release()` — send XLM to merchant on confirm
  - [ ] `refund()` — return XLM to student on dispute
- [ ] Write unit tests for both contracts (`cargo test`)
- [ ] Deploy both contracts to Stellar **testnet**
- [ ] Initialize contracts with testnet admin keys
- [ ] Backend contract caller wrappers:
  - [ ] `contracts/reward-vault.ts`
  - [ ] `contracts/merchant-escrow.ts`
- [ ] End-to-end test: pay → escrow → release → cashback
- [ ] Load RewardVault with platform XLM (reserve)

### Frontend Tasks (Next.js Web)
- [ ] Next.js 14 + Tailwind + shadcn/ui setup
- [ ] Auth pages (register, login)
- [ ] Dashboard (balance, recent transactions)
- [ ] QR scanner (web — use camera API)
- [ ] Payment confirm screen
- [ ] Payment success screen
- [ ] Merchant dashboard (basic)
- [ ] Vercel deploy

### Phase 1 Done When:
```
✅ Student registers → wallet created → 5 XLM signup bonus arrives
✅ Student scans canteen QR → pays ₹50 → merchant gets XLM
✅ Student receives 2% cashback automatically
✅ Student refers friend → gets 10 XLM when friend pays
✅ All transactions verifiable on Stellar Explorer
```

---

## Phase 2 — Utility Layer (Month 3–4)
**Goal:** Daily engagement, 2,000 users, Android app

### Backend Tasks
- [ ] Daily streak tracking in MongoDB
- [ ] Streak contract caller (`contracts/streak-tracker.ts`)
- [ ] Learn & Earn content API (lessons, quiz questions)
- [ ] Quiz answer verification logic
- [ ] Learn & Earn contract caller (`contracts/learn-earn.ts`)
- [ ] Send to friends by phone number
- [ ] Event creation API (college fests)
- [ ] Event ticket generation (unique QR per ticket)
- [ ] Ticket scanner endpoint (mark as used)
- [ ] Split bill calculation + multi-send
- [ ] Admin panel (college management, KYC approve)
- [ ] Expo push notifications integration

### Smart Contract Tasks
- [ ] **StreakTracker contract:**
  - [ ] `initialize()` — set milestones (7/30/100 days)
  - [ ] `check_in(student)` — update streak + auto-pay milestone bonus
  - [ ] `get_streak(student)` — return StreakData struct
  - [ ] `claim_bonus()` — manual claim if auto-pay fails
  - [ ] Milestone amounts configurable by admin
  - [ ] Unit tests
  - [ ] Deploy to testnet → integrate with backend
- [ ] **LearnAndEarn contract:**
  - [ ] `initialize()` — set admin, XLM token
  - [ ] `add_module(module_id, reward_xlm)` — admin adds modules
  - [ ] `complete_module(student, module_id, proof)` — verify + pay
  - [ ] `is_completed(student, module_id)` — anti-double-claim
  - [ ] Unit tests
  - [ ] Deploy to testnet → integrate with backend
- [ ] **MerchantEscrow contract** — extend for events:
  - [ ] `time_locked_deposit()` — ticket money locked until event
  - [ ] `bulk_refund()` — refund all buyers if event cancelled

### Frontend Tasks (React Native / Expo)
- [ ] Expo project setup
- [ ] Auth screens (register, login)
- [ ] Home dashboard with balance
- [ ] Native QR scanner
- [ ] Payment flow screens
- [ ] Rewards screen (streak, learn & earn)
- [ ] Send money screen
- [ ] Event listing + ticket purchase
- [ ] Expo EAS build → Android APK

### Phase 2 Done When:
```
✅ Student checks in daily → streak tracked on-chain
✅ 7-day streak → 5 XLM auto-paid by contract
✅ Student completes "What is Stellar?" lesson → earns 0.5 XLM
✅ Cannot claim same lesson twice (contract blocks it)
✅ Event ticket purchased → escrowed → refundable if cancelled
✅ Android app live on Play Store (beta)
```

---

## Phase 3 — Growth Engine (Month 5–7)
**Goal:** 5 colleges, 10,000 users, SDF grant received

### Backend Tasks
- [ ] Multi-college data architecture (college scoping in MongoDB)
- [ ] College admin portal (separate dashboard)
- [ ] Campus leaderboard (MongoDB aggregation + Redis cache)
- [ ] Badge achievement detection engine
- [ ] Gamification XP system
- [ ] College-vs-college stats API
- [ ] Campus ambassador management
- [ ] Weekly email digest (automated, Resend)
- [ ] Analytics API for SDF reporting
- [ ] UPI deposit integration (buy XLM with INR)

### Smart Contract Tasks
- [ ] **Badges contract (new):**
  - [ ] `mint_badge(student, badge_type)` — on-chain achievement badge
  - [ ] `get_badges(student)` — list all earned badges
  - [ ] Badge types: Early Adopter, KGEC Pioneer, Diamond Hands, Top Referrer
  - [ ] Badges are transferable Soroban tokens (permanent on-chain)
  - [ ] Unit tests + testnet deploy
- [ ] **RewardVault contract** — upgrade:
  - [ ] `update_cashback_rate()` — admin can adjust rate
  - [ ] `emergency_pause()` — circuit breaker for security
  - [ ] `add_admin()` — multisig support
  - [ ] Re-deploy with upgrade path
- [ ] All 6 contracts deployed to Stellar **mainnet**
- [ ] Mainnet contract IDs added to production .env
- [ ] Professional audit of all contracts (SDF ecosystem audit)

### Frontend Tasks
- [ ] iOS app (Expo EAS build)
- [ ] Leaderboard screens (campus + cross-campus)
- [ ] Badge gallery screen
- [ ] College admin web portal
- [ ] UPI top-up flow
- [ ] Referral share card (social image generation)

### Phase 3 Done When:
```
✅ All 4 contracts live on Stellar mainnet
✅ Contracts professionally audited
✅ 5 colleges live
✅ 10,000 wallets created
✅ SDF grant application submitted with live metrics
✅ iOS app on App Store
✅ On-chain badges earned by students
```

---

## Phase 4 — India Scale (Month 8–10)
**Goal:** 100 colleges, remittance, ₹10L monthly volume

### Backend Tasks
- [ ] Parent onboarding + KYC (Aadhaar/PAN)
- [ ] INR → XLM conversion for parents (off-ramp partner)
- [ ] Remittance payment flow
- [ ] Local cash withdrawal (agent network API)
- [ ] Gift card integration (Amazon, Swiggy, Zomato)
- [ ] Mobile recharge with XLM
- [ ] Merchant analytics v2 (heatmaps, peak hours)
- [ ] DPIIT startup recognition application

### Smart Contract Tasks
- [ ] **RewardVault** — remittance extension:
  - [ ] `time_locked_transfer()` — 24hr cooling for large remittances
  - [ ] `scheduled_payout()` — weekly allowance feature
- [ ] **Creator tipping contract (new):**
  - [ ] `tip(creator, amount)` — direct on-chain tip
  - [ ] `set_minimum_tip()` — creator sets floor
  - [ ] `withdraw_tips()` — creator pulls accumulated tips
  - [ ] Unit tests + mainnet deploy

### Phase 4 Done When:
```
✅ Parent sends ₹500 from Kolkata → student at KGEC receives in 5 sec
✅ Remittance locked in contract for 24hrs (anti-fraud)
✅ Creator tipping live
✅ 100 colleges
✅ ₹10L+ monthly volume
```

---

## Phase 5 — Global (Month 11–12)
**Goal:** International, Series A, white-label

### Backend Tasks
- [ ] Multi-currency support (USD, USDC, EURC)
- [ ] International student onboarding
- [ ] White-label platform packaging
- [ ] Enterprise API (B2B)
- [ ] Series A data room preparation

### Smart Contract Tasks
- [ ] USDC + EURC stablecoin support in RewardVault
- [ ] Multi-asset cashback (earn in USDC instead of XLM)
- [ ] Cross-border corridor contracts (India ↔ USA)
- [ ] Protocol 26 ZK privacy for sensitive transfers

---

## Contract Deployment Timeline

| Contract | Testnet | Mainnet |
|---|---|---|
| RewardVault | Month 1 | Month 5 |
| MerchantEscrow | Month 1 | Month 5 |
| StreakTracker | Month 3 | Month 5 |
| LearnAndEarn | Month 3 | Month 5 |
| Badges | Month 5 | Month 6 |
| CreatorTipping | Month 9 | Month 10 |

---

## Milestone Summary

| Milestone | Month | Key Proof |
|---|---|---|
| MVP live at KGEC | 2 | First canteen QR payment on-chain |
| Android app | 4 | Play Store link |
| All contracts mainnet | 5 | Stellar Explorer contract IDs |
| SDF Grant applied | 5 | Application + live metrics |
| 10,000 wallets | 6 | Dashboard screenshot |
| SDF Grant received | 7 | Grant confirmation |
| 100 colleges | 10 | College list |
| Series A | 12 | Term sheet |
