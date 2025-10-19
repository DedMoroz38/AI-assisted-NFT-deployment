# Quick Start Guide

Get up and running with the NFT Prompt Registry in 5 minutes!

## Prerequisites

- Python 3.10+
- AlgoKit installed
- 5 minutes of your time

## Step 1: Install AlgoKit

```bash
# macOS/Linux
brew install algorandfoundation/tap/algokit

# Or via pipx (all platforms)
pipx install algokit
```

## Step 2: Install Dependencies

```bash
cd smar-contract
poetry install
poetry shell
```

Or using pip:

```bash
pip install -r requirements.txt
```

## Step 3: Start LocalNet

```bash
algokit localnet start
```

This starts a local Algorand node for testing.

## Step 4: Compile the Contract

```bash
algokit compile python smart_contracts/nft_prompt_registry/contract.py
```

This creates the compiled TEAL files in `artifacts/`.

## Step 5: Deploy the Contract

```bash
python scripts/deploy.py --network localnet
```

You should see:

```
🚀 Deploying NFT Prompt Registry to LOCALNET
============================================================
📍 Deployer address: [YOUR_ADDRESS]
💰 Account balance: 1000.00 ALGO

📝 Creating application...
✅ Application created successfully!
   App ID: 1
   App Address: [APP_ADDRESS]
   Transaction ID: [TX_ID]

💾 Deployment info saved to: deployments/localnet_deployment.json

🎉 Deployment complete!
```

## Step 6: Interact with the Contract

```bash
python scripts/interact.py
```

Choose option 5 to store a prompt:

```
Enter NFT Asset ID: 123456
Enter AI generation prompt: A beautiful sunset over the ocean
```

Then choose option 4 to retrieve it:

```
Enter NFT Asset ID to query: 123456

✅ Prompt found:
   A beautiful sunset over the ocean
```

## You're Done! 🎉

You now have a working NFT Prompt Registry on your local Algorand node!

## Next Steps

### Deploy to TestNet

1. Get TestNet ALGO from the [faucet](https://bank.testnet.algorand.network/)
2. Update `.env` with your mnemonic:
   ```
   DEPLOYER_MNEMONIC=your 25 word mnemonic here
   NETWORK=testnet
   ```
3. Deploy:
   ```bash
   python scripts/deploy.py --network testnet
   ```

### Integrate with Your NFT Minting

```python
from scripts.client import create_client_from_deployment

# After minting your NFT
nft_asset_id = 123456  # Your NFT's asset ID

# Store the prompt
client = create_client_from_deployment(
    network="testnet",
    signer_mnemonic="your mnemonic"
)

client.store_prompt(
    asset_id=nft_asset_id,
    prompt="Your AI generation prompt here"
)
```

### Read Prompts (Public)

```python
from scripts.client import create_client_from_deployment

# No mnemonic needed for reading!
client = create_client_from_deployment(network="testnet")

prompt = client.get_prompt(asset_id=123456)
print(f"This NFT was created with: {prompt}")
```

## Common Issues

**"algokit command not found"**
- Install AlgoKit: `brew install algorandfoundation/tap/algokit`

**"LocalNet not running"**
- Start it: `algokit localnet start`

**"Application spec not found"**
- Compile first: `algokit compile python smart_contracts/nft_prompt_registry/contract.py`

**"Only creator can store prompts"**
- Use the account that deployed the contract

## Need Help?

- Check the [README.md](README.md) for full documentation
- Visit [AlgoKit Docs](https://developer.algorand.org/docs/algokit/)
- Open an issue on GitHub

Happy building! 🚀
