import type { NextApiRequest, NextApiResponse } from 'next';
import algosdk, {AssetConfigurationTransactionParams, CommonTransactionParams} from 'algosdk';
import { getAlgodClient, createAssetURL, sha256ToUint8Array } from '@/lib/algorand';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { name, unitName, arcType, ipfsCid, sha256Bytes, creator } = req.body;

    // Validate required fields
    if (!name || !unitName || !ipfsCid || !creator) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Get Algod client
    const algodClient = getAlgodClient();

    // Get suggested transaction parameters
    const suggestedParams = await algodClient.getTransactionParams().do();

    // Create asset URL
    const assetURL = createAssetURL(ipfsCid);

    // Prepare asset metadata hash (for ARC-19)
    let assetMetadataHash: Uint8Array | undefined;
    if (arcType === 'arc19' && sha256Bytes) {
      assetMetadataHash = sha256ToUint8Array(sha256Bytes);
    }

      const testTransactoin  = algosdk.makeAssetCreateTxnWithSuggestedParamsFromObject({
          sender: "HRIXQRAIMCBJCMIL3CDXK7UQMVCRHJHEAWUNOM7JJIGKBB3L2KPL3UQQDI",                          // wallet address that will sign
          suggestedParams,                               // from algod.getTransactionParams()
          total: 1,
          decimals: 0,
          assetURL: assetURL,        // CID of metadata.json, not the image
          assetMetadataHash,
          // (optional but nice-to-have)
          assetName: name,
          unitName: unitName,
          // manager/reserve/freeze/clawback omitted => no admin keys (immutable)
      });

    // Build asset creation transaction
    // const txn = algosdk.makeAssetCreateTxnWithSuggestedParamsFromObject({
    //   sender: creator,
    //   suggestedParams,
    //   defaultFrozen: false,
    //   unitName,
    //   assetName: name,
    //   manager: creator,
    //   reserve: creator,
    //   freeze: creator,
    //   clawback: creator,
    //   assetURL,
    //   assetMetadataHash,
    //   total: 1, // NFT - only 1 unit
    //   decimals: 0, // NFT - no decimals
    //   note: new Uint8Array(Buffer.from(`Created with Algorand NFT Deployer - ${arcType.toUpperCase()}`)),
    // });

    // Encode transaction to base64
    const txnBytes = Buffer.from(testTransactoin.toByte()).toString('base64');

    return res.status(200).json({ txnBytes });
  } catch (error) {
    console.error('Transaction building error:', error);
    const message = error instanceof Error ? error.message : 'Failed to build transaction';
    return res.status(500).json({ error: message });
  }
}
