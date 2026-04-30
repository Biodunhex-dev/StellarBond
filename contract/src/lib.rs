#![no_std]
use soroban_sdk::{
    contract, contractimpl, contracttype, symbol_short,
    token, Address, Env, Symbol, Vec,
};

// ── Storage keys ──────────────────────────────────────────────────────────────
const BOND_COUNT: Symbol = symbol_short!("BCOUNT");

#[contracttype]
#[derive(Clone)]
pub struct Bond {
    pub issuer: Address,
    pub face_value: i128,   // in stroops
    pub coupon_rate: u32,   // basis points (e.g. 500 = 5%)
    pub maturity_date: u64, // Unix timestamp
    pub supply: i128,
    pub remaining: i128,
    pub token: Address,     // XLM or USDC token contract
    pub redeemed: bool,
}

#[contracttype]
pub enum DataKey {
    Bond(u64),
    Holdings(u64, Address), // bond_id → holder → amount
}

// ── Contract ──────────────────────────────────────────────────────────────────
#[contract]
pub struct BondContract;

#[contractimpl]
impl BondContract {
    /// Issue a new bond. Returns the new bond_id.
    pub fn issue_bond(
        env: Env,
        issuer: Address,
        face_value: i128,
        coupon_rate: u32,
        maturity_date: u64,
        supply: i128,
        token: Address,
    ) -> u64 {
        issuer.require_auth();

        let id: u64 = env.storage().instance().get(&BOND_COUNT).unwrap_or(0);
        let bond = Bond {
            issuer,
            face_value,
            coupon_rate,
            maturity_date,
            supply,
            remaining: supply,
            token,
            redeemed: false,
        };
        env.storage().persistent().set(&DataKey::Bond(id), &bond);
        env.storage().instance().set(&BOND_COUNT, &(id + 1));
        id
    }

    /// Purchase `amount` units of a bond.
    pub fn purchase_bond(env: Env, bond_id: u64, buyer: Address, amount: i128) {
        buyer.require_auth();

        let mut bond: Bond = env
            .storage()
            .persistent()
            .get(&DataKey::Bond(bond_id))
            .expect("bond not found");

        assert!(amount > 0 && amount <= bond.remaining, "invalid amount");
        assert!(!bond.redeemed, "bond already redeemed");

        let cost = bond.face_value * amount;
        token::Client::new(&env, &bond.token).transfer(&buyer, &bond.issuer, &cost);

        bond.remaining -= amount;
        let held: i128 = env
            .storage()
            .persistent()
            .get(&DataKey::Holdings(bond_id, buyer.clone()))
            .unwrap_or(0);
        env.storage()
            .persistent()
            .set(&DataKey::Holdings(bond_id, buyer), &(held + amount));
        env.storage().persistent().set(&DataKey::Bond(bond_id), &bond);
    }

    /// Pay coupon to all holders. Caller must be the issuer.
    /// Iterates over a provided list of holders (passed in to avoid unbounded iteration).
    pub fn pay_coupon(env: Env, bond_id: u64, holders: Vec<Address>) {
        let bond: Bond = env
            .storage()
            .persistent()
            .get(&DataKey::Bond(bond_id))
            .expect("bond not found");

        bond.issuer.require_auth();
        assert!(!bond.redeemed, "bond already redeemed");

        let token_client = token::Client::new(&env, &bond.token);
        for holder in holders.iter() {
            let held: i128 = env
                .storage()
                .persistent()
                .get(&DataKey::Holdings(bond_id, holder.clone()))
                .unwrap_or(0);
            if held > 0 {
                // coupon = face_value * coupon_rate(bps) / 10_000 * held
                let coupon = bond.face_value * (bond.coupon_rate as i128) / 10_000 * held;
                token_client.transfer(&bond.issuer, &holder, &coupon);
            }
        }
    }

    /// Redeem bond at maturity — returns face value to holder.
    pub fn redeem_bond(env: Env, bond_id: u64, holder: Address) {
        holder.require_auth();

        let mut bond: Bond = env
            .storage()
            .persistent()
            .get(&DataKey::Bond(bond_id))
            .expect("bond not found");

        assert!(!bond.redeemed, "already redeemed");
        assert!(
            env.ledger().timestamp() >= bond.maturity_date,
            "not yet matured"
        );

        let held: i128 = env
            .storage()
            .persistent()
            .get(&DataKey::Holdings(bond_id, holder.clone()))
            .unwrap_or(0);
        assert!(held > 0, "no holdings");

        let payout = bond.face_value * held;
        token::Client::new(&env, &bond.token).transfer(&bond.issuer, &holder, &payout);

        env.storage()
            .persistent()
            .set(&DataKey::Holdings(bond_id, holder), &0_i128);

        // Mark redeemed when all supply is redeemed
        if bond.supply - bond.remaining == held {
            bond.redeemed = true;
            env.storage().persistent().set(&DataKey::Bond(bond_id), &bond);
        }
    }

    /// Transfer bond units between holders.
    pub fn transfer_bond(env: Env, bond_id: u64, from: Address, to: Address, amount: i128) {
        from.require_auth();
        assert!(amount > 0, "amount must be positive");

        let from_held: i128 = env
            .storage()
            .persistent()
            .get(&DataKey::Holdings(bond_id, from.clone()))
            .unwrap_or(0);
        assert!(from_held >= amount, "insufficient holdings");

        let to_held: i128 = env
            .storage()
            .persistent()
            .get(&DataKey::Holdings(bond_id, to.clone()))
            .unwrap_or(0);

        env.storage()
            .persistent()
            .set(&DataKey::Holdings(bond_id, from), &(from_held - amount));
        env.storage()
            .persistent()
            .set(&DataKey::Holdings(bond_id, to), &(to_held + amount));
    }

    // ── View helpers ──────────────────────────────────────────────────────────
    pub fn get_bond(env: Env, bond_id: u64) -> Bond {
        env.storage()
            .persistent()
            .get(&DataKey::Bond(bond_id))
            .expect("bond not found")
    }

    pub fn get_holdings(env: Env, bond_id: u64, holder: Address) -> i128 {
        env.storage()
            .persistent()
            .get(&DataKey::Holdings(bond_id, holder))
            .unwrap_or(0)
    }

    pub fn bond_count(env: Env) -> u64 {
        env.storage().instance().get(&BOND_COUNT).unwrap_or(0)
    }
}

mod test;