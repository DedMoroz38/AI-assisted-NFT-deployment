export const ALGORAND_NETWORK = process.env.NEXT_PUBLIC_ALGORAND_NETWORK || 'testnet';
export const ALGOD_SERVER = process.env.NEXT_PUBLIC_ALGOD_SERVER || 'https://testnet-api.algonode.cloud';
export const ALGOD_PORT = process.env.NEXT_PUBLIC_ALGOD_PORT || '443';
export const INDEXER_SERVER = process.env.NEXT_PUBLIC_INDEXER_SERVER || 'https://testnet-idx.algonode.cloud';
export const INDEXER_PORT = process.env.NEXT_PUBLIC_INDEXER_PORT || '443';
export const PINATA_GATEWAY = process.env.NEXT_PUBLIC_PINATA_GATEWAY || 'gateway.pinata.cloud';

export const ARC_TYPES = {
  ARC3: 'arc3',
  ARC19: 'arc19',
} as const;

export type ARCType = typeof ARC_TYPES[keyof typeof ARC_TYPES];

export const EXPLORER_URLS = {
  testnet: {
    asset: (assetId: number) => `https://testnet.algoexplorer.io/asset/${assetId}`,
    tx: (txId: string) => `https://testnet.algoexplorer.io/tx/${txId}`,
  },
  mainnet: {
    asset: (assetId: number) => `https://algoexplorer.io/asset/${assetId}`,
    tx: (txId: string) => `https://algoexplorer.io/tx/${txId}`,
  },
};

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
export const MAX_UNIT_NAME_LENGTH = 8;

// Asset types
export const ASSET_TYPES = {
  NFT: 'nft',
  TOKEN: 'token',
} as const;

export type AssetType = typeof ASSET_TYPES[keyof typeof ASSET_TYPES];

// Token-specific constants
export const MAX_TOKEN_SUPPLY = '18446744073709551615'; // 2^64 - 1 as string
export const MAX_DECIMALS = 19;
export const DEFAULT_DECIMALS = 6;
