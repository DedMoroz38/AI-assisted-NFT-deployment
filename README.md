# AI‑assisted NFT Deployment on Algorand

AI-powered monorepo for creating and deploying Algorand NFTs and fungible tokens with a modern Next.js frontend, IPFS pinning, optional AI image generation, and a Python smart contract to record AI prompts used during NFT creation.

Smart Contract: https://testnet.explorer.perawallet.app/application/748019417/
Demo: https://drive.google.com/drive/folders/1O-TnlkawC7NdO8sm1bOVYDkB46ibkH6X?usp=sharing
full video: https://drive.google.com/drive/folders/1LLCIpmOxd9WQLc8KwPrtbEECuMg3VO0Z?usp=sharing

## Monorepo Structure

```
AI-assisted-NFT-deployment/
├── front/            # Next.js 15 (TypeScript) web app and API routes
├── smar-contract/    # Python smart contracts (NFT Prompt Registry) + scripts/tests
└── agent/            # Optional AI/RAG utilities used by the project team
```

## Features

- NFT and Token creators with guided 3-step UX
- IPFS pinning via Pinata (images and metadata)
- ARC-3 and ARC-19 NFT support (ARC-19 uses image SHA-256 integrity)
- Wallet connection (Pera, Defly, Lute) on TestNet by default
- AI image generation proxy endpoint (OpenAI Images)
- Smart contract to store and retrieve AI prompts for minted NFTs

## Prerequisites

- Node.js 18+ and npm (for `front/`)
- Python 3.10+ (for `smar-contract/` and optionally `agent/`)
- AlgoKit CLI and Poetry (for `smar-contract/`) – see that folder’s README
- Pinata account (IPFS) – JWT token recommended
- OpenAI API key (for AI image generation)
- Pera Wallet browser extension (to sign transactions)

## Quickstart

### 1) Frontend (Next.js)

1. Install dependencies:

```bash
cd front
npm install
```

2. Create `.env.local` in `front/` with the necessary configuration values (see `front/README.md`).

3. Run the app:

```bash
npm run dev
```

4. Open the app at http://localhost:3000 and use the flows:

- `/nft` – 3‑step NFT creation (details → art/image → review & mint)
- `/token` – token creation (ASA) with optional management addresses

Network defaults for development (TestNet) are configured in `front/lib/algorand.ts` and `front/lib/walletConfig.ts`.

#### Built-in API routes (front/pages/api)

- `POST /api/ipfs/pin` – pins image and metadata to IPFS
- `POST /api/nft/build` – builds unsigned NFT create transaction (ARC‑3/ARC‑19)
- `POST /api/nft/submit` – submits signed NFT transaction and returns `assetId`
- `POST /api/token/build` – builds unsigned ASA create transaction
- `POST /api/token/submit` – submits signed ASA transaction and returns `assetId`
- `POST /api/ai/generate-image` – proxies to OpenAI Images API

Refer to the endpoint implementations for exact request/response formats:

- `front/pages/api/ipfs/pin.ts`
- `front/pages/api/nft/build.ts`, `front/pages/api/nft/submit.ts`
- `front/pages/api/token/build.ts`, `front/pages/api/token/submit.ts`
- `front/pages/api/ai/generate-image.ts`

### 2) Smart Contracts (Python)

The `smar-contract/` folder contains an Algorand contract (NFT Prompt Registry) and scripts to compile, deploy, and interact.

Suggested flow (see full instructions in `smar-contract/README.md`):

```bash
cd smar-contract

# Install dependencies (Poetry recommended)
poetry install
poetry shell

# Compile contract (via AlgoKit)
algokit compile python smart_contracts/nft_prompt_registry/contract.py

# Deploy (localnet/testnet/mainnet)
python scripts/deploy.py --network testnet

# Interact
python scripts/interact.py
```

Deployment info is saved under `smar-contract/deployments/` per network.

## How the parts interact

### NFT flow

1. The user fills out details in the frontend and optionally generates art via the AI endpoint (`/api/ai/generate-image`).
2. The image and NFT metadata are sent to `/api/ipfs/pin`, which uploads the image and JSON metadata to IPFS and returns their CIDs. For ARC‑19, the image SHA‑256 is also computed for integrity.
3. The frontend calls `/api/nft/build` with the NFT details, the metadata CID (as `assetURL`), and the optional ARC‑19 hash. The endpoint returns base64‑encoded unsigned transaction bytes.
4. The wallet (Pera/Defly/Lute) in the browser signs the transaction. The signed bytes are posted to `/api/nft/submit`, which broadcasts the transaction to Algorand and returns the `txId` and resulting `assetId`.
5. Optionally, the minted NFT’s `assetId` and the AI prompt can be recorded in the Prompt Registry contract located in `smar-contract/`. That interaction is performed via the Python client (`scripts/client.py`).

### Token (ASA) flow

1. The user completes the token form in the frontend. If a logo is needed, the image can be pinned via `/api/ipfs/pin` (logo‑only mode) and referenced in the token’s URL.
2. The frontend calls `/api/token/build` to obtain unsigned transaction bytes.
3. The user signs with a wallet and the app submits to `/api/token/submit` to finalize and return `assetId`.

### Responsibilities

- Frontend: Collects inputs, manages wallet connection, and orchestrates calls to API routes.
- API routes: Provide server‑side operations (pinning to IPFS, building/submitting transactions, AI proxy).
- Algorand: Validates and confirms transactions; explorer links are shown in the UI.
- Pinata/IPFS: Hosts images and metadata referenced by NFTs and tokens.
- Prompt Registry (Python): Optional on‑chain registry to record the AI prompt associated with an NFT’s `assetId`.

### 3) Agent (optional)

The `agent/` folder contains RAG/AI helper utilities used during development and documentation. To install its Python deps:

```bash
cd agent
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
```

## Troubleshooting

- Wallet not connecting: ensure Pera (or supported wallet) is installed and set to the correct network.
- IPFS pinning fails: verify `PINATA_JWT` and file size/type limits (see `front/lib/constants.ts`).
- Transaction rejected: ensure the signer account has enough ALGO to cover fees and that you’re on the intended network (TestNet/MainNet).

## License

This repository includes multiple components. See individual subfolders for applicable licenses (e.g., `smar-contract/LICENSE`).



