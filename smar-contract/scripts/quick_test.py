"""
Quick CLI tool to interact with the deployed NFT Prompt Registry.

Usage:
    python scripts/quick_test.py info
    python scripts/quick_test.py get-creator
    python scripts/quick_test.py get-prompt 123456
    python scripts/quick_test.py store-prompt 123456 "Your prompt here"
"""

import os
import sys
import json
from pathlib import Path
from dotenv import load_dotenv
from algosdk.v2client import algod
from algosdk import account, mnemonic
from algokit_utils import ApplicationClient, ApplicationSpecification, SigningAccount

load_dotenv()

def get_client(network="testnet"):
    """Create and return an application client."""
    # Load deployment info
    deployment_file = Path(__file__).parent.parent / "deployments" / f"{network}_deployment.json"
    with open(deployment_file) as f:
        deployment = json.load(f)

    # Load app spec
    spec_file = Path(__file__).parent.parent / "smart_contracts" / "nft_prompt_registry" / "NFTPromptRegistry.arc32.json"
    with open(spec_file) as f:
        app_spec = ApplicationSpecification.from_json(f.read())

    # Create algod client
    algod_client = algod.AlgodClient("", "https://testnet-api.algonode.cloud")

    # Get signer
    mnemonic_phrase = os.getenv("DEPLOYER_MNEMONIC")
    private_key = mnemonic.to_private_key(mnemonic_phrase)
    signer = SigningAccount(
        private_key=private_key,
        address=account.address_from_private_key(private_key)
    )

    # Create app client
    return ApplicationClient(
        algod_client=algod_client,
        app_spec=app_spec,
        signer=signer,
        sender=signer.address,
        app_id=deployment["app_id"]
    ), deployment

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python scripts/quick_test.py <command> [args]")
        print("\nCommands:")
        print("  info                         - Show contract info")
        print("  get-creator                  - Get creator address")
        print("  get-prompt <asset_id>        - Get prompt")
        print("  store-prompt <id> <prompt>   - Store prompt")
        sys.exit(1)

    command = sys.argv[1]

    try:
        client, deployment = get_client()

        if command == "info":
            print(f"\n📋 Contract Information")
            print(f"Network:      testnet")
            print(f"App ID:       {deployment['app_id']}")
            print(f"App Address:  {deployment['app_address']}")
            print(f"Creator:      {deployment['creator_address']}")
            print(f"\n🔍 View: https://allo.info/application/{deployment['app_id']}/testnet\n")

        elif command == "get-creator":
            result = client.call("get_creator")
            print(f"\n✅ Creator: {result.return_value}\n")

        elif command == "get-prompt":
            if len(sys.argv) < 3:
                print("❌ Error: asset_id required")
                sys.exit(1)
            asset_id = int(sys.argv[2])
            result = client.call("get_prompt", asset_id=asset_id)
            print(f"\n✅ Prompt: {result.return_value}\n")

        elif command == "store-prompt":
            if len(sys.argv) < 4:
                print("❌ Error: asset_id and prompt required")
                sys.exit(1)
            asset_id = int(sys.argv[2])
            prompt = " ".join(sys.argv[3:])
            result = client.call("store_prompt", asset_id=asset_id, prompt=prompt)
            print(f"\n✅ Stored! TX: {result.tx_id}\n")

        else:
            print(f"❌ Unknown command: {command}")
            sys.exit(1)

    except Exception as e:
        print(f"\n❌ Error: {e}\n")
        sys.exit(1)