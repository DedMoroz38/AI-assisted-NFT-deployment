# NFT Prompt Registry - Algorand Smart Contract

A Python-based Algorand smart contract for storing and retrieving AI generation prompts associated with NFT asset IDs. Built with AlgoKit and Puya.

## Overview

This smart contract provides a decentralized registry that maps Algorand NFT asset IDs to the AI prompts used to generate them. It enables transparency and verifiability of AI-generated NFT artwork.

### Features

- **Store Prompts**: Save AI generation prompts for NFT asset IDs (creator-only)
- **Retrieve Prompts**: Query prompts by asset ID (public, read-only)
- **Global State Storage**: Uses Algorand global state (supports ~16-32 NFT mappings)
- **Access Control**: Only contract creator can store prompts
- **Creator Transfer**: Transfer creator privileges to a new address

### Use Cases

- Verify the prompt used to generate an AI NFT
- Create transparency in AI-generated art collections
- Build proof-of-creation systems for AI artwork
- Enable prompt-based NFT discovery and search

## Architecture

```
┌─────────────────────────────────────────────────┐
│         NFT Prompt Registry Contract            │
├─────────────────────────────────────────────────┤
│                                                 │
│  Global State (64 key-value pairs max)         │
│  ┌───────────────────────────────────────┐     │
│  │ asset_id_1 → "prompt text 1..."      │     │
│  │ asset_id_2 → "prompt text 2..."      │     │
│  │ asset_id_N → "prompt text N..."      │     │
│  └───────────────────────────────────────┘     │
│                                                 │
│  Methods:                                       │
│  • store_prompt(asset_id, prompt)              │
│  • get_prompt(asset_id) → prompt               │
│  • get_creator() → address                      │
│  • update_creator(new_creator)                  │
│                                                 │
└─────────────────────────────────────────────────┘
```

## Requirements

- Python 3.10 or higher
- AlgoKit CLI
- Poetry (for dependency management)
- Algorand node access (LocalNet, TestNet, or MainNet)

## Installation

### 1. Install AlgoKit

```bash
# macOS/Linux
brew install algorandfoundation/tap/algokit

# Windows (via pipx)
pipx install algokit
```

### 2. Clone and Setup Project

```bash
cd smar-contract

# Install dependencies
poetry install

# Activate virtual environment
poetry shell
```

### 3. Configure Environment

```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your configuration
# For LocalNet, defaults should work
# For TestNet/MainNet, add your mnemonic and node endpoints
```

### 4. Start LocalNet (Optional)

```bash
# Start local Algorand node
algokit localnet start
```

## Usage

### Compile the Contract

```bash
# Compile the smart contract
algokit compile python smart_contracts/nft_prompt_registry/contract.py
```

This generates TEAL files and application specification in the `artifacts/` directory.

### Deploy the Contract

#### Deploy to LocalNet

```bash
python scripts/deploy.py --network localnet
```

#### Deploy to TestNet

```bash
# Make sure your .env has DEPLOYER_MNEMONIC set
python scripts/deploy.py --network testnet
```

#### Deploy to MainNet

```bash
# ⚠️  WARNING: This deploys to production!
python scripts/deploy.py --network mainnet
```

Deployment info is saved to `deployments/{network}_deployment.json`.

### Interact with the Contract

#### Interactive Examples

```bash
python scripts/interact.py
```

This provides an interactive menu with examples:
1. Store multiple prompts
2. Retrieve multiple prompts
3. Get contract information
4. Query single prompt
5. Store single prompt

#### Programmatic Usage

```python
from scripts.client import create_client_from_deployment

# Create read-only client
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
    prompt="A beautiful sunset over the ocean with vibrant colors"
)
print(f"Transaction ID: {result['transaction_id']}")
```

## API Reference

### Smart Contract Methods

#### `store_prompt(asset_id: uint64, prompt: string)`

Store an AI prompt for a given NFT asset ID.

- **Access**: Creator only
- **Parameters**:
  - `asset_id`: Algorand asset ID of the NFT
  - `prompt`: AI generation prompt (max 128 bytes)
- **Returns**: None
- **Errors**:
  - "Only creator can store prompts" if caller is not creator
  - "Prompt exceeds maximum length" if prompt > 128 bytes

#### `get_prompt(asset_id: uint64) → string`

Retrieve the AI prompt for a given NFT asset ID.

- **Access**: Public (read-only)
- **Parameters**:
  - `asset_id`: Algorand asset ID of the NFT
- **Returns**: The AI generation prompt, or empty string if not found
- **Errors**: None (returns empty string for non-existent IDs)

#### `get_creator() → address`

Get the creator address of the contract.

- **Access**: Public (read-only)
- **Parameters**: None
- **Returns**: The address of the contract creator
- **Errors**: None

#### `update_creator(new_creator: address)`

Transfer creator privileges to a new address.

- **Access**: Creator only
- **Parameters**:
  - `new_creator`: The new creator address
- **Returns**: None
- **Errors**: "Only creator can transfer ownership" if caller is not creator

### Python Client API

See `scripts/client.py` for full implementation.

```python
class NFTPromptRegistryClient:
    def store_prompt(self, asset_id: int, prompt: str) -> dict
    def get_prompt(self, asset_id: int) -> Optional[str]
    def get_creator(self) -> str
    def update_creator(self, new_creator_address: str) -> dict
    def get_app_info(self) -> dict
```

## Testing

Run the test suite:

```bash
# Run all tests
pytest tests/ -v

# Run with coverage
pytest tests/ --cov=smart_contracts --cov-report=html

# Run specific test
pytest tests/test_nft_prompt_registry.py::TestNFTPromptRegistry::test_store_prompt_success -v
```

## Limitations and Considerations

### Storage Limitations

- **Global State**: Maximum 64 key-value pairs
- **Key Size**: Up to 64 bytes per key (asset ID stored as bytes)
- **Value Size**: Up to 128 bytes per value (prompt text)
- **Practical Capacity**: ~16-32 NFT prompts depending on prompt length

### Scaling Options

If you need to store more prompts, consider:

1. **Box Storage**: Use Algorand box storage for unlimited capacity (pay for storage)
2. **Multiple Contracts**: Deploy multiple instances for different collections
3. **Off-Chain Storage**: Store prompts off-chain with on-chain hashes for verification

### Cost Considerations

- **Deployment**: ~0.1 ALGO (one-time)
- **Per Transaction**: ~0.001 ALGO (network fee)
- **Storage**: Included in contract minimum balance (~0.1 ALGO per key-value pair)

## Project Structure

```
smar-contract/
├── smart_contracts/
│   └── nft_prompt_registry/
│       ├── __init__.py
│       ├── contract.py              # Main smart contract (Puya)
│       └── deploy_config.py         # Deployment configuration
├── scripts/
│   ├── __init__.py
│   ├── deploy.py                    # Deployment script
│   ├── client.py                    # Python client wrapper
│   └── interact.py                  # Interactive examples
├── tests/
│   ├── __init__.py
│   └── test_nft_prompt_registry.py  # Unit tests
├── artifacts/                       # Compiled TEAL (generated)
├── deployments/                     # Deployment info (generated)
├── .algokit.toml                    # AlgoKit configuration
├── pyproject.toml                   # Python dependencies
├── .env.example                     # Environment template
└── README.md                        # This file
```

## Integration with NFT Minting

To integrate this with your existing NFT minting flow:

1. **Mint NFT**: Create the NFT asset on Algorand
2. **Get Asset ID**: Save the returned asset ID
3. **Store Prompt**: Call `store_prompt(asset_id, prompt)` on this contract
4. **Retrieve Later**: Anyone can call `get_prompt(asset_id)` to see the prompt

Example integration:

```python
# After minting NFT
nft_asset_id = mint_nft(image_data)

# Store the prompt used to generate it
from scripts.client import create_client_from_deployment

client = create_client_from_deployment(
    network="testnet",
    signer_mnemonic=creator_mnemonic
)

result = client.store_prompt(
    asset_id=nft_asset_id,
    prompt=ai_generation_prompt
)

print(f"Prompt stored for NFT {nft_asset_id}")
```

## Security Considerations

- **Access Control**: Only the contract creator can store prompts
- **Immutability**: Once deployed, approval/clear programs cannot be changed (unless `allow_update` is set)
- **Data Persistence**: Prompts are stored permanently on-chain
- **Privacy**: All prompts are publicly readable
- **Creator Transfer**: Creator can transfer privileges to a new address

## Troubleshooting

### "Application spec not found"

**Problem**: Trying to deploy or interact before compilation.

**Solution**: Run `algokit compile python smart_contracts/nft_prompt_registry/contract.py` first.

### "Insufficient balance"

**Problem**: Deployer account has insufficient ALGO.

**Solution**:
- LocalNet: Use `algokit localnet reset` to get fresh funded accounts
- TestNet: Get funds from https://bank.testnet.algorand.network/
- MainNet: Fund your account with ALGO

### "Only creator can store prompts"

**Problem**: Trying to store a prompt from a non-creator account.

**Solution**: Use the creator account (the one that deployed the contract) or call `update_creator` first.

### "Prompt exceeds maximum length"

**Problem**: Prompt is longer than 128 bytes.

**Solution**: Shorten the prompt or store a hash/reference to off-chain storage.

## Development

### Code Style

```bash
# Format code
black .

# Lint code
ruff check .

# Type checking
mypy smart_contracts/
```

### Adding New Features

1. Modify `smart_contracts/nft_prompt_registry/contract.py`
2. Update tests in `tests/test_nft_prompt_registry.py`
3. Recompile: `algokit compile python smart_contracts/nft_prompt_registry/contract.py`
4. Run tests: `pytest tests/ -v`
5. Deploy and test on LocalNet before TestNet/MainNet

## Resources

- [AlgoKit Documentation](https://developer.algorand.org/docs/algokit/)
- [Puya Documentation](https://algorandfoundation.github.io/puya/)
- [Algorand Developer Portal](https://developer.algorand.org/)
- [Algorand Python SDK](https://py-algorand-sdk.readthedocs.io/)

## License

MIT License

## Support

For issues and questions:
- Open an issue on GitHub
- Check AlgoKit documentation
- Visit Algorand Developer Discord

## Roadmap

Future enhancements:
- [ ] Box storage implementation for unlimited capacity
- [ ] Batch operations (store/retrieve multiple prompts)
- [ ] Prompt update functionality with versioning
- [ ] Event logging for prompt updates
- [ ] Integration with NFT metadata standards
- [ ] Web interface for querying prompts

## Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Add tests for new functionality
4. Ensure all tests pass
5. Submit a pull request

---

Built with ❤️ using AlgoKit and Algorand
