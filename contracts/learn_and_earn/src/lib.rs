#![no_std]

use soroban_sdk::{
    contract, contractimpl, contracttype, token, Address, Env, Map, String, Symbol,
};

#[contracttype]
#[derive(Clone)]
pub struct Module {
    pub reward_xlm: i128,
    pub active: bool,
}

#[contracttype]
pub enum DataKey {
    Admin,
    Token,
    Modules,
    Completions,
}

#[contract]
pub struct LearnAndEarn;

#[contractimpl]
impl LearnAndEarn {
    pub fn initialize(env: Env, admin: Address, token: Address) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("Already initialized");
        }
        admin.require_auth();
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Token, &token);
    }

    pub fn add_module(env: Env, module_id: String, reward_xlm: i128) {
        let admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        admin.require_auth();

        let mut modules: Map<String, Module> = env
            .storage().persistent().get(&DataKey::Modules)
            .unwrap_or(Map::new(&env));

        modules.set(module_id, Module { reward_xlm, active: true });
        env.storage().persistent().set(&DataKey::Modules, &modules);
    }

    pub fn complete_module(env: Env, student: Address, module_id: String, _proof: String) {
        let admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        admin.require_auth();

        // Check module exists
        let modules: Map<String, Module> = env
            .storage().persistent().get(&DataKey::Modules).unwrap();
        let module = modules.get(module_id.clone()).unwrap();

        // Check not already completed
        let mut completions: Map<(Address, String), bool> = env
            .storage().persistent().get(&DataKey::Completions)
            .unwrap_or(Map::new(&env));

        if completions.get((student.clone(), module_id.clone())).unwrap_or(false) {
            panic!("Module already completed");
        }

        // Pay reward
        let token_addr: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let token_client = token::Client::new(&env, &token_addr);
        token_client.transfer(&env.current_contract_address(), &student, &module.reward_xlm);

        completions.set((student.clone(), module_id.clone()), true);
        env.storage().persistent().set(&DataKey::Completions, &completions);

        env.events().publish(
            (Symbol::new(&env, "module_completed"),),
            (student, module_id, module.reward_xlm),
        );
    }

    pub fn is_completed(env: Env, student: Address, module_id: String) -> bool {
        let completions: Map<(Address, String), bool> = env
            .storage().persistent().get(&DataKey::Completions)
            .unwrap_or(Map::new(&env));
        completions.get((student, module_id)).unwrap_or(false)
    }
}
