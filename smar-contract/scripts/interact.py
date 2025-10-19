"""
Example script demonstrating how to interact with the NFT Prompt Registry.

This script shows common operations like storing and retrieving prompts.
"""

import os
from dotenv import load_dotenv
from client import create_client_from_deployment

# Load environment variables
load_dotenv()


def example_store_prompts():
    """Example: Store multiple prompts for NFT asset IDs."""
    print("📝 Example: Storing Prompts")
    print("=" * 60)

    # Get your mnemonic from environment
    mnemonic = os.getenv("DEPLOYER_MNEMONIC")
    if not mnemonic:
        print("❌ Error: DEPLOYER_MNEMONIC not found in environment")
        return

    # Create client with signer
    network = os.getenv("NETWORK", "localnet")
    client = create_client_from_deployment(network=network, signer_mnemonic=mnemonic)

    # Example prompts to store
    nft_prompts = [
        {
            "asset_id": 1000001,
            "prompt": "Cyberpunk city at night with neon lights and flying cars",
        },
        {
            "asset_id": 1000002,
            "prompt": "Peaceful zen garden with cherry blossoms and koi pond",
        },
        {
            "asset_id": 1000003,
            "prompt": "Abstract geometric patterns in blue, purple, and gold",
        },
        {
            "asset_id": 1000004,
            "prompt": "Portrait of a futuristic android with human-like features",
        },
        {
            "asset_id": 1000005,
            "prompt": "Underwater coral reef with colorful tropical fish",
        },
    ]

    # Store each prompt
    for nft_data in nft_prompts:
        print(f"\nStoring prompt for Asset ID {nft_data['asset_id']}...")
        result = client.store_prompt(
            asset_id=nft_data["asset_id"], prompt=nft_data["prompt"]
        )

        if result["success"]:
            print(f"✅ Success! Transaction ID: {result['transaction_id']}")
        else:
            print(f"❌ Failed: {result['error']}")

    print("\n✨ Done storing prompts!")


def example_retrieve_prompts():
    """Example: Retrieve prompts for NFT asset IDs."""
    print("\n📖 Example: Retrieving Prompts")
    print("=" * 60)

    # Create read-only client (no signer needed)
    network = os.getenv("NETWORK", "localnet")
    client = create_client_from_deployment(network=network)

    # Asset IDs to query
    asset_ids = [1000001, 1000002, 1000003, 1000004, 1000005]

    # Retrieve each prompt
    for asset_id in asset_ids:
        print(f"\nAsset ID {asset_id}:")
        prompt = client.get_prompt(asset_id=asset_id)

        if prompt:
            print(f"  Prompt: {prompt}")
        else:
            print(f"  No prompt found")

    print("\n✨ Done retrieving prompts!")


def example_get_contract_info():
    """Example: Get information about the deployed contract."""
    print("\nℹ️  Example: Contract Information")
    print("=" * 60)

    network = os.getenv("NETWORK", "localnet")
    client = create_client_from_deployment(network=network)

    # Get contract creator
    creator = client.get_creator()
    print(f"Creator: {creator}")

    # Get app info
    info = client.get_app_info()
    print(f"\nApplication Info:")
    print(f"  App ID: {info['app_id']}")
    print(f"  Creator: {info['creator']}")
    print(f"  Approval Program Size: {info['approval_program']} bytes")
    print(f"  Clear Program Size: {info['clear_program']} bytes")
    print(f"  Global State Schema:")
    print(f"    - Uints: {info['global_state_schema']['num-uint']}")
    print(f"    - Byte Slices: {info['global_state_schema']['num-byte-slice']}")

    if info['global_state']:
        print(f"\n  Current Global State ({len(info['global_state'])} entries):")
        for entry in info['global_state'][:5]:  # Show first 5 entries
            key = entry['key']
            value = entry['value']
            print(f"    - Key: {key}, Value: {value}")


def example_query_single_prompt():
    """Example: Query a single prompt interactively."""
    print("\n🔍 Example: Query Single Prompt")
    print("=" * 60)

    network = os.getenv("NETWORK", "localnet")
    client = create_client_from_deployment(network=network)

    # Get asset ID from user
    try:
        asset_id_input = input("\nEnter NFT Asset ID to query: ")
        asset_id = int(asset_id_input)

        print(f"\nQuerying Asset ID {asset_id}...")
        prompt = client.get_prompt(asset_id=asset_id)

        if prompt:
            print(f"\n✅ Prompt found:")
            print(f"   {prompt}")
        else:
            print(f"\n⚠️  No prompt found for Asset ID {asset_id}")

    except ValueError:
        print("❌ Invalid asset ID. Please enter a number.")
    except KeyboardInterrupt:
        print("\n\nExiting...")


def example_store_single_prompt():
    """Example: Store a single prompt interactively."""
    print("\n✏️  Example: Store Single Prompt")
    print("=" * 60)

    # Get mnemonic from environment
    mnemonic = os.getenv("DEPLOYER_MNEMONIC")
    if not mnemonic:
        print("❌ Error: DEPLOYER_MNEMONIC not found in environment")
        return

    network = os.getenv("NETWORK", "localnet")
    client = create_client_from_deployment(network=network, signer_mnemonic=mnemonic)

    try:
        # Get asset ID
        asset_id_input = input("\nEnter NFT Asset ID: ")
        asset_id = int(asset_id_input)

        # Get prompt
        prompt = input("Enter AI generation prompt (max 128 bytes): ")

        if len(prompt) > 128:
            print(f"❌ Error: Prompt is {len(prompt)} bytes, maximum is 128 bytes")
            return

        # Store the prompt
        print(f"\nStoring prompt for Asset ID {asset_id}...")
        result = client.store_prompt(asset_id=asset_id, prompt=prompt)

        if result["success"]:
            print(f"\n✅ Success!")
            print(f"   Transaction ID: {result['transaction_id']}")
            print(f"   Asset ID: {result['asset_id']}")
            print(f"   Prompt: {result['prompt']}")
        else:
            print(f"\n❌ Failed: {result['error']}")

    except ValueError:
        print("❌ Invalid asset ID. Please enter a number.")
    except KeyboardInterrupt:
        print("\n\nExiting...")


def main():
    """Main function with interactive menu."""
    print("\n" + "=" * 60)
    print("  NFT Prompt Registry - Interactive Examples")
    print("=" * 60)

    while True:
        print("\n📋 Choose an example:")
        print("  1. Store multiple prompts")
        print("  2. Retrieve multiple prompts")
        print("  3. Get contract information")
        print("  4. Query single prompt")
        print("  5. Store single prompt")
        print("  6. Exit")

        try:
            choice = input("\nEnter choice (1-6): ").strip()

            if choice == "1":
                example_store_prompts()
            elif choice == "2":
                example_retrieve_prompts()
            elif choice == "3":
                example_get_contract_info()
            elif choice == "4":
                example_query_single_prompt()
            elif choice == "5":
                example_store_single_prompt()
            elif choice == "6":
                print("\n👋 Goodbye!")
                break
            else:
                print("❌ Invalid choice. Please enter 1-6.")

        except KeyboardInterrupt:
            print("\n\n👋 Goodbye!")
            break
        except Exception as e:
            print(f"\n❌ Error: {e}")


if __name__ == "__main__":
    main()
