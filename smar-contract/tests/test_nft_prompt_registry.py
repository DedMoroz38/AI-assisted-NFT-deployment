"""
Unit tests for NFT Prompt Registry smart contract.

These tests verify the functionality of storing and retrieving prompts.
"""

import pytest
from algosdk.v2client.algod import AlgodClient
from algosdk.atomic_transaction_composer import (
    AtomicTransactionComposer,
    TransactionWithSigner,
)
from algosdk import account, mnemonic
from algokit_utils import (
    ApplicationClient,
    ApplicationSpecification,
    get_algod_client,
    get_localnet_default_account,
)


class TestNFTPromptRegistry:
    """Test suite for NFT Prompt Registry smart contract."""

    @pytest.fixture(scope="function")
    def algod_client(self) -> AlgodClient:
        """Get Algod client for localnet."""
        return get_algod_client()

    @pytest.fixture(scope="function")
    def creator_account(self):
        """Get default creator account from localnet."""
        return get_localnet_default_account(self.algod_client)

    @pytest.fixture(scope="function")
    def app_client(self, algod_client, creator_account):
        """Deploy the smart contract and return an application client."""
        # This would load the compiled TEAL from artifacts
        # For now, this is a placeholder structure
        app_spec = ApplicationSpecification(
            # Load from compiled artifacts/nft_prompt_registry.json
        )

        client = ApplicationClient(
            algod_client=algod_client,
            app_spec=app_spec,
            signer=creator_account.signer,
            sender=creator_account.address,
        )

        # Deploy the application
        client.create()

        return client

    def test_create_application(self, app_client, creator_account):
        """Test application creation sets the creator correctly."""
        # Get creator from contract
        result = app_client.call("get_creator")
        assert result.return_value == creator_account.address

    def test_store_prompt_success(self, app_client):
        """Test successfully storing a prompt for an asset ID."""
        asset_id = 123456789
        prompt = "A beautiful sunset over the ocean with vibrant colors"

        # Store the prompt
        app_client.call("store_prompt", asset_id=asset_id, prompt=prompt)

        # Retrieve and verify
        result = app_client.call("get_prompt", asset_id=asset_id)
        assert result.return_value == prompt

    def test_store_prompt_unauthorized(self, app_client, algod_client):
        """Test that non-creator cannot store prompts."""
        # Create a different account
        private_key, address = account.generate_account()

        # Try to store prompt from non-creator account
        with pytest.raises(Exception) as exc_info:
            app_client.call(
                "store_prompt",
                asset_id=111111,
                prompt="Test prompt",
                sender=address,
            )

        assert "Only creator can store prompts" in str(exc_info.value)

    def test_get_prompt_nonexistent(self, app_client):
        """Test retrieving a prompt that doesn't exist returns empty string."""
        result = app_client.call("get_prompt", asset_id=999999999)
        assert result.return_value == ""

    def test_store_prompt_overwrite(self, app_client):
        """Test that storing a new prompt overwrites the old one."""
        asset_id = 987654321
        prompt1 = "First prompt for this NFT"
        prompt2 = "Updated prompt for this NFT"

        # Store first prompt
        app_client.call("store_prompt", asset_id=asset_id, prompt=prompt1)

        # Verify first prompt
        result = app_client.call("get_prompt", asset_id=asset_id)
        assert result.return_value == prompt1

        # Overwrite with second prompt
        app_client.call("store_prompt", asset_id=asset_id, prompt=prompt2)

        # Verify second prompt
        result = app_client.call("get_prompt", asset_id=asset_id)
        assert result.return_value == prompt2

    def test_store_prompt_max_length(self, app_client):
        """Test storing a prompt at maximum length (128 bytes)."""
        asset_id = 555555555
        # Create a prompt exactly 128 bytes
        prompt = "A" * 128

        # Should succeed
        app_client.call("store_prompt", asset_id=asset_id, prompt=prompt)

        # Verify
        result = app_client.call("get_prompt", asset_id=asset_id)
        assert result.return_value == prompt

    def test_store_prompt_exceeds_max_length(self, app_client):
        """Test that storing a prompt over 128 bytes fails."""
        asset_id = 666666666
        # Create a prompt over 128 bytes
        prompt = "A" * 129

        with pytest.raises(Exception) as exc_info:
            app_client.call("store_prompt", asset_id=asset_id, prompt=prompt)

        assert "exceeds maximum length" in str(exc_info.value).lower()

    def test_multiple_prompts(self, app_client):
        """Test storing and retrieving multiple prompts."""
        prompts = {
            100001: "Cyberpunk city at night with neon lights",
            100002: "Peaceful forest scene with morning mist",
            100003: "Abstract geometric patterns in blue and gold",
            100004: "Portrait of a futuristic robot",
            100005: "Underwater coral reef with tropical fish",
        }

        # Store all prompts
        for asset_id, prompt in prompts.items():
            app_client.call("store_prompt", asset_id=asset_id, prompt=prompt)

        # Verify all prompts
        for asset_id, expected_prompt in prompts.items():
            result = app_client.call("get_prompt", asset_id=asset_id)
            assert result.return_value == expected_prompt

    def test_update_creator(self, app_client, algod_client, creator_account):
        """Test transferring creator privileges to a new address."""
        # Create new account
        new_private_key, new_address = account.generate_account()

        # Update creator
        app_client.call("update_creator", new_creator=new_address)

        # Verify new creator
        result = app_client.call("get_creator")
        assert result.return_value == new_address

        # Old creator should no longer be able to store prompts
        with pytest.raises(Exception) as exc_info:
            app_client.call(
                "store_prompt",
                asset_id=777777,
                prompt="Test",
                sender=creator_account.address,
            )

        assert "Only creator can store prompts" in str(exc_info.value)

    def test_update_creator_unauthorized(self, app_client, algod_client):
        """Test that non-creator cannot transfer ownership."""
        # Create different account
        private_key, address = account.generate_account()
        new_private_key, new_address = account.generate_account()

        with pytest.raises(Exception) as exc_info:
            app_client.call(
                "update_creator",
                new_creator=new_address,
                sender=address,
            )

        assert "Only creator can transfer ownership" in str(exc_info.value)


# Integration test example
class TestIntegration:
    """Integration tests simulating real-world usage."""

    def test_full_workflow(self, algod_client):
        """Test complete workflow: deploy, store, retrieve."""
        # This would test the full deployment and interaction workflow
        # Including account setup, funding, deployment, and operations
        pass


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
