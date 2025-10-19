import algosdk from 'algosdk';
import { getAlgodClient } from './algorand';
import contractSpec from './NFTPromptRegistry.arc56.json';

// NFT Prompt Registry Contract on TestNet
const APP_ID = 748019417;

/**
 * Get the AI prompt associated with an NFT asset ID from the smart contract
 * This uses direct ABI method call via the user's connected wallet
 */
export async function getPromptByAssetId(
  assetId: number,
  senderAddress: string,
  signTransactions: (txns: algosdk.Transaction[]) => Promise<Uint8Array[]>,
transactionSigner
): Promise<{
  success: boolean;
  prompt?: string;
  error?: string;
}> {
  try {
    const algodClient = getAlgodClient();

    // Create ABI contract instance
    const contract = new algosdk.ABIContract(contractSpec);

    // Get the get_prompt method
    const getPromptMethod = contract.getMethodByName('get_prompt');

    // Get suggested params
    const suggestedParams = await algodClient.getTransactionParams().do();

    // Create ABI method call transaction
    const atc = new algosdk.AtomicTransactionComposer();

    atc.addMethodCall({
      appID: APP_ID,
      method: getPromptMethod,
      methodArgs: [assetId],
      sender: senderAddress,
      suggestedParams,
      signer: transactionSigner,
    });

    // Execute the transaction
    const result = await atc.execute(algodClient, 4);

    // Get the return value
    const returnValue = result.methodResults[0].returnValue;
    const prompt = returnValue as string;

    return {
      success: true,
      prompt: prompt || 'No prompt stored yet'
    };
  } catch (error) {
    console.error('Error fetching prompt:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch prompt from contract'
    };
  }
}

/**
 * Store a prompt for an NFT asset ID (requires wallet signature)
 */
export async function storePrompt(
  assetId: number,
  prompt: string,
  senderAddress: string,
  signTransactions: (txns: algosdk.Transaction[]) => Promise<Uint8Array[]>,
  signer: any
): Promise<{
  success: boolean;
  txId?: string;
  error?: string;
}> {
  try {
    const algodClient = getAlgodClient();

    // Create ABI contract instance
    const contract = new algosdk.ABIContract(contractSpec);

    // Get the store_prompt method
    const storePromptMethod = contract.getMethodByName('store_prompt');

    // Get suggested params
    const suggestedParams = await algodClient.getTransactionParams().do();

    // Create ABI method call transaction
    const atc = new algosdk.AtomicTransactionComposer();

    atc.addMethodCall({
      appID: APP_ID,
      method: storePromptMethod,
      methodArgs: [assetId, prompt],
      sender: senderAddress,
      suggestedParams,
      signer
    });

    // Execute the transaction
    const result = await atc.execute(algodClient, 4);

    return {
      success: true,
      txId: result.txIDs[0]
    };
  } catch (error) {
    console.error('Error storing prompt:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to store prompt'
    };
  }
}

/**
 * Get contract information
 */
export async function getContractInfo(): Promise<{
  success: boolean;
  appId?: number;
  creator?: string;
  error?: string;
}> {
  try {
    const algodClient = getAlgodClient();
    const appInfo = await algodClient.getApplicationByID(APP_ID).do();

    return {
      success: true,
      appId: APP_ID,
      creator: appInfo.params.creator
    };
  } catch (error) {
    console.error('Error fetching contract info:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch contract info'
    };
  }
}
