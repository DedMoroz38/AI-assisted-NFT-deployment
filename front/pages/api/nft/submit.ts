import type { NextApiRequest, NextApiResponse } from 'next';
import { getAlgodClient, waitForConfirmation } from '@/lib/algorand';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { signedTxn } = req.body;

    if (!signedTxn || !Array.isArray(signedTxn)) {
      return res.status(400).json({ error: 'Invalid signed transaction' });
    }

    // Convert array back to Uint8Array
    const signedTxnBytes = new Uint8Array(signedTxn);

    // Get Algod client
    const algodClient = getAlgodClient();

    // Send transaction
    const { txId } = await algodClient.sendRawTransaction(signedTxnBytes).do();

    // Wait for confirmation
    const confirmedTxn = await waitForConfirmation(algodClient, txId, 5);

    // Extract asset ID from confirmed transaction
    const assetId = confirmedTxn['asset-index'];

    if (!assetId) {
      throw new Error('Asset ID not found in confirmed transaction');
    }

    return res.status(200).json({
      txId,
      assetId,
    });
  } catch (error) {
    console.error('Transaction submission error:', error);
    const message = error instanceof Error ? error.message : 'Failed to submit transaction';
    return res.status(500).json({ error: message });
  }
}
