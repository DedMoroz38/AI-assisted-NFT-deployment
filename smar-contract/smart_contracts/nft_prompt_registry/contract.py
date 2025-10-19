"""
NFT Prompt Registry Smart Contract - Minimal Version
"""

from algopy import (
    ARC4Contract,
    GlobalState,
    Txn,
    arc4,
)


class NFTPromptRegistry(ARC4Contract):

    def __init__(self) -> None:
        """Initialize the contract with creator address."""
        self.creator = GlobalState(Txn.sender)
        self.prompt = GlobalState(arc4.String)

    @arc4.abimethod(create="require")
    def create_application(self) -> None:
        """Create the application and set the creator."""
        self.creator.value = Txn.sender

    @arc4.abimethod
    def store_prompt(self, asset_id: arc4.UInt64, prompt: arc4.String) -> None:
        """Store an AI prompt for a given NFT asset ID. Anyone can call this."""
        # Removed creator check - now anyone can store prompts
        # assert len(prompt.native.bytes) <= 128, "Prompt exceeds maximum length of 128 bytes"

        # Simple storage - store only one prompt for now
        self.prompt.value = prompt

    @arc4.abimethod(readonly=True)
    def get_prompt(self, asset_id: arc4.UInt64) -> arc4.String:
        """Retrieve the AI prompt for a given NFT asset ID."""
        return self.prompt.value

    @arc4.abimethod(readonly=True)
    def get_creator(self) -> arc4.Address:
        """Get the creator address of the contract."""
        return arc4.Address(self.creator.value)

    @arc4.abimethod
    def update_creator(self, new_creator: arc4.Address) -> None:
        """Transfer creator privileges to a new address."""
        assert Txn.sender == self.creator.value, "Only creator can transfer ownership"
        self.creator.value = new_creator.native