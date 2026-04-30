#![cfg(test)]
use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{Client as TokenClient, StellarAssetClient},
    vec, Address, Env,
};

fn setup() -> (Env, Address, Address, Address, Address) {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register_contract(None, BondContract);
    let issuer = Address::generate(&env);
    let buyer = Address::generate(&env);

    // Deploy a test token (Stellar Asset Contract)
    let token_admin = Address::generate(&env);
    let token_id = env.register_stellar_asset_contract(token_admin.clone());
    let token_admin_client = StellarAssetClient::new(&env, &token_id);

    // Mint tokens to issuer (for coupon/redemption payouts) and buyer (for purchase)
    token_admin_client.mint(&issuer, &1_000_000_000);
    token_admin_client.mint(&buyer, &1_000_000_000);

    (env, contract_id, issuer, buyer, token_id)
}

#[test]
fn test_issue_bond() {
    let (env, contract_id, issuer, _buyer, token_id) = setup();
    let client = BondContractClient::new(&env, &contract_id);

    let bond_id = client.issue_bond(&issuer, &1_000_000, &500, &9_999_999_999, &100, &token_id);
    assert_eq!(bond_id, 0);
    assert_eq!(client.bond_count(), 1);

    let bond = client.get_bond(&bond_id);
    assert_eq!(bond.face_value, 1_000_000);
    assert_eq!(bond.remaining, 100);
}

#[test]
fn test_purchase_bond() {
    let (env, contract_id, issuer, buyer, token_id) = setup();
    let client = BondContractClient::new(&env, &contract_id);
    let token = TokenClient::new(&env, &token_id);

    let bond_id = client.issue_bond(&issuer, &1_000_000, &500, &9_999_999_999, &100, &token_id);
    let buyer_balance_before = token.balance(&buyer);

    client.purchase_bond(&bond_id, &buyer, &10);

    assert_eq!(token.balance(&buyer), buyer_balance_before - 10_000_000);
    assert_eq!(client.get_holdings(&bond_id, &buyer), 10);
    assert_eq!(client.get_bond(&bond_id).remaining, 90);
}

#[test]
fn test_pay_coupon() {
    let (env, contract_id, issuer, buyer, token_id) = setup();
    let client = BondContractClient::new(&env, &contract_id);
    let token = TokenClient::new(&env, &token_id);

    let bond_id = client.issue_bond(&issuer, &1_000_000, &500, &9_999_999_999, &100, &token_id);
    client.purchase_bond(&bond_id, &buyer, &10);

    let buyer_balance_before = token.balance(&buyer);
    client.pay_coupon(&bond_id, &vec![&env, buyer.clone()]);

    // coupon = 1_000_000 * 500 / 10_000 * 10 = 500_000
    assert_eq!(token.balance(&buyer), buyer_balance_before + 500_000);
}

#[test]
fn test_transfer_bond() {
    let (env, contract_id, issuer, buyer, token_id) = setup();
    let client = BondContractClient::new(&env, &contract_id);
    let recipient = Address::generate(&env);

    let bond_id = client.issue_bond(&issuer, &1_000_000, &500, &9_999_999_999, &100, &token_id);
    client.purchase_bond(&bond_id, &buyer, &10);
    client.transfer_bond(&bond_id, &buyer, &recipient, &4);

    assert_eq!(client.get_holdings(&bond_id, &buyer), 6);
    assert_eq!(client.get_holdings(&bond_id, &recipient), 4);
}

#[test]
fn test_redeem_bond() {
    let (env, contract_id, issuer, buyer, token_id) = setup();
    let client = BondContractClient::new(&env, &contract_id);
    let token = TokenClient::new(&env, &token_id);

    let maturity: u64 = 1_000;
    let bond_id = client.issue_bond(&issuer, &1_000_000, &500, &maturity, &100, &token_id);
    client.purchase_bond(&bond_id, &buyer, &10);

    // Advance ledger past maturity
    env.ledger().with_mut(|l| l.timestamp = maturity + 1);

    let buyer_balance_before = token.balance(&buyer);
    client.redeem_bond(&bond_id, &buyer);

    // payout = face_value * held = 1_000_000 * 10
    assert_eq!(token.balance(&buyer), buyer_balance_before + 10_000_000);
    assert_eq!(client.get_holdings(&bond_id, &buyer), 0);
}

#[test]
#[should_panic(expected = "not yet matured")]
fn test_redeem_before_maturity_fails() {
    let (env, contract_id, issuer, buyer, token_id) = setup();
    let client = BondContractClient::new(&env, &contract_id);

    let bond_id =
        client.issue_bond(&issuer, &1_000_000, &500, &9_999_999_999, &100, &token_id);
    client.purchase_bond(&bond_id, &buyer, &10);
    client.redeem_bond(&bond_id, &buyer); // should panic
}
