#![no_std]

use soroban_sdk::{
    contract, contractimpl, contracttype, token, Address, Env, Map, Symbol,
};

/// Storage keys for the RewardVault contract.
#[contracttype]
pub enum DataKey {
    Admin,
    Token,
    CashbackRate,     // basis points (e.g., 200 = 2%)
    SignupBonus,      // in stroops (1 XLM = 10_000_000 stroops)
    ReferralBonus,    // in stroops
    TotalDistributed, // total XLM distributed (stroops)
    ReferralPaid,     // Map<(Address, Address), bool> — anti-double
    SignupPaid,       // Map<Address, bool> — anti-double
}

#[contract]
pub struct RewardVault;

#[contractimpl]
impl RewardVault {
    /// Initialize the contract with admin, token, and reward parameters.
    /// cashback_rate: basis points (200 = 2%)
    /// signup_bonus: amount in stroops (5_0000000 = 5 XLM)
    /// referral_bonus: amount in stroops (10_0000000 = 10 XLM)
    pub fn initialize(
        env: Env,
        admin: Address,
        token: Address,
        cashback_rate: u32,
        signup_bonus: i128,
        referral_bonus: i128,
    ) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("Already initialized");
        }

        admin.require_auth();

        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Token, &token);
        env.storage().instance().set(&DataKey::CashbackRate, &cashback_rate);
        env.storage().instance().set(&DataKey::SignupBonus, &signup_bonus);
        env.storage().instance().set(&DataKey::ReferralBonus, &referral_bonus);
        env.storage().instance().set(&DataKey::TotalDistributed, &0i128);
    }

    /// Pay 2% cashback to a student after a payment.
    /// Called by the backend (admin) after a successful payment.
    pub fn pay_cashback(env: Env, student: Address, payment_amount: i128) {
        let admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        admin.require_auth();

        let cashback_rate: u32 = env.storage().instance().get(&DataKey::CashbackRate).unwrap();
        let cashback_amount = payment_amount * (cashback_rate as i128) / 10_000;

        if cashback_amount <= 0 {
            return;
        }

        let token_addr: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let token_client = token::Client::new(&env, &token_addr);

        // Transfer cashback from vault (contract) to student
        token_client.transfer(
            &env.current_contract_address(),
            &student,
            &cashback_amount,
        );

        // Update total distributed
        let total: i128 = env.storage().instance().get(&DataKey::TotalDistributed).unwrap_or(0);
        env.storage().instance().set(&DataKey::TotalDistributed, &(total + cashback_amount));

        // Emit event
        env.events().publish(
            (Symbol::new(&env, "cashback"),),
            (student, cashback_amount),
        );
    }

    /// Pay signup bonus to a new student (one-time only).
    pub fn pay_signup_bonus(env: Env, student: Address) {
        let admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        admin.require_auth();

        // Check if already paid
        let key = DataKey::SignupPaid;
        let paid_map: Map<Address, bool> = env.storage().persistent().get(&key).unwrap_or(Map::new(&env));
        if paid_map.get(student.clone()).unwrap_or(false) {
            panic!("Signup bonus already paid to this student");
        }

        let bonus: i128 = env.storage().instance().get(&DataKey::SignupBonus).unwrap();
        let token_addr: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let token_client = token::Client::new(&env, &token_addr);

        token_client.transfer(
            &env.current_contract_address(),
            &student,
            &bonus,
        );

        // Mark as paid
        let mut paid_map = paid_map;
        paid_map.set(student.clone(), true);
        env.storage().persistent().set(&key, &paid_map);

        // Update total distributed
        let total: i128 = env.storage().instance().get(&DataKey::TotalDistributed).unwrap_or(0);
        env.storage().instance().set(&DataKey::TotalDistributed, &(total + bonus));

        env.events().publish(
            (Symbol::new(&env, "signup_bonus"),),
            (student, bonus),
        );
    }

    /// Pay referral bonus to the referrer (one-time per referral pair).
    pub fn pay_referral_bonus(env: Env, referrer: Address, new_user: Address) {
        let admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        admin.require_auth();

        // Check if already paid for this pair
        let key = DataKey::ReferralPaid;
        let paid_map: Map<(Address, Address), bool> = env.storage().persistent().get(&key).unwrap_or(Map::new(&env));
        if paid_map.get((referrer.clone(), new_user.clone())).unwrap_or(false) {
            panic!("Referral bonus already paid for this pair");
        }

        let bonus: i128 = env.storage().instance().get(&DataKey::ReferralBonus).unwrap();
        let token_addr: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let token_client = token::Client::new(&env, &token_addr);

        token_client.transfer(
            &env.current_contract_address(),
            &referrer,
            &bonus,
        );

        // Mark as paid
        let mut paid_map = paid_map;
        paid_map.set((referrer.clone(), new_user.clone()), true);
        env.storage().persistent().set(&key, &paid_map);

        // Update total distributed
        let total: i128 = env.storage().instance().get(&DataKey::TotalDistributed).unwrap_or(0);
        env.storage().instance().set(&DataKey::TotalDistributed, &(total + bonus));

        env.events().publish(
            (Symbol::new(&env, "referral_bonus"),),
            (referrer, new_user, bonus),
        );
    }

    /// Get the vault's token balance.
    pub fn vault_balance(env: Env) -> i128 {
        let token_addr: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let token_client = token::Client::new(&env, &token_addr);
        token_client.balance(&env.current_contract_address())
    }

    /// Get total XLM distributed by the vault.
    pub fn total_distributed(env: Env) -> i128 {
        env.storage().instance().get(&DataKey::TotalDistributed).unwrap_or(0)
    }

    /// Get the current cashback rate (basis points).
    pub fn cashback_rate(env: Env) -> u32 {
        env.storage().instance().get(&DataKey::CashbackRate).unwrap_or(200)
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::testutils::Address as _;
    use soroban_sdk::Env;

    #[test]
    fn test_initialize() {
        let env = Env::default();
        let contract_id = env.register(RewardVault, ());
        let client = RewardVaultClient::new(&env, &contract_id);

        let admin = Address::generate(&env);
        let token = Address::generate(&env);

        env.mock_all_auths();

        client.initialize(
            &admin,
            &token,
            &200u32,       // 2%
            &50_000_000,   // 5 XLM
            &100_000_000,  // 10 XLM
        );

        assert_eq!(client.cashback_rate(), 200);
        assert_eq!(client.total_distributed(), 0);
    }
}
