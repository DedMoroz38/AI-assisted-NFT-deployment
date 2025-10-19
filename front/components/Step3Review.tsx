'use client';

import React, {useState, useMemo} from 'react';
import Image from 'next/image';
import {AlgorandClient} from '@algorandfoundation/algokit-utils';
import {sha512_256} from 'js-sha512';
import {Sparkles, ArrowLeft, ExternalLink, Loader2} from 'lucide-react';
import {Button} from './ui/Button';
import {useToast} from './ui/Toast';
import {useWallet} from '@txnlab/use-wallet-react';
import {getExplorerUrl, getAlgodClient, createAssetURL} from '@/lib/algorand';
import {NFTDetailsFormData} from '@/lib/validation';
import algosdk from 'algosdk';
import type {TransactionSignerAccount} from '@algorandfoundation/algokit-utils/types/account';
import {Address} from 'algosdk';
import {storePrompt} from '@/lib/contractClient';
import {extractImagePromptFromLocalStorage} from '@/lib/promptExtractor';

interface Step3ReviewProps {
    nftDetails: NFTDetailsFormData;
    imageData: { file?: File; url?: string; cid: string; sha256Bytes?: string };
    onBack: () => void;
    onSuccess: (assetId: number, txId: string) => void;
}

export function Step3Review({nftDetails, imageData, onBack, onSuccess}: Step3ReviewProps) {
    const {activeAddress, activeWallet, transactionSigner, algodClient, signTransactions} = useWallet();
    const {showToast} = useToast();
    const [isProcessing, setIsProcessing] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [result, setResult] = useState<{ assetId: number; txId: string; prompt?: string } | null>(null);

    // Create signer account for AlgorandClient
    const signer = useMemo((): TransactionSignerAccount | undefined => {
        if (!activeAddress || !transactionSigner) return undefined;

        return {
            addr: Address.fromString(activeAddress),
            signer: transactionSigner,
        };
    }, [activeAddress, transactionSigner]);

    const isConnected = !!activeAddress && !!activeWallet;

    const handleDeploy = async () => {
        if (!isConnected || !activeAddress || !signer) {
            showToast('Please connect your wallet first', 'error');
            return;
        }

        setIsProcessing(true);
        showToast('Preparing NFT metadata...', 'info');

        try {
            // Extract pure CID from URL if needed
            let cleanCid = imageData.cid;
            if (cleanCid.startsWith('http://') || cleanCid.startsWith('https://')) {
                // Extract CID from URL like https://gateway.pinata.cloud/ipfs/CID
                const matches = cleanCid.match(/\/ipfs\/([a-zA-Z0-9]+)/);
                if (matches && matches[1]) {
                    cleanCid = matches[1];
                }
            } else if (cleanCid.startsWith('ipfs://')) {
                // Remove ipfs:// prefix
                cleanCid = cleanCid.replace('ipfs://', '');
            }

            // Create metadata URL (IPFS) - using ipfs:// protocol for ARC-19
            const metadataUrl = `ipfs://${cleanCid}`;
            
            console.log('Clean CID:', cleanCid);
            console.log('Metadata URL:', metadataUrl);

            // Create metadata hash using SHA-512/256
            // For ARC-3/ARC-19, we hash the metadata URL
            const metadataHash = new Uint8Array(Buffer.from(sha512_256.digest(metadataUrl)));

            showToast('Minting NFT on Algorand...', 'info');

            console.log({
                sender: activeAddress,
                signer: transactionSigner,
                total: BigInt(1), // NFT - supply of 1
                decimals: 0, // NFT - indivisible
                assetName: nftDetails.name,
                unitName: nftDetails.unitName,
                url: metadataUrl, // IPFS URL
                metadataHash: metadataHash,
                defaultFrozen: false,
                // No manager/reserve/freeze/clawback = immutable NFT
            })

            // Create NFT using AlgorandClient
            const suggestedParams = await algodClient.getTransactionParams().do()

            const createNFTResult = await algosdk.makeAssetCreateTxnWithSuggestedParamsFromObject({
                sender: activeAddress,
                total: BigInt(1), // NFT - supply of 1
                decimals: 0, // NFT - indivisible
                assetName: nftDetails.name,
                unitName: nftDetails.unitName,
                assetURL: metadataUrl, // IPFS URL
                assetMetadataHash: metadataHash,
                defaultFrozen: false,
                suggestedParams,
                // No manager/reserve/freeze/clawback = immutable NFT
            });

            const signedTxns = await signTransactions([createNFTResult])

            console.log('Signed Txn: ', signedTxns)
            
            if (!signedTxns || signedTxns.length === 0 || !signedTxns[0]) {
                throw new Error('Failed to sign transaction');
            }

            showToast('Sending transaction to network...', 'info');

            // Send the signed transaction to the network
            const txId = createNFTResult.txID();
            await algodClient.sendRawTransaction(signedTxns[0]).do();
            
            console.log('Transaction sent. TxId:', txId);
            showToast('Waiting for confirmation...', 'info');

            // Wait for transaction confirmation (up to 4 rounds)
            const confirmedTxn = await algosdk.waitForConfirmation(algodClient, txId, 4);
            
            console.log('Transaction confirmed in round', confirmedTxn.confirmedRound);

            // Get the created asset ID from the transaction
            const assetId = Number(confirmedTxn.assetIndex);

            console.log('NFT created successfully:', {assetId, txId});

            // Extract the image generation prompt from localStorage
            const imagePrompt = extractImagePromptFromLocalStorage();
            console.log('Extracted image prompt from messages', imagePrompt);

            // Store the prompt in the smart contract
            showToast('Storing prompt on-chain...', 'info');
            try {
                const storeResult = await storePrompt(
                    assetId,
                    imagePrompt,
                    activeAddress,
                    signTransactions,
                    transactionSigner
                );

                if (storeResult.success) {
                    console.log('Prompt stored successfully:', storeResult.txId);
                    showToast('Prompt stored on-chain!', 'success');
                } else {
                    console.error('Failed to store prompt:', storeResult.error);
                    showToast('Note: Failed to store prompt on-chain', 'warning');
                }
            } catch (promptError) {
                console.error('Error storing prompt:', promptError);
                // Don't fail the entire process if prompt storage fails
                showToast('Note: Failed to store prompt on-chain', 'warning');
            }

            setResult({assetId, txId, prompt: imagePrompt});
            setShowSuccess(true);
            showToast('NFT minted successfully!', 'success');
            onSuccess(assetId, txId);
        } catch (error) {
            console.error('Minting error:', error);
            const message = error instanceof Error ? error.message : 'Failed to mint NFT. Please try again.';
            showToast(message, 'error');
        } finally {
            setIsProcessing(false);
        }
    };

    if (showSuccess && result) {
        return (
            <div className="h-full flex flex-col">
                <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                    <div className="space-y-6 max-w-2xl mx-auto">
                        <div className="bg-green-900/20 border border-green-700 rounded-xl p-6 text-center">
                            <div className="mb-4 flex justify-center">
                                <Sparkles className="w-16 h-16 text-green-400"/>
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-2">Congratulations!</h3>
                            <p className="text-gray-300">Your NFT has been minted on Algorand.</p>
                        </div>

                        {/* NFT Image Preview */}
                        <div className="p-4 bg-gray-800 rounded-lg">
                            <p className="text-sm text-gray-400 mb-3">NFT Image</p>
                            <div className="relative w-full aspect-square max-w-md mx-auto rounded-lg overflow-hidden bg-gray-900">
                                {imageData.url && (
                                    <Image
                                        src={imageData.url}
                                        alt={nftDetails.name}
                                        fill
                                        className="object-contain"
                                    />
                                )}
                            </div>
                            {imageData.cid && (
                                <div className="mt-3 text-center">
                                    <button
                                        onClick={() => {
                                            const cleanCid = imageData.cid.match(/\/ipfs\/([a-zA-Z0-9]+)/)?.[1] || imageData.cid.replace('ipfs://', '');
                                            window.open(`https://gateway.pinata.cloud/ipfs/${cleanCid}`, '_blank');
                                        }}
                                        className="text-blue-400 hover:text-blue-300 text-sm inline-flex items-center gap-1"
                                    >
                                        View on IPFS
                                        <ExternalLink className="w-3 h-3"/>
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="space-y-3">
                            <div className="p-4 bg-gray-800 rounded-lg">
                                <p className="text-sm text-gray-400">Asset ID</p>
                                <p className="text-lg font-mono text-white">{result.assetId}</p>
                            </div>

                            <div className="p-4 bg-gray-800 rounded-lg">
                                <p className="text-sm text-gray-400">Transaction ID</p>
                                <p className="text-sm font-mono text-white break-all">{result.txId}</p>
                            </div>

                            <div className="p-4 bg-gray-800 rounded-lg">
                                <p className="text-sm text-gray-400">IPFS CID</p>
                                <p className="text-sm font-mono text-white break-all">
                                    {imageData.cid.match(/\/ipfs\/([a-zA-Z0-9]+)/)?.[1] || imageData.cid.replace('ipfs://', '')}
                                </p>
                            </div>

                            {result.prompt && (
                                <div className="p-4 bg-purple-900/20 border border-purple-700 rounded-lg">
                                    <p className="text-sm text-purple-400 mb-2">AI Generation Prompt</p>
                                    <p className="text-white italic">&quot;{result.prompt}&quot;</p>
                                    <p className="text-xs text-gray-500 mt-2">Stored on-chain in NFT Prompt Registry</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="p-4">
                    <div className="flex gap-3 max-w-2xl mx-auto">
                        <Button
                            variant="outline"
                            className="flex-1"
                            onClick={() => window.open(getExplorerUrl('asset', result.assetId), '_blank')}
                        >
                            View Asset
                            <ExternalLink className="ml-2 w-4 h-4"/>
                        </Button>
                        <Button
                            variant="outline"
                            className="flex-1"
                            onClick={() => window.open(getExplorerUrl('tx', result.txId), '_blank')}
                        >
                            View Transaction
                            <ExternalLink className="ml-2 w-4 h-4"/>
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col">
            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                <div className="mb-6">
                    <h2 className="text-2xl font-bold text-white mb-2">Review & Mint</h2>
                    <p className="text-sm text-gray-400">
                        Review your NFT details before minting to the blockchain.
                    </p>
                </div>

                <div className="space-y-6 max-w-2xl mx-auto">
                    {/* Image Preview */}
                    {imageData?.url && (
                        <div
                            className="relative w-full aspect-square max-w-sm mx-auto rounded-xl overflow-hidden border-2 border-gray-700 bg-gray-800">
                            <Image src={imageData.url} alt="Preview" fill className="object-contain"/>
                        </div>
                    )}

                    {/* Details */}
                    <div className="space-y-4">
                        <div className="p-4 bg-gray-800 rounded-lg">
                            <p className="text-sm text-gray-400">Name</p>
                            <p className="text-white mt-1">{nftDetails.name}</p>
                        </div>

                        <div className="p-4 bg-gray-800 rounded-lg">
                            <p className="text-sm text-gray-400">Unit Name</p>
                            <p className="text-white mt-1">{nftDetails.unitName}</p>
                        </div>

                        <div className="p-4 bg-gray-800 rounded-lg">
                            <p className="text-sm text-gray-400">Description</p>
                            <p className="text-white mt-1">{nftDetails.description}</p>
                        </div>

                        <div className="p-4 bg-gray-800 rounded-lg">
                            <p className="text-sm text-gray-400">ARC Standard</p>
                            <p className="text-white mt-1">{nftDetails.arcType.toUpperCase()}</p>
                        </div>

                        {nftDetails.traits && nftDetails.traits.length > 0 && (
                            <div className="p-4 bg-gray-800 rounded-lg">
                                <p className="text-sm text-gray-400 mb-2">Traits</p>
                                <div className="space-y-2">
                                    {nftDetails.traits.map((trait, index) => (
                                        <div key={index} className="flex justify-between">
                                            <span className="text-gray-300">{trait.trait_type}</span>
                                            <span className="font-medium text-white">{trait.value}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="p-4 bg-gray-800 rounded-lg">
                            <p className="text-sm text-gray-400">IPFS CID</p>
                            <p className="text-sm font-mono text-white break-all mt-1">{imageData.cid}</p>
                        </div>

                        {/* Warning */}
                        {!isConnected && (
                            <div className="p-4 bg-yellow-900/20 border border-yellow-700 rounded-lg">
                                <p className="text-yellow-500 text-sm">
                                    Please connect your Pera Wallet before minting.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Action Buttons */}
            <div className="p-4">
                <div className="flex justify-between gap-3 max-w-2xl mx-auto">
                    <Button variant="outline" size="lg" onClick={onBack} disabled={isProcessing}>
                        <ArrowLeft className="mr-2 w-5 h-5"/>
                        Back
                    </Button>
                    <Button
                        variant="primary"
                        size="lg"
                        onClick={handleDeploy}
                        isLoading={isProcessing}
                        disabled={!isConnected || isProcessing}
                    >
                        {isProcessing ? (
                            <>
                                Minting...
                            </>
                        ) : (
                            'Mint NFT'
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}
