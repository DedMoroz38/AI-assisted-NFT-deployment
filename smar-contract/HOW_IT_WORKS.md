# How It Works - NFT Prompt Registry in Practice

A practical, step-by-step guide to understanding how the NFT Prompt Registry works in real-world scenarios.

---

## Table of Contents

1. [The Problem We're Solving](#the-problem-were-solving)
2. [The Solution Overview](#the-solution-overview)
3. [How Data Flows](#how-data-flows)
4. [Step-by-Step Walkthrough](#step-by-step-walkthrough)
5. [Behind the Scenes](#behind-the-scenes)
6. [Real-World Example](#real-world-example)
7. [Common Use Cases](#common-use-cases)
8. [Technical Deep Dive](#technical-deep-dive)

---

## The Problem We're Solving

### Scenario

You have an AI-powered NFT generator:
1. User provides a text prompt: `"A cyberpunk city at night with neon lights"`
2. AI generates an image from this prompt
3. You mint the image as an NFT on Algorand
4. **Problem**: How do you prove what prompt was used to create the NFT?

### Why This Matters

- **Transparency**: Buyers want to know how the art was created
- **Verification**: Prove authenticity of AI-generated art
- **Discovery**: Find NFTs by the prompts used to create them
- **Trust**: Build confidence in your AI art collection

---

## The Solution Overview

### What We Built

A **smart contract** that acts like a **public registry** on the Algorand blockchain:

```
┌─────────────────────────────────────────────┐
│      NFT Prompt Registry (Smart Contract)   │
├─────────────────────────────────────────────┤
│                                             │
│  Asset ID 123456 → "Sunset over ocean"     │
│  Asset ID 789012 → "Cyberpunk city..."     │
│  Asset ID 345678 → "Abstract art..."       │
│                                             │
│  📝 Creator can WRITE (store prompts)       │
│  👁️  Anyone can READ (get prompts)          │
│                                             │
└─────────────────────────────────────────────┘
```

### Key Characteristics

- **Decentralized**: Stored on Algorand blockchain
- **Immutable**: Once stored, prompts can't be deleted
- **Transparent**: Anyone can read the prompts
- **Secure**: Only creator can write prompts
- **Free to Read**: No cost to query prompts

---

## How Data Flows

### 1. Minting an NFT (Your Existing System)

```
┌──────────┐      ┌──────────┐      ┌──────────────┐
│  User    │─────▶│ AI Model │─────▶│  NFT Image   │
│  Prompt  │      │ (DALL-E) │      │              │
└──────────┘      └──────────┘      └──────────────┘
                                            │
                                            ▼
                                    ┌──────────────┐
                                    │ Mint on      │
                                    │ Algorand     │
                                    └──────────────┘
                                            │
                                            ▼
                                    Asset ID: 123456
```

### 2. Storing the Prompt (New!)

```
┌──────────────┐      ┌─────────────────────┐      ┌──────────────────┐
│ Asset ID +   │─────▶│  Smart Contract     │─────▶│  Blockchain      │
│ Prompt Text  │      │  store_prompt()     │      │  (Permanent)     │
└──────────────┘      └─────────────────────┘      └──────────────────┘
```

### 3. Retrieving the Prompt (Anyone Can Do This)

```
┌──────────────┐      ┌─────────────────────┐      ┌──────────────────┐
│  Asset ID    │─────▶│  Smart Contract     │─────▶│  Prompt Text     │
│  123456      │      │  get_prompt()       │      │  "Sunset..."     │
└──────────────┘      └─────────────────────┘      └──────────────────┘
```

---

## Step-by-Step Walkthrough

### Phase 1: One-Time Setup (Deploy the Contract)

**What Happens:**

1. You compile the smart contract code (Python → TEAL)
2. You deploy it to Algorand (TestNet or MainNet)
3. You get an **App ID** (e.g., `123456`)
4. This App ID is your permanent registry address

**Commands:**

```bash
# Compile the contract
algokit compile python smart_contracts/nft_prompt_registry/contract.py

# Deploy to TestNet
python scripts/deploy.py --network testnet
```

**Result:**

```json
{
  "network": "testnet",
  "app_id": 123456,
  "app_address": "ABC123...",
  "creator_address": "YOUR_ADDRESS_HERE",
  "transaction_id": "XYZ789..."
}
```

**What This Means:**
- Your smart contract is now live on TestNet
- App ID `123456` is your registry's permanent address
- Anyone can interact with it using this App ID

---

### Phase 2: Daily Use (Storing Prompts)

Let's say you just minted an NFT with Asset ID `987654321`.

#### Step 1: You Create an NFT

```python
# Your existing NFT minting code
prompt = "A peaceful zen garden with cherry blossoms"
image = generate_image_with_ai(prompt)
asset_id = mint_nft_on_algorand(image)
# Result: asset_id = 987654321
```

#### Step 2: You Store the Prompt On-Chain

```python
from scripts.client import create_client_from_deployment

# Connect to your deployed contract
client = create_client_from_deployment(
    network="testnet",
    signer_mnemonic="your 25 word mnemonic phrase"
)

# Store the prompt
result = client.store_prompt(
    asset_id=987654321,
    prompt="A peaceful zen garden with cherry blossoms"
)

print(result)
# Output:
# {
#   "success": True,
#   "transaction_id": "ABC123...",
#   "asset_id": 987654321,
#   "prompt": "A peaceful zen garden with cherry blossoms"
# }
```

**What Happened Behind the Scenes:**

1. Your Python client created a transaction
2. The transaction called `store_prompt()` on the smart contract
3. The smart contract verified you're the creator
4. It stored: `987654321 → "A peaceful zen garden with cherry blossoms"`
5. The transaction was confirmed on Algorand blockchain
6. **Cost**: ~0.001 ALGO (less than $0.0001)

---

### Phase 3: Anyone Can Query (Reading Prompts)

Now **anyone** can look up what prompt was used for that NFT.

#### Example: A Buyer Wants to Verify

```python
from scripts.client import create_client_from_deployment

# Connect (no mnemonic needed for reading!)
client = create_client_from_deployment(network="testnet")

# Query the prompt
prompt = client.get_prompt(asset_id=987654321)

print(f"This NFT was created with prompt: {prompt}")
# Output: This NFT was created with prompt: A peaceful zen garden with cherry blossoms
```

**What Happened:**

1. The client called `get_prompt()` on the smart contract
2. The contract looked up the asset ID in its storage
3. It returned the prompt text
4. **Cost**: FREE (read-only operation)

---

## Behind the Scenes

### How the Smart Contract Stores Data

#### Global State Storage

Algorand smart contracts use **global state** - a key-value store:

```
Storage Structure:
┌──────────────────┬────────────────────────────────────┐
│      Key         │              Value                 │
│  (Asset ID)      │          (Prompt Text)             │
├──────────────────┼────────────────────────────────────┤
│  987654321       │  "A peaceful zen garden..."        │
│  987654322       │  "Cyberpunk city at night..."      │
│  987654323       │  "Abstract geometric patterns..."  │
└──────────────────┴────────────────────────────────────┘
```

#### What the Contract Code Does

```python
# When you call store_prompt(asset_id=987654321, prompt="...")
def store_prompt(self, asset_id: uint64, prompt: string):
    # 1. Check: Is caller the creator?
    assert Txn.sender == self.creator.value

    # 2. Check: Is prompt ≤ 128 bytes?
    assert len(prompt) <= 128

    # 3. Store in global state
    self.global_state[asset_id] = prompt
    # Done!
```

```python
# When anyone calls get_prompt(asset_id=987654321)
def get_prompt(self, asset_id: uint64) -> string:
    # 1. Look up asset_id in global state
    prompt = self.global_state.get(asset_id)

    # 2. Return prompt (or empty string if not found)
    return prompt if prompt else ""
```

---

## Real-World Example

### Complete Workflow: From Idea to Verified NFT

Let's walk through a complete real-world scenario.

#### Characters

- **Alice**: NFT creator (you)
- **Bob**: NFT buyer
- **Charlie**: Marketplace operator

---

### Day 1: Alice Creates an NFT Collection

**1. Alice deploys the smart contract (one-time)**

```bash
alice@laptop:~/nft-project$ python scripts/deploy.py --network testnet

🚀 Deploying NFT Prompt Registry to TESTNET
============================================================
📍 Deployer address: ALICE123...
💰 Account balance: 10.00 ALGO

✅ Application created successfully!
   App ID: 555555
   App Address: CONTRACT123...

💾 Deployment info saved to: deployments/testnet_deployment.json
```

**2. Alice creates her first NFT**

```python
# Alice's NFT minting script
import openai
from scripts.client import create_client_from_deployment

# Generate image
prompt = "A majestic dragon flying over a medieval castle at sunset"
image_url = openai.Image.create(prompt=prompt, n=1)

# Mint NFT on Algorand (Alice's existing code)
asset_id = mint_nft(
    image_url=image_url,
    name="Dragon Castle #1",
    metadata={...}
)
print(f"Minted NFT with Asset ID: {asset_id}")
# Output: Minted NFT with Asset ID: 777888999

# Store prompt on-chain
registry_client = create_client_from_deployment(
    network="testnet",
    signer_mnemonic=os.getenv("ALICE_MNEMONIC")
)

result = registry_client.store_prompt(
    asset_id=777888999,
    prompt=prompt
)

if result["success"]:
    print(f"✅ Prompt stored on-chain! TX: {result['transaction_id']}")
```

**Result:**
- NFT Asset ID: `777888999` exists on Algorand
- Prompt stored in contract App ID: `555555`
- Total cost: ~0.002 ALGO (minting + storing)

---

### Day 2: Bob Discovers the NFT

**3. Bob wants to verify the NFT before buying**

```python
# Bob's verification script
from scripts.client import create_client_from_deployment

# Bob heard about this NFT (Asset ID 777888999)
# He wants to verify what prompt was used

client = create_client_from_deployment(network="testnet")
# Note: Bob doesn't need any credentials!

prompt = client.get_prompt(asset_id=777888999)

if prompt:
    print(f"✅ Verified! This NFT was created with prompt:")
    print(f"   '{prompt}'")
    print(f"   This is stored immutably on Algorand blockchain.")
else:
    print("⚠️  No prompt found. This NFT may not be from verified collection.")
```

**Output:**

```
✅ Verified! This NFT was created with prompt:
   'A majestic dragon flying over a medieval castle at sunset'
   This is stored immutably on Algorand blockchain.
```

**Bob's Thoughts:**
- ✅ The prompt matches the artwork
- ✅ It's stored on-chain (can't be faked)
- ✅ He feels confident buying it

---

### Day 3: Charlie Builds a Marketplace Feature

**4. Charlie adds prompt search to his marketplace**

```python
# Charlie's marketplace code
from scripts.client import create_client_from_deployment

class NFTMarketplace:
    def __init__(self):
        self.registry = create_client_from_deployment(network="testnet")

    def display_nft(self, asset_id):
        """Display NFT with its verified prompt"""
        # Get NFT metadata (Charlie's existing code)
        nft = self.get_nft_metadata(asset_id)

        # Get verified prompt from registry
        prompt = self.registry.get_prompt(asset_id)

        return {
            "name": nft["name"],
            "image": nft["image_url"],
            "creator": nft["creator"],
            "verified_prompt": prompt,  # ← New feature!
            "prompt_verified": bool(prompt)
        }

    def search_by_keyword(self, keyword):
        """Find NFTs by prompt keywords"""
        results = []

        # For each NFT in collection
        for asset_id in self.get_collection_asset_ids():
            prompt = self.registry.get_prompt(asset_id)

            if keyword.lower() in prompt.lower():
                results.append({
                    "asset_id": asset_id,
                    "prompt": prompt
                })

        return results

# Example: Charlie's marketplace now shows verified prompts
marketplace = NFTMarketplace()

# Display NFT with verified prompt
nft_info = marketplace.display_nft(asset_id=777888999)
print(f"NFT: {nft_info['name']}")
print(f"✅ Verified Prompt: {nft_info['verified_prompt']}")

# Search for dragon-themed NFTs
dragon_nfts = marketplace.search_by_keyword("dragon")
print(f"Found {len(dragon_nfts)} dragon-themed NFTs")
```

---

## Common Use Cases

### Use Case 1: Proof of Authenticity

**Problem**: Someone copies your AI art and claims they created it.

**Solution**:
```python
# You can prove ownership by showing:
# 1. Your NFT was minted first (blockchain timestamp)
# 2. The prompt is stored under YOUR smart contract
# 3. Only you (creator) can store prompts in your contract

# Proof:
original_nft = registry.get_prompt(asset_id=YOUR_NFT_ID)
fake_nft = registry.get_prompt(asset_id=FAKE_NFT_ID)

# YOUR_NFT_ID has a prompt → Real
# FAKE_NFT_ID has no prompt → Fake (or from different collection)
```

---

### Use Case 2: Collection Management

**Problem**: You have 100 NFTs, need to track which prompts were used.

**Solution**:
```python
# Store all prompts on-chain as you mint
for i, prompt in enumerate(prompts_list):
    asset_id = mint_nft(generate_image(prompt))
    registry.store_prompt(asset_id=asset_id, prompt=prompt)

# Later, generate a report
collection = [123, 456, 789, ...]  # Your asset IDs

for asset_id in collection:
    prompt = registry.get_prompt(asset_id)
    print(f"NFT #{asset_id}: {prompt}")

# Export to CSV
import csv
with open('collection_prompts.csv', 'w') as f:
    writer = csv.writer(f)
    writer.writerow(['Asset ID', 'Prompt'])
    for asset_id in collection:
        prompt = registry.get_prompt(asset_id)
        writer.writerow([asset_id, prompt])
```

---

### Use Case 3: Transparent AI Art Gallery

**Problem**: Buyers want to know ALL prompts used in your collection.

**Solution**:
```python
# On your website
def get_collection_with_prompts():
    collection = get_all_asset_ids()

    nfts = []
    for asset_id in collection:
        prompt = registry.get_prompt(asset_id)
        nfts.append({
            "asset_id": asset_id,
            "image_url": f"https://ipfs.io/ipfs/{get_ipfs_hash(asset_id)}",
            "prompt": prompt,
            "blockchain_verified": True
        })

    return nfts

# Your website shows:
# [Image] Asset #123456
#   ✅ Verified Prompt: "Sunset over ocean..."
#   🔗 View on Algorand Explorer
```

---

### Use Case 4: Prompt-Based Discovery

**Problem**: Users want to find NFTs with specific themes.

**Solution**:
```python
# Build a search engine
def find_nfts_by_theme(theme_keywords):
    """Find NFTs matching theme keywords"""

    all_asset_ids = get_collection_asset_ids()
    matches = []

    for asset_id in all_asset_ids:
        prompt = registry.get_prompt(asset_id)

        # Check if prompt contains any keywords
        if any(keyword in prompt.lower() for keyword in theme_keywords):
            matches.append({
                "asset_id": asset_id,
                "prompt": prompt,
                "relevance": calculate_relevance(prompt, theme_keywords)
            })

    # Sort by relevance
    matches.sort(key=lambda x: x['relevance'], reverse=True)
    return matches

# Example searches
ocean_themed = find_nfts_by_theme(["ocean", "sea", "beach", "waves"])
space_themed = find_nfts_by_theme(["space", "galaxy", "stars", "cosmos"])
cyberpunk = find_nfts_by_theme(["cyberpunk", "neon", "futuristic"])
```

---

## Technical Deep Dive

### What Happens When You Call store_prompt()?

#### 1. Client Side (Your Python Code)

```python
client.store_prompt(asset_id=123456, prompt="Sunset...")
```

**Internally:**

```python
# In client.py
def store_prompt(self, asset_id: int, prompt: str) -> dict:
    # 1. Validate prompt length
    if len(prompt) > 128:
        raise ValueError("Prompt too long")

    # 2. Create application call transaction
    app_call_txn = ApplicationCallTransaction(
        sender=self.signer_account.address,
        sp=self.algod_client.suggested_params(),
        index=self.app_id,
        on_complete=OnComplete.NoOpOC,
        app_args=[
            "store_prompt",  # Method name
            asset_id,        # Argument 1
            prompt           # Argument 2
        ]
    )

    # 3. Sign transaction
    signed_txn = app_call_txn.sign(self.signer_account.private_key)

    # 4. Send to network
    txid = self.algod_client.send_transaction(signed_txn)

    # 5. Wait for confirmation
    wait_for_confirmation(self.algod_client, txid)

    return {"success": True, "transaction_id": txid}
```

---

#### 2. Network Side (Algorand Blockchain)

```
Transaction Flow:
┌────────────────┐
│  Your Computer │
└────────┬───────┘
         │ send_transaction()
         ▼
┌────────────────┐
│  Algod Node    │◄─── Validates transaction
└────────┬───────┘     (signature, balance, etc.)
         │
         ▼
┌────────────────┐
│ Transaction    │◄─── Broadcast to network
│ Pool           │
└────────┬───────┘
         │
         ▼
┌────────────────┐
│ Consensus      │◄─── Block gets confirmed
│ (5 seconds)    │
└────────┬───────┘
         │
         ▼
┌────────────────┐
│ Blockchain     │◄─── Permanent storage
│ (Confirmed)    │
└────────────────┘
```

---

#### 3. Smart Contract Side (TEAL Execution)

```python
# Your contract.py (simplified)
@arc4.abimethod
def store_prompt(self, asset_id: arc4.UInt64, prompt: arc4.String):
    # TEAL will execute:

    # Step 1: Check sender is creator
    txn Sender
    global CreatorAddress
    ==
    assert  # ← If false, transaction FAILS

    # Step 2: Check prompt length
    len prompt
    pushint 128
    <=
    assert  # ← If false, transaction FAILS

    # Step 3: Store in global state
    # Key: asset_id converted to bytes
    # Value: prompt string
    pushbytes asset_id
    pushbytes prompt
    app_global_put  # ← Stores in contract's global state

    # Step 4: Return success
    pushint 1
    return
```

---

### Storage Internals

#### How Global State Works

```
Smart Contract Storage:
┌──────────────────────────────────────────────┐
│  App ID: 555555                              │
├──────────────────────────────────────────────┤
│  Global State (Max 64 entries):              │
│                                              │
│  creator → ALICE_ADDRESS                     │
│  0x00000000002E5C5F → "Dragon castle..."    │
│  0x00000000002E5C60 → "Cyberpunk city..."   │
│  0x00000000002E5C61 → "Ocean sunset..."     │
│  ...                                         │
│                                              │
│  Memory Used: 3/64 slots                     │
│  Storage Cost: ~0.1 ALGO (locked in app)    │
└──────────────────────────────────────────────┘
```

#### Data Encoding

```python
# Asset ID 123456789 is stored as bytes:
asset_id = 123456789
key = asset_id.to_bytes(8, 'big')  # 8-byte integer
# Result: b'\x00\x00\x00\x00\x07[\xcd\x15'

# Prompt is stored as UTF-8 bytes:
prompt = "Sunset over ocean"
value = prompt.encode('utf-8')
# Result: b'Sunset over ocean'

# Storage:
global_state[b'\x00\x00\x00\x00\x07[\xcd\x15'] = b'Sunset over ocean'
```

---

### Network Costs Breakdown

#### Deployment (One-Time)

```
Smart Contract Deployment:
├─ Transaction Fee:          0.001 ALGO
├─ Minimum Balance (App):    0.100 ALGO  (locked, recoverable)
└─ Global State Schema:      0.025 ALGO/entry (locked)
                             ─────────────
Total Initial Cost:          ~0.126 ALGO
```

#### Per-Prompt Storage

```
store_prompt() Transaction:
├─ Transaction Fee:          0.001 ALGO
├─ Global State Entry:       0.025 ALGO (locked in contract)
└─ Execution Cost:           Included in fee
                             ─────────────
Total per NFT:               ~0.026 ALGO (~$0.002)
```

#### Reading Prompts

```
get_prompt() Query:
├─ Transaction Fee:          FREE (read-only)
├─ Network Cost:             FREE
└─ Execution Cost:           FREE
                             ─────────────
Total:                       0 ALGO
```

---

## Performance Characteristics

### Speed

- **Deployment**: ~5 seconds (block confirmation time)
- **store_prompt()**: ~5 seconds (block confirmation time)
- **get_prompt()**: <100ms (instant, no transaction needed)

### Scalability

**Current Implementation (Global State)**:
- Max NFTs: ~32 (with 128-byte prompts)
- Read Speed: Instant
- Cost per NFT: ~0.026 ALGO

**Future Implementation (Box Storage)**:
- Max NFTs: Unlimited
- Read Speed: Instant
- Cost per NFT: ~0.035 ALGO

### Reliability

- **Uptime**: 99.99% (Algorand network)
- **Data Persistence**: Permanent (blockchain)
- **Failure Recovery**: Automatic (network consensus)

---

## Summary: The Complete Picture

### What You Built

A **decentralized, permanent registry** that:
1. ✅ Stores AI prompts for your NFTs on Algorand
2. ✅ Allows anyone to verify prompts (transparency)
3. ✅ Costs ~$0.002 per NFT (affordable)
4. ✅ Works forever (no servers to maintain)
5. ✅ Can't be faked (blockchain guarantees)

### How It Works in Practice

```
Day-to-Day Flow:

1. Create NFT → Get Asset ID
                    ↓
2. Store Prompt → Call smart contract (~5 seconds, $0.002)
                    ↓
3. Done! → Prompt now permanently on blockchain
                    ↓
4. Anyone can verify → Free, instant, forever
```

### Real Value

- **For Creators**: Prove authenticity, build trust
- **For Buyers**: Verify before purchase, confidence
- **For Marketplaces**: Add verification badges, search by prompt
- **For Community**: Transparent, decentralized, permanent

---

## Next Steps

1. **Try It Yourself**:
   ```bash
   # Deploy to TestNet
   python scripts/deploy.py --network testnet

   # Store a test prompt
   python scripts/interact.py
   ```

2. **Integrate with Your NFT Minting**:
   - Add `client.store_prompt()` after minting
   - Takes 2 lines of code!

3. **Build Cool Features**:
   - Prompt-based search
   - Verification badges
   - Collection analytics
   - Marketplace integration

---

**Questions?** Read the [README.md](README.md) for API details or [QUICKSTART.md](QUICKSTART.md) to get started in 5 minutes!

**Ready to Build?** See [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) for technical details and customization options!

---

*Built with ❤️ on Algorand. Made for transparency in AI art.*
