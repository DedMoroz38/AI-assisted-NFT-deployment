"""
Test script for NFT Prompt Registry smart contract.

This script demonstrates how to interact with the deployed contract:
- Store prompts
- Get prompts
- Get creator
- Update creator
"""

import os
import json
from pathlib import Path
from typing import Optional
from dotenv import load_dotenv
from algosdk.v2client import algod
from algosdk import account, mnemonic, encoding
from algokit_utils import (
    ApplicationClient,
    ApplicationSpecification,
    SigningAccount,
)

# Load environment variables
load_dotenv()

# ANSI color codes for pretty output
class Colors:
    HEADER = '\033[95m'
    OKBLUE = '\033[94m'
    OKCYAN = '\033[96m'
    OKGREEN = '\033[92m'
    WARNING = '\033[93m'
    FAIL = '\033[91m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'
    UNDERLINE = '\033[4m'


def print_header(text: str):
    """Print a styled header."""
    print(f"\n{Colors.HEADER}{Colors.BOLD}{'=' * 60}{Colors.ENDC}")
    print(f"{Colors.HEADER}{Colors.BOLD}{text}{Colors.ENDC}")
    print(f"{Colors.HEADER}{Colors.BOLD}{'=' * 60}{Colors.ENDC}\n")


def print_success(text: str):
    """Print success message."""
    print(f"{Colors.OKGREEN}✅ {text}{Colors.ENDC}")


def print_info(text: str):
    """Print info message."""
    print(f"{Colors.OKCYAN}ℹ️  {text}{Colors.ENDC}")


def print_warning(text: str):
    """Print warning message."""
    print(f"{Colors.WARNING}⚠️  {text}{Colors.ENDC}")


def print_error(text: str):
    """Print error message."""
    print(f"{Colors.FAIL}❌ {text}{Colors.ENDC}")


def get_algod_client(network: str = "testnet") -> algod.AlgodClient:
    """
    Get Algod client for the specified network.
    """
    if network == "localnet":
        algod_address = f"{os.getenv('ALGOD_SERVER', 'http://localhost')}:{os.getenv('ALGOD_PORT', '4001')}"
        algod_token = os.getenv("ALGOD_TOKEN", "a" * 64)
    elif network == "testnet":
        # Use public Algonode API
        algod_address = "https://testnet-api.algonode.cloud"
        algod_token = ""
    elif network == "mainnet":
        algod_address = "https://mainnet-api.algonode.cloud"
        algod_token = ""
    else:
        raise ValueError(f"Unknown network: {network}")

    return algod.AlgodClient(algod_token, algod_address)


def get_account(network: str = "testnet") -> SigningAccount:
    """
    Get account from environment variables.
    """
    mnemonic_phrase = os.getenv("DEPLOYER_MNEMONIC")

    if not mnemonic_phrase:
        raise ValueError("DEPLOYER_MNEMONIC environment variable is required")

    private_key = mnemonic.to_private_key(mnemonic_phrase)
    address = account.address_from_private_key(private_key)
    return SigningAccount(private_key=private_key, address=address)


def load_deployment_info(network: str = "testnet") -> dict:
    """
    Load deployment information from file.
    """
    deployment_file = Path(__file__).parent.parent / "deployments" / f"{network}_deployment.json"

    if not deployment_file.exists():
        raise FileNotFoundError(
            f"Deployment file not found: {deployment_file}\n"
            f"Please deploy the contract first using: python scripts/deploy.py --network {network}"
        )

    with open(deployment_file, "r") as f:
        return json.load(f)


def load_app_spec() -> ApplicationSpecification:
    """
    Load the ARC-32 application specification.
    """
    app_spec_path = Path(__file__).parent.parent / "smart_contracts" / "nft_prompt_registry" / "NFTPromptRegistry.arc32.json"

    if not app_spec_path.exists():
        raise FileNotFoundError(f"ARC-32 specification not found at: {app_spec_path}")

    with open(app_spec_path, "r") as f:
        arc32_json = f.read()

    return ApplicationSpecification.from_json(arc32_json)


def test_get_creator(app_client: ApplicationClient):
    """
    Test getting the creator address.
    """
    print_header("Test 1: Get Creator Address")

    try:
        result = app_client.call("get_creator")
        creator_address = result.return_value

        print_success(f"Creator address: {creator_address}")
        return creator_address

    except Exception as e:
        print_error(f"Failed to get creator: {e}")
        return None


def test_store_prompt(app_client: ApplicationClient, asset_id: int, prompt: str):
    """
    Test storing a prompt for an NFT.
    """
    print_header(f"Test 2: Store Prompt for Asset ID {asset_id}")

    try:
        print_info(f"Storing prompt: '{prompt}'")
        result = app_client.call(
            "store_prompt",
            asset_id=asset_id,
            prompt=prompt,
        )

        print_success(f"Prompt stored successfully!")
        print_info(f"Transaction ID: {result.tx_id}")
        print_info(f"Confirmed in round: {result.confirmed_round}")

        return True

    except Exception as e:
        print_error(f"Failed to store prompt: {e}")
        return False


def test_get_prompt(app_client: ApplicationClient, asset_id: int):
    """
    Test retrieving a prompt for an NFT.
    """
    print_header(f"Test 3: Get Prompt for Asset ID {asset_id}")

    try:
        result = app_client.call("get_prompt", asset_id=asset_id)
        prompt = result.return_value

        print_success(f"Retrieved prompt: '{prompt}'")
        return prompt

    except Exception as e:
        print_error(f"Failed to get prompt: {e}")
        return None


def test_update_creator(app_client: ApplicationClient, new_creator_address: str):
    """
    Test updating the creator address.
    """
    print_header("Test 4: Update Creator Address")

    try:
        print_info(f"Transferring ownership to: {new_creator_address}")
        result = app_client.call(
            "update_creator",
            new_creator=new_creator_address,
        )

        print_success(f"Creator updated successfully!")
        print_info(f"Transaction ID: {result.tx_id}")

        return True

    except Exception as e:
        print_error(f"Failed to update creator: {e}")
        return False


def test_unauthorized_store(app_client: ApplicationClient, unauthorized_account: SigningAccount, asset_id: int, prompt: str):
    """
    Test that unauthorized users cannot store prompts (should fail).
    """
    print_header("Test 5: Unauthorized Store (Should Fail)")

    try:
        # Create a new client with unauthorized signer
        unauthorized_client = ApplicationClient(
            algod_client=app_client.algod_client,
            app_spec=app_client.app_spec,
            signer=unauthorized_account,
            sender=unauthorized_account.address,
            app_id=app_client.app_id,
        )

        print_info(f"Attempting to store with unauthorized account: {unauthorized_account.address}")
        result = unauthorized_client.call(
            "store_prompt",
            asset_id=asset_id,
            prompt=prompt,
        )

        print_error("Unauthorized store succeeded (this should not happen!)")
        return False

    except Exception as e:
        print_success(f"Unauthorized store correctly rejected: {str(e)[:100]}...")
        return True


def main():
    """
    Main test function.
    """
    print(f"{Colors.BOLD}{Colors.OKCYAN}")
    print("""
    ╔═══════════════════════════════════════════════════════════╗
    ║                                                           ║
    ║         NFT Prompt Registry - Test Suite                 ║
    ║                                                           ║
    ╚═══════════════════════════════════════════════════════════╝
    """)
    print(Colors.ENDC)

    # Parse arguments
    import argparse
    parser = argparse.ArgumentParser(description="Test NFT Prompt Registry smart contract")
    parser.add_argument(
        "--network",
        choices=["localnet", "testnet", "mainnet"],
        default="testnet",
        help="Network to test on",
    )
    args = parser.parse_args()

    try:
        # Load deployment info
        print_info(f"Loading deployment info for {args.network}...")
        deployment_info = load_deployment_info(args.network)
        app_id = deployment_info["app_id"]
        app_address = deployment_info["app_address"]

        print_success(f"Found deployed contract:")
        print(f"   📍 App ID: {app_id}")
        print(f"   📍 App Address: {app_address}")

        if args.network == "testnet":
            print(f"   🔍 View on Allo: https://allo.info/application/{app_id}/testnet")

        # Get clients and accounts
        print_info("Connecting to Algorand network...")
        algod_client = get_algod_client(args.network)
        signer = get_account(args.network)

        print_success(f"Connected with account: {signer.address}")

        # Check balance
        account_info = algod_client.account_info(signer.address)
        balance = account_info["amount"] / 1_000_000
        print_info(f"Account balance: {balance:.2f} ALGO")

        # Load app spec
        print_info("Loading application specification...")
        app_spec = load_app_spec()
        print_success("Application spec loaded")

        # Create application client
        print_info("Creating application client...")
        app_client = ApplicationClient(
            algod_client=algod_client,
            app_spec=app_spec,
            signer=signer,
            sender=signer.address,
            app_id=app_id,
        )
        print_success("Application client ready")

        # Run tests
        test_results = []

        # Test 1: Get Creator
        creator = test_get_creator(app_client)
        test_results.append(("Get Creator", creator is not None))

        # Test 2: Store Prompt
        test_asset_id = 123456
        test_prompt = "A beautiful sunset over mountains with purple skies and golden clouds"
        store_success = test_store_prompt(app_client, test_asset_id, test_prompt)
        test_results.append(("Store Prompt", store_success))

        # Test 3: Get Prompt
        if store_success:
            retrieved_prompt = test_get_prompt(app_client, test_asset_id)
            test_results.append(("Get Prompt", retrieved_prompt == test_prompt))

        # Test 4: Store Another Prompt (overwrites the first one)
        test_asset_id_2 = 789012
        test_prompt_2 = "A futuristic city with flying cars and neon lights at night"
        store_success_2 = test_store_prompt(app_client, test_asset_id_2, test_prompt_2)
        test_results.append(("Store Second Prompt", store_success_2))

        # Test 5: Get Second Prompt
        if store_success_2:
            retrieved_prompt_2 = test_get_prompt(app_client, test_asset_id_2)
            test_results.append(("Get Second Prompt", retrieved_prompt_2 == test_prompt_2))

        # Test 6: Unauthorized Access (create temporary account)
        print_info("Generating temporary unauthorized account...")
        unauthorized_private_key, unauthorized_address = account.generate_account()
        unauthorized_account = SigningAccount(
            private_key=unauthorized_private_key,
            address=unauthorized_address
        )
        print_info(f"Unauthorized account: {unauthorized_address}")

        unauthorized_rejected = test_unauthorized_store(
            app_client,
            unauthorized_account,
            999999,
            "Unauthorized prompt"
        )
        test_results.append(("Unauthorized Access Rejected", unauthorized_rejected))

        # Print summary
        print_header("Test Summary")

        passed = sum(1 for _, result in test_results if result)
        total = len(test_results)

        for test_name, result in test_results:
            if result:
                print_success(f"{test_name}: PASSED")
            else:
                print_error(f"{test_name}: FAILED")

        print(f"\n{Colors.BOLD}Total: {passed}/{total} tests passed{Colors.ENDC}")

        if passed == total:
            print_success("\n🎉 All tests passed!")
        else:
            print_warning(f"\n⚠️  {total - passed} test(s) failed")

        # Note about current limitation
        print_header("Important Note")
        print_info(
            "Current contract stores only ONE prompt globally.\n"
            "   Each new store_prompt() call overwrites the previous one.\n"
            "   To store multiple prompts per NFT, box storage is needed."
        )

    except Exception as e:
        print_error(f"Test suite failed: {e}")
        import traceback
        traceback.print_exc()
        exit(1)


if __name__ == "__main__":
    main()