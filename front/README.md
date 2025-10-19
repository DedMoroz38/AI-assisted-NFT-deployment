# Algorand NFT Deployer

An AI-powered tool to deploy ARC-3 and ARC-19 NFTs on the Algorand blockchain with Pera Wallet integration.

## Features

- **3-Step Wizard**: Simple, intuitive interface for NFT creation
- **AI Integration**: AI-powered autofill for metadata and image generation
- **Pera Wallet**: Seamless integration with Pera Wallet Chrome extension
- **ARC-3 & ARC-19 Support**: Deploy both standard and immutable NFTs
- **IPFS Storage**: Automatic image and metadata pinning to IPFS via Pinata
- **Live Preview**: Real-time preview of your NFT before minting
- **TestNet & MainNet**: Support for both Algorand networks

## Tech Stack

- **Framework**: Next.js 15.5 (App Router, Turbopack)
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4
- **Wallet**: @perawallet/connect
- **Algorand SDK**: algosdk
- **IPFS**: Pinata SDK
- **Forms**: React Hook Form + Zod validation

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Pera Wallet Chrome extension
- Pinata account (for IPFS)
- Your AI API endpoint

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd front
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env.local
```

Edit `.env.local` with your configuration:
```env
# Algorand Network Configuration
NEXT_PUBLIC_ALGORAND_NETWORK=testnet
NEXT_PUBLIC_ALGOD_SERVER=https://testnet-api.algonode.cloud
NEXT_PUBLIC_ALGOD_PORT=443
NEXT_PUBLIC_INDEXER_SERVER=https://testnet-idx.algonode.cloud
NEXT_PUBLIC_INDEXER_PORT=443

# IPFS / Pinata Configuration
PINATA_JWT=your_pinata_jwt_token_here
NEXT_PUBLIC_PINATA_GATEWAY=gateway.pinata.cloud

# Your AI API Configuration
AI_API_URL=https://your-ai-api.com
AI_API_KEY=your_ai_api_key_here
```

4. Start the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

## Usage

### Step 1: NFT Details

The first step features a split-screen layout with a resizable divider:

**Left Panel - Form:**
1. Fill in the basic information:
   - **Name**: The name of your NFT (max 32 characters)
   - **Unit Name**: Short identifier (max 8 characters, alphanumeric)
   - **Description**: Detailed description of your NFT
   - **ARC Standard**: Choose between ARC-3 (standard) or ARC-19 (immutable)
   - **Traits** (optional): Add key-value pairs for NFT attributes

**Right Panel - AI Assistant:**
2. Chat with the AI assistant to help fill out the form:
   - Use quick actions for common requests
   - Ask questions about NFT standards, traits, and best practices
   - Request AI to generate complete NFT metadata based on your description
   - AI suggestions will automatically populate the form fields

**Resizable Layout:**
- Drag the divider between panels to adjust the view
- Minimum left width: 30%
- Maximum left width: 70%

3. Click "Next" to proceed

### Step 2: Art

1. Choose your method:
   - **Upload Image**: Select an image file (JPEG, PNG, GIF, WebP, max 10MB)
   - **Generate with AI**: Enter a prompt to generate an image using AI

2. Preview your image

3. Click "Use This Image" to pin to IPFS and proceed

### Step 3: Review & Mint

1. Review all details and image preview

2. Connect your Pera Wallet if not already connected

3. Click "Mint NFT":
   - Transaction will be built
   - Pera Wallet will prompt for signature
   - Transaction will be submitted to Algorand
   - Success screen shows Asset ID and Transaction ID with explorer links

## AI API Integration

Your AI API should expose three endpoints:

### POST `/chat`

**Request:**
```json
{
  "message": "Create a gaming NFT",
  "history": [
    {
      "role": "user",
      "content": "Previous message"
    },
    {
      "role": "assistant",
      "content": "Previous response"
    }
  ]
}
```

**Response:**
```json
{
  "message": "I'll help you create a gaming NFT!",
  "suggestion": {
    "name": "Epic Game Character",
    "unitName": "GAME",
    "description": "A unique gaming character...",
    "arcType": "ARC-3",
    "traits": [
      {
        "trait_type": "Rarity",
        "value": "Epic"
      }
    ]
  }
}
```

The `suggestion` field is optional. When provided, it will automatically populate the form fields.

### POST `/autofill`

**Request:**
```json
{
  "context": "optional context string"
}
```

**Response:**
```json
{
  "name": "Generated NFT Name",
  "unitName": "GNFT",
  "description": "A detailed description...",
  "traits": [
    {
      "trait_type": "Color",
      "value": "Blue"
    }
  ]
}
```

### POST `/generate-image`

**Request:**
```json
{
  "prompt": "A futuristic city at sunset...",
  "style": "optional style parameter"
}
```

**Response:**
```json
{
  "imageUrl": "https://your-cdn.com/image.png"
}
```
or
```json
{
  "imageBase64": "data:image/png;base64,..."
}
```

## Project Structure

```
front/
├── app/
│   ├── page.tsx              # Main wizard page
│   ├── layout.tsx            # Root layout with providers
│   └── globals.css           # Global styles
├── components/
│   ├── WalletConnect.tsx     # Wallet connection button
│   ├── ProgressIndicator.tsx # Step progress indicator
│   ├── Step1Details.tsx      # Step 1: Details form with split layout
│   ├── Step2Art.tsx          # Step 2: Art upload/generation
│   ├── Step3Review.tsx       # Step 3: Review & mint
│   ├── AIChat.tsx            # AI chat assistant component
│   ├── ResizableSplit.tsx    # Resizable split panel component
│   └── ui/                   # UI components
│       ├── Button.tsx
│       ├── Input.tsx
│       ├── Textarea.tsx
│       ├── Card.tsx
│       ├── Select.tsx
│       └── Toast.tsx
├── hooks/
│   └── useWallet.ts          # Pera Wallet hook
├── lib/
│   ├── algorand.ts           # Algorand utilities
│   ├── validation.ts         # Zod schemas
│   └── constants.ts          # App constants
├── pages/api/
│   ├── ipfs/
│   │   └── pin.ts            # IPFS pinning endpoint
│   ├── nft/
│   │   ├── build.ts          # Build transaction endpoint
│   │   └── submit.ts         # Submit transaction endpoint
│   └── ai/
│       ├── chat.ts           # AI chat endpoint
│       ├── autofill.ts       # AI autofill proxy
│       └── generate-image.ts # AI image generation proxy
└── .env.local                # Environment variables
```

## API Endpoints

### POST `/api/ipfs/pin`

Pins image and metadata to IPFS.

**Request:** Multipart form data
- `image`: File
- `metadata`: JSON string
- `arcType`: "arc3" | "arc19"

**Response:**
```json
{
  "imageCid": "Qm...",
  "metadataCid": "Qm...",
  "sha256Bytes": "abc123..." // Only for ARC-19
}
```

### POST `/api/nft/build`

Builds unsigned NFT creation transaction.

**Request:**
```json
{
  "name": "My NFT",
  "unitName": "MYNFT",
  "description": "Description",
  "arcType": "arc3",
  "ipfsCid": "Qm...",
  "sha256Bytes": "optional for arc19",
  "creator": "ALGO_ADDRESS",
  "traits": [...]
}
```

**Response:**
```json
{
  "txnBytes": "base64_encoded_transaction"
}
```

### POST `/api/nft/submit`

Submits signed transaction to Algorand.

**Request:**
```json
{
  "signedTxn": [1, 2, 3, ...] // Uint8Array as array
}
```

**Response:**
```json
{
  "txId": "TRANSACTION_ID",
  "assetId": 123456
}
```

## Switching to MainNet

1. Update `.env.local`:
```env
NEXT_PUBLIC_ALGORAND_NETWORK=mainnet
NEXT_PUBLIC_ALGOD_SERVER=https://mainnet-api.algonode.cloud
NEXT_PUBLIC_INDEXER_SERVER=https://mainnet-idx.algonode.cloud
```

2. Restart the development server

3. **Warning**: Always test thoroughly on TestNet before deploying to MainNet!

## Development

```bash
# Development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Lint code
npm run lint
```

## Troubleshooting

### Wallet Connection Issues

- Ensure Pera Wallet Chrome extension is installed
- Make sure you're on the correct network (TestNet/MainNet)
- Try disconnecting and reconnecting

### IPFS Pinning Failures

- Verify your Pinata JWT token is correct
- Check that your Pinata account has sufficient storage
- Ensure image file size is under 10MB

### Transaction Failures

- Ensure your wallet has sufficient ALGO for transaction fees (minimum ~0.001 ALGO)
- Verify you're connected to the correct network
- Check Algorand network status if issues persist

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
