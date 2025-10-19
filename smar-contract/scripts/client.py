"""
Python client wrapper for NFT Prompt Registry smart contract.

This module provides an easy-to-use interface for interacting with the deployed contract.
"""

import json
from pathlib import Path
from typing import Optional
from algosdk.v2client import algod
from algosdk import account, mnemonic
from algokit_utils import ApplicationClient, ApplicationSpecification, Account


class NFTPromptRegistryClient:
    """
    Client for interacting with the NFT Prompt Registry smart contract.

    This class provides convenient methods to store and retrieve prompts
    associated with NFT asset IDs.
    """

    def __init__(
        self,
        algod_client: algod.AlgodClient,
        app_id: int,
        signer_account: Optional[Account] = None,
    ):
        """
        Initialize the client.

        Args:
            algod_client: Algod client instance
            app_id: Application ID of the deployed contract
            signer_account: Account for signing transactions (optional, only needed for write operations)
        """
        self.algod_client = algod_client
        self.app_id = app_id
        self.signer_account = signer_account

        # Load application specification
        self.app_spec = self._load_app_spec()

        # Create application client
        self.app_client = ApplicationClient(
            algod_client=self.algod_client,
            app_spec=self.app_spec,
            app_id=self.app_id,
            signer=self.signer_account,
            sender=self.signer_account.address if self.signer_account else None,
        )

    def _load_app_spec(self) -> ApplicationSpecification:
        """Load the application specification from artifacts."""
        artifacts_dir = Path(__file__).parent.parent / "artifacts"
        app_spec_path = artifacts_dir / "nft_prompt_registry" / "application.json"

        if not app_spec_path.exists():
            raise FileNotFoundError(
                f"Application spec not found at {app_spec_path}. "
                "Please compile the contract first."
            )

        with open(app_spec_path, "r") as f:
            app_spec_dict = json.load(f)

        return ApplicationSpecification.from_json(app_spec_dict)

    def store_prompt(self, asset_id: int, prompt: str) -> dict:
        """
        Store a prompt for an NFT asset ID.

        Args:
            asset_id: The Algorand asset ID of the NFT
            prompt: The AI generation prompt used to create the NFT

        Returns:
            Dictionary with transaction information

        Raises:
            ValueError: If no signer account is configured
            Exception: If transaction fails
        """
        if not self.signer_account:
            raise ValueError("Signer account is required to store prompts")

        if len(prompt) > 128:
            raise ValueError(f"Prompt exceeds maximum length of 128 bytes (got {len(prompt)})")

        try:
            result = self.app_client.call("store_prompt", asset_id=asset_id, prompt=prompt)

            return {
                "success": True,
                "transaction_id": result.tx_id,
                "asset_id": asset_id,
                "prompt": prompt,
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e),
            }

    def get_prompt(self, asset_id: int) -> Optional[str]:
        """
        Retrieve the prompt for an NFT asset ID.

        Args:
            asset_id: The Algorand asset ID of the NFT

        Returns:
            The prompt string, or None if not found

        Raises:
            Exception: If query fails
        """
        try:
            result = self.app_client.call("get_prompt", asset_id=asset_id)
            prompt = result.return_value

            # Return None for empty strings
            return prompt if prompt else None
        except Exception as e:
            print(f"Error retrieving prompt: {e}")
            return None

    def get_creator(self) -> str:
        """
        Get the creator address of the contract.

        Returns:
            The creator's Algorand address
        """
        try:
            result = self.app_client.call("get_creator")
            return result.return_value
        except Exception as e:
            print(f"Error getting creator: {e}")
            return None

    def update_creator(self, new_creator_address: str) -> dict:
        """
        Transfer creator privileges to a new address.

        Args:
            new_creator_address: The new creator's Algorand address

        Returns:
            Dictionary with transaction information

        Raises:
            ValueError: If no signer account is configured
            Exception: If transaction fails
        """
        if not self.signer_account:
            raise ValueError("Signer account is required to update creator")

        try:
            result = self.app_client.call("update_creator", new_creator=new_creator_address)

            return {
                "success": True,
                "transaction_id": result.tx_id,
                "new_creator": new_creator_address,
            }
        except Exception as e:
            return {
                "success": False,
                "error": str(e),
            }

    def get_app_info(self) -> dict:
        """
        Get information about the deployed application.

        Returns:
            Dictionary with application information
        """
        try:
            app_info = self.algod_client.application_info(self.app_id)
            return {
                "app_id": self.app_id,
                "creator": app_info["params"]["creator"],
                "approval_program": len(app_info["params"]["approval-program"]),
                "clear_program": len(app_info["params"]["clear-program"]),
                "global_state": app_info["params"].get("global-state", []),
                "global_state_schema": app_info["params"]["global-state-schema"],
            }
        except Exception as e:
            print(f"Error getting app info: {e}")
            return {}


def create_client_from_deployment(
    network: str = "localnet",
    signer_mnemonic: Optional[str] = None,
) -> NFTPromptRegistryClient:
    """
    Create a client from a saved deployment file.

    Args:
        network: The network the contract is deployed on
        signer_mnemonic: Mnemonic phrase for signing transactions (optional)

    Returns:
        NFTPromptRegistryClient instance

    Raises:
        FileNotFoundError: If deployment file not found
    """
    # Load deployment info
    deployment_file = Path(__file__).parent.parent / "deployments" / f"{network}_deployment.json"

    if not deployment_file.exists():
        raise FileNotFoundError(
            f"Deployment file not found: {deployment_file}. "
            f"Please deploy the contract to {network} first."
        )

    with open(deployment_file, "r") as f:
        deployment_info = json.load(f)

    app_id = deployment_info["app_id"]

    # Create algod client
    if network == "localnet":
        algod_address = "http://localhost:4001"
        algod_token = "a" * 64
    elif network == "testnet":
        algod_address = "https://testnet-api.algonode.cloud"
        algod_token = ""
    elif network == "mainnet":
        algod_address = "https://mainnet-api.algonode.cloud"
        algod_token = ""
    else:
        raise ValueError(f"Unknown network: {network}")

    algod_client = algod.AlgodClient(algod_token, algod_address)

    # Create signer account if mnemonic provided
    signer_account = None
    if signer_mnemonic:
        private_key = mnemonic.to_private_key(signer_mnemonic)
        address = account.address_from_private_key(private_key)
        signer_account = Account(private_key=private_key, address=address)

    return NFTPromptRegistryClient(
        algod_client=algod_client,
        app_id=app_id,
        signer_account=signer_account,
    )


if __name__ == "__main__":
    # Example usage
    print("NFT Prompt Registry Client")
    print("=" * 50)
    print("\nExample usage:")
    print("""
    from scripts.client import create_client_from_deployment

    # Create client (read-only)
    client = create_client_from_deployment(network="testnet")

    # Retrieve a prompt
    prompt = client.get_prompt(asset_id=123456789)
    print(f"Prompt: {prompt}")

    # Create client with signer (for write operations)
    client = create_client_from_deployment(
        network="testnet",
        signer_mnemonic="your 25 word mnemonic here"
    )

    # Store a prompt
    result = client.store_prompt(
        asset_id=123456789,
        prompt="A beautiful sunset over the ocean"
    )
    print(f"Stored prompt: {result}")
    """)
