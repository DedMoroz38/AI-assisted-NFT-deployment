# Contract Update: Public Write Access

## What Changed?

The contract has been updated to allow **anyone** to store prompts, not just the creator.

### Previous Contract (App ID: 748018500)
```python
@arc4.abimethod
def store_prompt(self, asset_id: arc4.UInt64, prompt: arc4.String) -> None:
    """Store an AI prompt for a given NFT asset ID."""
    assert Txn.sender == self.creator.value, "Only creator can store prompts"  # ❌ Restricted
    self.prompt.value = prompt
```

### New Contract (App ID: 748019417)
```python
@arc4.abimethod
def store_prompt(self, asset_id: arc4.UInt64, prompt: arc4.String) -> None:
    """Store an AI prompt for a given NFT asset ID. Anyone can call this."""
    # Removed creator check - now anyone can store prompts ✅ Public
    self.prompt.value = prompt
```

## New Contract Details

**Network**: Algorand TestNet
**App ID**: 748019417
**App Address**: KCXWJXCT5O3IZYINUSUDDUJ5BHIZ6KMXH56NSX27MOLB3UOTZ7TUTX2DMA
**Creator**: ITSEWGE5DEJZLFMHFRTHVNWJPLVQSOVXNM2RPXPLA35YA7EU3BJOGQNP4Y
**Transaction**: B46OWHOZ6MQ3CM2YY6K35GET53OCLJKXNLWNL2QMUHPFTB4WPFUQ

**View on:**
- Allo Explorer: https://allo.info/application/748019417/testnet
- Pera Explorer: https://testnet.explorer.perawallet.app/application/748019417

## Access Control Summary

| Method | Access | Previous | New |
|--------|--------|----------|-----|
| `store_prompt()` | Write | Creator only ❌ | Anyone ✅ |
| `get_prompt()` | Read | Public ✅ | Public ✅ |
| `get_creator()` | Read | Public ✅ | Public ✅ |
| `update_creator()` | Write | Creator only ❌ | Creator only ❌ |

## Testing

### Quick Test (with creator account)
```bash
# Store a prompt
python scripts/quick_test.py store-prompt 123456 "Any prompt text"

# Get the prompt
python scripts/quick_test.py get-prompt 123456

# Show contract info
python scripts/quick_test.py info
```

### Test with Non-Creator Account

To test that anyone can store prompts:

1. Generate a new account:
   ```bash
   python scripts/test_public_access.py
   ```

2. Fund the generated account with TestNet ALGO:
   - Visit: https://bank.testnet.algorand.network/
   - Enter the account address shown
   - Request TestNet ALGO

3. Re-run the test:
   ```bash
   python scripts/test_public_access.py
   ```

The test will:
- Generate a random account (not the creator)
- Attempt to store a prompt from that account
- Verify it succeeds (proving anyone can store)

## Important Notes

### Current Limitation
The contract still stores **only ONE prompt globally**. Each `store_prompt()` call overwrites the previous prompt, regardless of who calls it or what `asset_id` is provided.

### Future Enhancement
To store multiple prompts (one per NFT), implement **Box Storage**:

```python
@arc4.abimethod
def store_prompt(self, asset_id: arc4.UInt64, prompt: arc4.String) -> None:
    """Store an AI prompt for a given NFT asset ID. Anyone can call this."""
    # Use boxes to store per-NFT prompts
    box_key = Bytes(b"prompt_") + asset_id.bytes
    self.boxes[box_key] = prompt.bytes
```

### Security Consideration

**Warning**: With public write access, anyone can overwrite prompts. Consider:

1. **Access Control Options**:
   - Restrict write to NFT owners (verify asset ownership)
   - Require payment/fee to store
   - Implement approval mechanism
   - Use boxes with ownership tracking

2. **Suggested Improvements**:
   ```python
   @arc4.abimethod
   def store_prompt(self, asset_id: arc4.UInt64, prompt: arc4.String) -> None:
       """Store prompt - only NFT owner can store for their NFT."""
       # Verify caller owns the NFT asset
       assert self.verify_nft_ownership(Txn.sender, asset_id), "Must own NFT"

       # Store in box keyed by asset_id
       box_key = Bytes(b"prompt_") + asset_id.bytes
       self.boxes[box_key] = prompt.bytes
   ```

## Migration from Old Contract

If you have data in the old contract (App ID: 748018500), you can:

1. Read prompts from old contract
2. Store them in new contract
3. Update your application to use new App ID: 748019417

## Quick Reference

```bash
# Old contract (creator-only)
OLD_APP_ID=748018500

# New contract (public access)
NEW_APP_ID=748019417

# Update your .env or config to use new App ID
```

## Questions?

See `TESTING.md` for comprehensive testing documentation.