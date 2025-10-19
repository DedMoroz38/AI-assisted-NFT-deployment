import type { NextApiRequest, NextApiResponse } from 'next';
import algosdk from 'algosdk';
import { getAlgodClient } from '@/lib/algorand';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { signedTxn } = req.body;

    if (!signedTxn || !Array.isArray(signedTxn)) {
      return res.status(400).json({ error: 'Invalid signed transaction' });
    }

    // Get Algod client
    const algodClient = getAlgodClient();

    // Convert array back to Uint8Array
    const signedTxnUint8 = new Uint8Array(signedTxn);

    // Submit transaction
    const { txId } = await algodClient.sendRawTransaction(signedTxnUint8).do();

    // Wait for confirmation
    const confirmedTxn = await algosdk.waitForConfirmation(algodClient, txId, 4);

    // Extract asset ID from transaction
    const assetId = confirmedTxn['asset-index'];

    if (!assetId) {
      throw new Error('Asset ID not found in confirmed transaction');
    }

    return res.status(200).json({
      txId,
      assetId,
      confirmedRound: confirmedTxn['confirmed-round'],
    });
  } catch (error) {
    console.error('Transaction submission error:', error);
    const message = error instanceof Error ? error.message : 'Failed to submit transaction';
    return res.status(500).json({ error: message });
  }
}
