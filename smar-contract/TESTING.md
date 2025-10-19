# NFT Prompt Registry - Testing Guide

## Contract Information

**Network**: Algorand TestNet
**App ID**: 748018500
**App Address**: AXTIFSIXP2C3J37MNILRVMPHSY2BQWGK5TVWJRSNNKLKSI5PXUTQIBSGBQ
**Creator**: ITSEWGE5DEJZLFMHFRTHVNWJPLVQSOVXNM2RPXPLA35YA7EU3BJOGQNP4Y

## How to View the Contract

### Option 1: Allo Explorer (Recommended)
```
https://allo.info/application/748018500/testnet
```

### Option 2: Algonode API
```bash
curl https://testnet-idx.algonode.cloud/v2/applications/748018500
```

### Option 3: Pera Explorer
```
https://testnet.explorer.perawallet.app/application/748018500
```

### Option 4: Use `goal` command
```bash
goal app read --app-id 748018500 \
  --algod https://testnet-api.algonode.cloud:443 \
  --guess-format
```

## Running the Test Suite

### Prerequisites
1. Ensure you have a `.env` file with your mnemonic:
   ```
   DEPLOYER_MNEMONIC="your 25 word mnemonic phrase here"
   ```

2. Install dependencies:
   ```bash
   pip install python-dotenv algosdk algokit-utils
   ```

### Run All Tests
```bash
python scripts/test_contract.py --network testnet
```

### Test Results
The test suite validates:
- ✅ Get Creator Address
- ✅ Store Prompt (for NFT asset ID)
- ✅ Retrieve Prompt (verify correct data returned)
- ✅ Store Multiple Prompts (overwrites previous)
- ✅ Unauthorized Access Prevention (only creator can store)

**All 6 tests passed successfully!**

## Contract Methods

### 1. `create_application()`
- **Description**: Initialize the contract (already done during deployment)
- **Access**: Create-time only
- **Args**: None

### 2. `store_prompt(asset_id: uint64, prompt: string)`
- **Description**: Store an AI prompt for a given NFT asset ID
- **Access**: Only creator
- **Args**:
  - `asset_id`: NFT asset ID (currently not enforced, for future use)
  - `prompt`: The AI prompt text to store
- **Note**: Currently stores only ONE prompt globally (overwrites previous)

### 3. `get_prompt(asset_id: uint64)` [Read-Only]
- **Description**: Retrieve the stored AI prompt
- **Access**: Anyone (read-only)
- **Args**:
  - `asset_id`: NFT asset ID (for future use)
- **Returns**: The stored prompt string

### 4. `get_creator()` [Read-Only]
- **Description**: Get the creator address
- **Access**: Anyone (read-only)
- **Args**: None
- **Returns**: Creator's Algorand address

### 5. `update_creator(new_creator: address)`
- **Description**: Transfer creator privileges to a new address
- **Access**: Only current creator
- **Args**:
  - `new_creator`: New creator's Algorand address

## Example Usage with Python

```python
from algosdk.v2client import algod
from algokit_utils import ApplicationClient, SigningAccount
from algosdk import mnemonic

# Connect to TestNet
algod_client = algod.AlgodClient("", "https://testnet-api.algonode.cloud")

# Load your account
private_key = mnemonic.to_private_key("your mnemonic here")
signer = SigningAccount.from_private_key(private_key)

# Load app spec (from NFTPromptRegistry.arc32.json)
from algokit_utils import ApplicationSpecification
with open("smart_contracts/nft_prompt_registry/NFTPromptRegistry.arc32.json") as f:
    app_spec = ApplicationSpecification.from_json(f.read())

# Create client
app_client = ApplicationClient(
    algod_client=algod_client,
    app_spec=app_spec,
    signer=signer,
    sender=signer.address,
    app_id=748018500
)

# Store a prompt
result = app_client.call(
    "store_prompt",
    asset_id=123456,
    prompt="A beautiful sunset over mountains"
)
print(f"Transaction ID: {result.tx_id}")

# Get the prompt
result = app_client.call("get_prompt", asset_id=123456)
print(f"Prompt: {result.return_value}")

# Get creator
result = app_client.call("get_creator")
print(f"Creator: {result.return_value}")
```

## Important Limitations

### Current Implementation
The contract currently stores **only ONE prompt globally**. Each call to `store_prompt()` overwrites the previous prompt, regardless of the `asset_id` parameter.

### Why?
The current implementation uses global state storage which has limited capacity:
- 2 byte-slice slots (used for `creator` and `prompt`)
- 0 uint slots

### Future Enhancement: Box Storage
To store multiple prompts (one per NFT), the contract needs to be upgraded to use **Box Storage**:

```python
# Future implementation with boxes
@arc4.abimethod
def store_prompt(self, asset_id: arc4.UInt64, prompt: arc4.String) -> None:
    # Store in a box keyed by asset_id
    box_key = Bytes(b"prompt_") + asset_id.bytes
    self.boxes[box_key] = prompt.bytes
```

Benefits of Box Storage:
- Store unlimited prompts (one per NFT)
- Each NFT has its own prompt
- More scalable architecture

## Transaction History

Recent test transactions:
1. **Store Prompt #1**: `WY4BEFKGN5VVU65WBQNSLKD3LAQVANY5AJ626Z2LRU32FPFYHGBQ`
   - Asset ID: 123456
   - Prompt: "A beautiful sunset over mountains with purple skies and golden clouds"

2. **Store Prompt #2**: `OXFJVUP7BZ34GAH5N6PLIQ6WX2OBOAE3Q3E3GBDWZAIZQMIIPLYA`
   - Asset ID: 789012
   - Prompt: "A futuristic city with flying cars and neon lights at night"

View these transactions:
```
https://testnet.algoexplorer.io/tx/<TRANSACTION_ID>
```

## Troubleshooting

### AlgoExplorer Not Working?
- AlgoExplorer sometimes has indexing delays
- Use Allo Explorer instead: https://allo.info
- Or query the API directly (see above)

### Insufficient Balance Error?
- Get TestNet ALGO from: https://bank.testnet.algorand.network/
- You need at least 0.1 ALGO for transactions

### "Only creator can store prompts" Error?
- Only the deployer account can call `store_prompt()`
- Check you're using the correct mnemonic in `.env`

### Contract Not Found?
- Verify the app ID: 748018500
- Check you're connected to TestNet
- Use the API query to confirm existence

## Next Steps

1. **Implement Box Storage**: Upgrade contract to store multiple prompts
2. **Add NFT Validation**: Verify asset_id corresponds to a real NFT
3. **Add Update Method**: Allow updating existing prompts
4. **Add Delete Method**: Remove prompts if needed
5. **Frontend Integration**: Build UI to interact with contract
6. **MainNet Deployment**: Deploy to production once tested

## Resources

- [AlgoKit Documentation](https://developer.algorand.org/docs/get-started/algokit/)
- [PyTeal Documentation](https://pyteal.readthedocs.io/)
- [Algorand TestNet Dispenser](https://bank.testnet.algorand.network/)
- [Algorand Developer Portal](https://developer.algorand.org/)