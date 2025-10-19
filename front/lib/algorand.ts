import algosdk from 'algosdk';
import { ALGOD_SERVER, ALGOD_PORT, ALGORAND_NETWORK, EXPLORER_URLS } from './constants';

export function getAlgodClient() {
  const token = '';
  const server = "https://testnet-api.algonode.cloud";
  const port = "";

  return new algosdk.Algodv2(token, server, port);
}

export function getExplorerUrl(type: 'asset' | 'tx', id: string | number) {
  const network = ALGORAND_NETWORK as 'testnet' | 'mainnet';
  if (type === 'asset') {
    return EXPLORER_URLS[network].asset(Number(id));
  }
  return EXPLORER_URLS[network].tx(String(id));
}

export function formatAddress(address: string, chars = 6): string {
  if (!address) return '';
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

export async function waitForConfirmation(
  algodClient: algosdk.Algodv2,
  txId: string,
  timeout: number = 5
): Promise<algosdk.modelsv2.PendingTransactionResponse> {
  if (!txId) {
    throw new Error('Transaction ID is required');
  }

  const status = await algodClient.status().do();
  const startRound = Number(status.lastRound);
  let currentRound = startRound;

  while (currentRound < startRound + timeout) {
    const pendingInfo = await algodClient.pendingTransactionInformation(txId).do();

    if (pendingInfo.confirmedRound !== undefined && pendingInfo.confirmedRound !== null && Number(pendingInfo.confirmedRound) > 0) {
      return pendingInfo;
    }

    if (pendingInfo.poolError) {
      throw new Error(`Transaction error: ${pendingInfo.poolError}`);
    }

    currentRound++;
    await algodClient.statusAfterBlock(currentRound).do();
  }

  throw new Error(`Transaction not confirmed after ${timeout} rounds`);
}

export function createAssetURL(cid: string, useIPFSProtocol = true): string {
  if (useIPFSProtocol) {
    return `ipfs://${cid}`;
  }
  return `https://ipfs.io/ipfs/${cid}`;
}

export function sha256ToUint8Array(sha256Hex: string): Uint8Array {
  const bytes = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    bytes[i] = parseInt(sha256Hex.substr(i * 2, 2), 16);
  }
  return bytes;
}
