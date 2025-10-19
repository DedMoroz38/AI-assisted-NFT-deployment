"""
Test that anyone (not just the creator) can now store prompts.
"""

import json
from pathlib import Path
from algosdk.v2client import algod
from algosdk import account, mnemonic as mnemonic_lib
from algokit_utils import ApplicationClient, ApplicationSpecification, SigningAccount

print("\n" + "="*60)
print("Testing PUBLIC WRITE ACCESS (Anyone Can Store Prompts)")
print("="*60)

# Load deployment info
deployment_file = Path(__file__).parent.parent / "deployments" / "testnet_deployment.json"
with open(deployment_file) as f:
    deployment = json.load(f)

print(f"\n✅ New Contract Deployed!")
print(f"   App ID: {deployment['app_id']}")
print(f"   App Address: {deployment['app_address']}")
print(f"   View: https://allo.info/application/{deployment['app_id']}/testnet")

# Load app spec
spec_file = Path(__file__).parent.parent / "smart_contracts" / "nft_prompt_registry" / "NFTPromptRegistry.arc32.json"
with open(spec_file) as f:
    app_spec = ApplicationSpecification.from_json(f.read())

# Create algod client
algod_client = algod.AlgodClient("", "https://testnet-api.algonode.cloud")

# Generate a TEMPORARY account (not the creator)
print("\n" + "-"*60)
print("Generating Random Test Account (NOT the creator)")
print("-"*60)

temp_private_key, temp_address = account.generate_account()
temp_signer = SigningAccount(private_key=temp_private_key, address=temp_address)

print(f"✅ Generated account: {temp_address}")
print(f"   Mnemonic: {mnemonic_lib.from_private_key(temp_private_key)}")
print(f"\n⚠️  This account has 0 ALGO and cannot send transactions yet.")
print(f"   To fund it, send ALGO from: https://bank.testnet.algorand.network/")
print(f"   Or use: https://testnet.algoexplorer.io/dispenser")

# Check if account has balance
try:
    account_info = algod_client.account_info(temp_address)
    balance = account_info["amount"] / 1_000_000
    print(f"\n💰 Current balance: {balance:.6f} ALGO")

    if balance < 0.1:
        print("\n❌ Insufficient balance to test. Please fund this account with at least 0.1 ALGO")
        print(f"   Account address: {temp_address}")
        print(f"\n📝 To test after funding:")
        print(f"   1. Copy the mnemonic above")
        print(f"   2. Fund the account with TestNet ALGO")
        print(f"   3. Create a .env file with: TEST_USER_MNEMONIC=\"<mnemonic>\"")
        print(f"   4. Re-run this script")
        exit(0)

    # Create app client with non-creator account
    print("\n" + "-"*60)
    print("Attempting to Store Prompt as Non-Creator")
    print("-"*60)

    app_client = ApplicationClient(
        algod_client=algod_client,
        app_spec=app_spec,
        signer=temp_signer,
        sender=temp_address,
        app_id=deployment["app_id"]
    )

    # Try to store a prompt
    test_prompt = "Testing public access - anyone can store now!"
    print(f"\n📝 Storing prompt: '{test_prompt}'")
    print(f"   From account: {temp_address}")
    print(f"   (This is NOT the creator account)")

    result = app_client.call(
        "store_prompt",
        asset_id=111111,
        prompt=test_prompt
    )

    print(f"\n✅ SUCCESS! Non-creator stored a prompt!")
    print(f"   Transaction ID: {result.tx_id}")
    print(f"   Confirmed in round: {result.confirmed_round}")
    print(f"\n🎉 Anyone can now store prompts on this contract!")

    # Verify by reading it back
    print("\n" + "-"*60)
    print("Verifying Stored Prompt")
    print("-"*60)

    result = app_client.call("get_prompt", asset_id=111111)
    retrieved_prompt = result.return_value

    print(f"✅ Retrieved prompt: '{retrieved_prompt}'")
    print(f"   Matches what we stored: {retrieved_prompt == test_prompt}")

except Exception as e:
    print(f"\n❌ Error: {e}")
    if "overspend" in str(e) or "balance" in str(e).lower():
        print("\n💡 The test account needs to be funded with TestNet ALGO")
        print(f"   Account: {temp_address}")
        print(f"   Fund at: https://bank.testnet.algorand.network/")
    else:
        print(f"\n💡 Full error: {e}")

print("\n" + "="*60)
print("Test Complete")
print("="*60 + "\n")