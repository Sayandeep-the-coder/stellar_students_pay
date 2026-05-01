#![no_std]

use soroban_sdk::{
    contract, contractimpl, contracttype, token, Address, Env, Map, String, Symbol,
};

/// Escrow payment record.
#[contracttype]
#[derive(Clone)]
pub struct EscrowRecord {
    pub student: Address,
    pub merchant: Address,
    pub amount: i128,
    pub status: u32, // 0 = deposited, 1 = released, 2 = refunded
}

/// Storage keys.
#[contracttype]
pub enum DataKey {
    Admin,
    Token,
    Escrows, // Map<String, EscrowRecord> — payment_id → record
}

#[contract]
pub struct MerchantEscrow;

#[contractimpl]
impl MerchantEscrow {
    /// Initialize the escrow contract.
    pub fn initialize(env: Env, admin: Address, token: Address) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("Already initialized");
        }
        admin.require_auth();
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Token, &token);
    }

    /// Deposit XLM from student into escrow.
    /// Called by the backend after a QR payment is initiated.
    pub fn deposit(
        env: Env,
        student: Address,
        merchant: Address,
        amount: i128,
        payment_id: String,
    ) {
        let admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        admin.require_auth();

        if amount <= 0 {
            panic!("Amount must be positive");
        }

        // Transfer XLM from student to contract (escrow)
        let token_addr: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let token_client = token::Client::new(&env, &token_addr);
        token_client.transfer(&student, &env.current_contract_address(), &amount);

        // Store escrow record
        let mut escrows: Map<String, EscrowRecord> = env
            .storage()
            .persistent()
            .get(&DataKey::Escrows)
            .unwrap_or(Map::new(&env));

        escrows.set(
            payment_id.clone(),
            EscrowRecord {
                student: student.clone(),
                merchant: merchant.clone(),
                amount,
                status: 0,
            },
        );
        env.storage().persistent().set(&DataKey::Escrows, &escrows);

        env.events().publish(
            (Symbol::new(&env, "escrow_deposit"),),
            (payment_id, student, merchant, amount),
        );
    }

    /// Release escrowed funds to the merchant.
    /// Called by the backend after merchant confirms receipt.
    pub fn release(env: Env, payment_id: String) {
        let admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        admin.require_auth();

        let mut escrows: Map<String, EscrowRecord> = env
            .storage()
            .persistent()
            .get(&DataKey::Escrows)
            .unwrap();

        let mut record = escrows.get(payment_id.clone()).unwrap();
        if record.status != 0 {
            panic!("Escrow not in deposited state");
        }

        // Transfer from contract to merchant
        let token_addr: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let token_client = token::Client::new(&env, &token_addr);
        token_client.transfer(
            &env.current_contract_address(),
            &record.merchant,
            &record.amount,
        );

        record.status = 1; // released
        escrows.set(payment_id.clone(), record.clone());
        env.storage().persistent().set(&DataKey::Escrows, &escrows);

        env.events().publish(
            (Symbol::new(&env, "escrow_release"),),
            (payment_id, record.merchant, record.amount),
        );
    }

    /// Refund escrowed funds to the student (dispute resolution).
    pub fn refund(env: Env, payment_id: String) {
        let admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        admin.require_auth();

        let mut escrows: Map<String, EscrowRecord> = env
            .storage()
            .persistent()
            .get(&DataKey::Escrows)
            .unwrap();

        let mut record = escrows.get(payment_id.clone()).unwrap();
        if record.status != 0 {
            panic!("Escrow not in deposited state");
        }

        // Refund to student
        let token_addr: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let token_client = token::Client::new(&env, &token_addr);
        token_client.transfer(
            &env.current_contract_address(),
            &record.student,
            &record.amount,
        );

        record.status = 2; // refunded
        escrows.set(payment_id.clone(), record.clone());
        env.storage().persistent().set(&DataKey::Escrows, &escrows);

        env.events().publish(
            (Symbol::new(&env, "escrow_refund"),),
            (payment_id, record.student, record.amount),
        );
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
        let contract_id = env.register(MerchantEscrow, ());
        let client = MerchantEscrowClient::new(&env, &contract_id);

        let admin = Address::generate(&env);
        let token = Address::generate(&env);

        env.mock_all_auths();
        client.initialize(&admin, &token);
    }
}
