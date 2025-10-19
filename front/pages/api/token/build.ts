import type { NextApiRequest, NextApiResponse } from 'next';
import algosdk from 'algosdk';
import { getAlgodClient } from '@/lib/algorand';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  console.log(req.body)
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const {
      name,
      unitName,
      totalSupply,
      decimals,
      description,
      url,
      logoIpfsCid,
      creator,
      managerAddress,
      reserveAddress,
      freezeAddress,
      clawbackAddress,
      defaultFrozen,
    } = req.body;


    console.log('[Token Build] Request body:', req.body);
    
    // Validate required fields
    if (!name || !unitName || !totalSupply || decimals === undefined || !creator) {
      console.error('[Token Build] Missing required fields:', { name, unitName, totalSupply, decimals, creator });
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Validate Algorand addresses
    if (!algosdk.isValidAddress(creator)) {
      console.error('[Token Build] Invalid creator address:', creator);
      return res.status(400).json({ 
        error: 'Invalid creator address',
        details: `Received address: ${creator}. Please ensure your wallet is properly connected.`
      });
    }

    if (managerAddress && !algosdk.isValidAddress(managerAddress)) {
      return res.status(400).json({ error: 'Invalid manager address' });
    }

    if (reserveAddress && !algosdk.isValidAddress(reserveAddress)) {
      return res.status(400).json({ error: 'Invalid reserve address' });
    }

    if (freezeAddress && !algosdk.isValidAddress(freezeAddress)) {
      return res.status(400).json({ error: 'Invalid freeze address' });
    }

    if (clawbackAddress && !algosdk.isValidAddress(clawbackAddress)) {
      return res.status(400).json({ error: 'Invalid clawback address' });
    }

    // Get Algod client
    const algodClient = getAlgodClient();

    // Get suggested transaction parameters
    const suggestedParams = await algodClient.getTransactionParams().do();

    // Calculate total supply in base units
    const total = Math.floor(totalSupply * Math.pow(10, decimals));

    // Build asset URL (prefer explicit URL, fallback to IPFS logo)
    let assetURL = url || '';
    if (!assetURL && logoIpfsCid) {
      assetURL = `ipfs://${logoIpfsCid}`;
    }

    // Build asset creation transaction
    const txn = algosdk.makeAssetCreateTxnWithSuggestedParamsFromObject({
      sender: creator,
      suggestedParams,
      defaultFrozen: defaultFrozen || false,
      unitName,
      assetName: name,
      manager: managerAddress || undefined,
      reserve: reserveAddress || undefined,
      freeze: freezeAddress || undefined,
      clawback: clawbackAddress || undefined,
      assetURL: assetURL || undefined,
      total,
      decimals,
      note: new Uint8Array(
        Buffer.from(
          `Created with Algorand Asset Deployer - Token${description ? ': ' + description.substring(0, 50) : ''}`
        )
      ),
    });

    // Encode transaction to base64
    const txnBytes = Buffer.from(txn.toByte()).toString('base64');

    return res.status(200).json({ txnBytes });
  } catch (error) {
    console.error('Transaction building error:', error);
    const message = error instanceof Error ? error.message : 'Failed to build transaction';
    return res.status(500).json({ error: message });
  }
}
