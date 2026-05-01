#![no_std]

use soroban_sdk::{
    contract, contractimpl, contracttype, token, Address, Env, Map, Symbol,
};

/// Streak data for a student.
#[contracttype]
#[derive(Clone)]
pub struct StreakData {
    pub current_streak: u32,
    pub longest_streak: u32,
    pub last_checkin_day: u64, // ledger timestamp / 86400
    pub total_checkins: u32,
    pub total_earned: i128,
}

/// Storage keys.
#[contracttype]
pub enum DataKey {
    Admin,
    Token,
    RewardVault, // Address of RewardVault for milestone payouts
    Streaks,     // Map<Address, StreakData>
    Milestone7,  // bonus for 7-day streak (stroops)
    Milestone30, // bonus for 30-day streak
    Milestone100, // bonus for 100-day streak
}

#[contract]
pub struct StreakTracker;

#[contractimpl]
impl StreakTracker {
    /// Initialize the streak tracker.
    pub fn initialize(
        env: Env,
        admin: Address,
        token: Address,
        milestone_7: i128,
        milestone_30: i128,
        milestone_100: i128,
    ) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("Already initialized");
        }
        admin.require_auth();

        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Token, &token);
        env.storage().instance().set(&DataKey::Milestone7, &milestone_7);
        env.storage().instance().set(&DataKey::Milestone30, &milestone_30);
        env.storage().instance().set(&DataKey::Milestone100, &milestone_100);
    }

    /// Record a daily check-in for a student.
    /// Auto-pays milestone bonuses when streak hits 7, 30, or 100 days.
    pub fn check_in(env: Env, student: Address) {
        let admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        admin.require_auth();

        let today = env.ledger().timestamp() / 86400; // days since epoch

        let mut streaks: Map<Address, StreakData> = env
            .storage()
            .persistent()
            .get(&DataKey::Streaks)
            .unwrap_or(Map::new(&env));

        let mut data = streaks.get(student.clone()).unwrap_or(StreakData {
            current_streak: 0,
            longest_streak: 0,
            last_checkin_day: 0,
            total_checkins: 0,
            total_earned: 0,
        });

        // Already checked in today
        if data.last_checkin_day == today {
            return;
        }

        // Check if streak continues (yesterday) or resets
        if data.last_checkin_day == today - 1 {
            data.current_streak += 1;
        } else {
            data.current_streak = 1; // Reset
        }

        data.last_checkin_day = today;
        data.total_checkins += 1;

        if data.current_streak > data.longest_streak {
            data.longest_streak = data.current_streak;
        }

        // Check milestones and pay bonuses
        let mut bonus: i128 = 0;
        match data.current_streak {
            7 => {
                bonus = env.storage().instance().get(&DataKey::Milestone7).unwrap_or(0);
            }
            30 => {
                bonus = env.storage().instance().get(&DataKey::Milestone30).unwrap_or(0);
            }
            100 => {
                bonus = env.storage().instance().get(&DataKey::Milestone100).unwrap_or(0);
            }
            _ => {}
        }

        if bonus > 0 {
            let token_addr: Address = env.storage().instance().get(&DataKey::Token).unwrap();
            let token_client = token::Client::new(&env, &token_addr);

            token_client.transfer(
                &env.current_contract_address(),
                &student,
                &bonus,
            );

            data.total_earned += bonus;

            env.events().publish(
                (Symbol::new(&env, "streak_milestone"),),
                (student.clone(), data.current_streak, bonus),
            );
        }

        streaks.set(student.clone(), data.clone());
        env.storage().persistent().set(&DataKey::Streaks, &streaks);

        env.events().publish(
            (Symbol::new(&env, "check_in"),),
            (student, data.current_streak),
        );
    }

    /// Get streak data for a student.
    pub fn get_streak(env: Env, student: Address) -> StreakData {
        let streaks: Map<Address, StreakData> = env
            .storage()
            .persistent()
            .get(&DataKey::Streaks)
            .unwrap_or(Map::new(&env));

        streaks.get(student).unwrap_or(StreakData {
            current_streak: 0,
            longest_streak: 0,
            last_checkin_day: 0,
            total_checkins: 0,
            total_earned: 0,
        })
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
        let contract_id = env.register(StreakTracker, ());
        let client = StreakTrackerClient::new(&env, &contract_id);

        let admin = Address::generate(&env);
        let token = Address::generate(&env);

        env.mock_all_auths();

        client.initialize(
            &admin,
            &token,
            &50_000_000,   // 5 XLM for 7-day
            &250_000_000,  // 25 XLM for 30-day
            &1_000_000_000, // 100 XLM for 100-day
        );
    }

    #[test]
    fn test_get_streak_default() {
        let env = Env::default();
        let contract_id = env.register(StreakTracker, ());
        let client = StreakTrackerClient::new(&env, &contract_id);

        let admin = Address::generate(&env);
        let token = Address::generate(&env);
        let student = Address::generate(&env);

        env.mock_all_auths();
        client.initialize(&admin, &token, &50_000_000, &250_000_000, &1_000_000_000);

        let streak = client.get_streak(&student);
        assert_eq!(streak.current_streak, 0);
        assert_eq!(streak.longest_streak, 0);
    }
}
