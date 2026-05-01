# Stellar Student Pay 🚀

**Making XLM useful for students — payments, rewards, and savings, without the complexity of crypto.**

Stellar Student Pay is a student-centric payment platform built on the Stellar network. It enables seamless QR-based payments at campus merchants, automated reward distributions through Soroban smart contracts, and a gamified experience with streaks and learning modules.

---

## 🌟 Key Features

### 💳 Core Wallet & Payments
- **Automatic Wallet Creation**: Users get a Stellar wallet upon signup (non-custodial, encrypted).
- **Stellar ID (UPI-like)**: Send and receive money using human-readable IDs (e.g., `sayan@kgec.stellar`).
- **QR Pay**: Scan and pay merchants instantly with real-time XLM-to-INR conversion.
- **PIN Authorization**: Every transaction is secured by a user-defined wallet PIN.

### 🎁 Smart Rewards (Soroban Powered)
- **2% Cashback**: Earn instant cashback on every campus payment.
- **Signup Bonus**: Get 5 XLM welcome bonus on first registration.
- **Referral System**: Earn 10 XLM for every friend referred.
- **Streak Rewards**: Build a daily check-in streak to earn milestone payouts.

### 📊 Dynamic Dashboard
- **Real-time Balance**: View your ledger balance in both XLM and INR.
- **Progressive Levels**: Track your journey from Level 1 to Black Belt (Level 5) based on total earnings.
- **Activity Feed**: Detailed transaction history with direct links to Stellar Expert.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 14, TailwindCSS, Framer Motion, Lucide |
| **Backend** | Node.js, Hono, TypeScript, MongoDB, Redis |
| **Blockchain** | Stellar Network, Soroban Smart Contracts (Rust) |
| **Communication** | WebSocket, Bull Queue (Async Jobs) |
| **External APIs** | CoinGecko (Price), Stellar Horizon, Soroban RPC |

---

## 📂 Project Structure

```bash
stellar_students_pay/
├── frontend/             # Next.js web application
├── backend/              # Hono API & Services
│   ├── src/routes        # API endpoints
│   ├── src/services      # Business logic & Stellar interactions
│   ├── src/contracts     # Soroban contract callers
│   └── scratch/          # Development & maintenance scripts
└── contracts/            # Soroban Smart Contracts (Rust)
    ├── reward_vault/     # Cashback & Bonus logic
    ├── merchant_escrow/  # Secure payment handling
    └── streak_tracker/   # Daily engagement rewards
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- Stellar CLI
- Rust & Soroban toolchain (for contract development)

### Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-repo/stellar_students_pay.git
   cd stellar_students_pay
   ```

2. **Backend Setup**:
   ```bash
   cd backend
   npm install
   cp .env.example .env # Populate with your keys and contract IDs
   npm run dev
   ```

3. **Frontend Setup**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

## 📝 Recent Updates

- ✅ **Dynamic Dashboard**: Replaced all hardcoded values with real-time data from the backend.
- ✅ **Reward Progress**: Implemented dynamic level tracking and progress bars for earnings.
- ✅ **Security Cleanup**: Removed all hardcoded contract IDs from scratch scripts; now fully managed via environment variables.
- ✅ **API Stability**: Enhanced `RewardService` and `WalletRoutes` for reliable data delivery.

---

## ⚖️ License

Distributed under the MIT License. See `LICENSE` for more information.

---

**Built with ❤️ for the Stellar Ecosystem.**
