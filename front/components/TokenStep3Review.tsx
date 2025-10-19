'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import { AlgorandClient } from '@algorandfoundation/algokit-utils';
import { Sparkles, ArrowLeft, ExternalLink, AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';
import { useWallet } from '@txnlab/use-wallet-react';
import { getExplorerUrl, getAlgodClient, createAssetURL } from '@/lib/algorand';
import { TokenDetailsFormData } from '@/lib/validation';
import type { TransactionSignerAccount } from '@algorandfoundation/algokit-utils/types/account';
import { Address } from 'algosdk';

interface TokenStep3ReviewProps {
  tokenDetails: TokenDetailsFormData;
  logoData: { file?: File; url?: string; cid?: string } | null;
  onBack: () => void;
  onSuccess: (assetId: number, txId: string) => void;
}

export function TokenStep3Review({ tokenDetails, logoData, onBack, onSuccess }: TokenStep3ReviewProps) {
  const { showToast } = useToast();
  const { activeAddress, activeWallet, transactionSigner } = useWallet();
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [result, setResult] = useState<{ assetId: number; txId: string } | null>(null);

  const actualSupply = tokenDetails.totalSupply * Math.pow(10, tokenDetails.decimals);

  // Create signer account for AlgorandClient
  const signer = useMemo((): TransactionSignerAccount | undefined => {
    if (!activeAddress || !transactionSigner) return undefined;
    
    return {
      addr: Address.fromString(activeAddress),
      signer: transactionSigner,
    };
  }, [activeAddress, transactionSigner]);

  // Initialize Algorand client
  const algorandClient = useMemo(() => {
    const algodClient = getAlgodClient();
    return AlgorandClient.fromClients({ algod: algodClient });
  }, []);

  const isConnected = !!activeAddress && !!activeWallet;

  const handleDeploy = async () => {
    if (!isConnected || !activeAddress || !signer) {
      showToast('Please connect your wallet first', 'error');
      return;
    }

    setIsProcessing(true);
    showToast('Preparing token deployment...', 'info');

    try {
      // Calculate base units (total supply with decimals)
      const totalInBaseUnits = BigInt(Math.floor(tokenDetails.totalSupply * Math.pow(10, tokenDetails.decimals)));

      // Create asset URL (IPFS if logo exists)
      let assetUrl = tokenDetails.url || '';
      if (logoData?.cid) {
        assetUrl = createAssetURL(logoData.cid, true); // ipfs://CID
      }

      showToast('Creating token on Algorand...', 'info');

      // Create token using AlgorandClient
      const createTokenResult = await algorandClient.send.assetCreate({
        sender: activeAddress,
        signer: signer,
        total: totalInBaseUnits,
        decimals: tokenDetails.decimals,
        assetName: tokenDetails.name,
        unitName: tokenDetails.unitName,
        url: assetUrl || undefined,
        defaultFrozen: tokenDetails.defaultFrozen || false,
        manager: tokenDetails.managerAddress || undefined,
        reserve: tokenDetails.reserveAddress || undefined,
        freeze: tokenDetails.freezeAddress || undefined,
        clawback: tokenDetails.clawbackAddress || undefined,
      });

      const assetId = Number(createTokenResult.assetId);
      const txId = createTokenResult.txIds[0];

      console.log('Token created successfully:', { assetId, txId });

      setResult({ assetId, txId });
      setShowSuccess(true);
      showToast('Token deployed successfully!', 'success');
      onSuccess(assetId, txId);
    } catch (error) {
      console.error('Deployment error:', error);
      const message = error instanceof Error ? error.message : 'Failed to deploy token. Please try again.';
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
                <Sparkles className="w-16 h-16 text-green-400" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">Congratulations!</h3>
              <p className="text-gray-300">Your token has been deployed on Algorand.</p>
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
              <ExternalLink className="ml-2 w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => window.open(getExplorerUrl('tx', result.txId), '_blank')}
            >
              View Transaction
              <ExternalLink className="ml-2 w-4 h-4" />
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
          <h2 className="text-2xl font-bold text-white mb-2">Review & Deploy</h2>
          <p className="text-sm text-gray-400">
            Review your token details before deploying to the blockchain.
          </p>
        </div>

        <div className="space-y-6 max-w-2xl mx-auto">
          {/* Logo Preview */}
          {logoData?.url && (
            <div className="relative w-32 h-32 mx-auto rounded-xl overflow-hidden border-2 border-gray-700 bg-gray-800">
              <Image src={logoData.url} alt="Logo" fill className="object-contain" />
            </div>
          )}

          {/* Details */}
          <div className="space-y-4">
          <div className="p-4 bg-gray-800 rounded-lg">
            <p className="text-sm text-gray-400">Token Name</p>
            <p className="text-white mt-1">{tokenDetails.name}</p>
          </div>

          <div className="p-4 bg-gray-800 rounded-lg">
            <p className="text-sm text-gray-400">Unit Name</p>
            <p className="text-white mt-1">{tokenDetails.unitName}</p>
          </div>

          <div className="p-4 bg-gray-800 rounded-lg">
            <p className="text-sm text-gray-400">Total Supply</p>
            <p className="text-white mt-1">{tokenDetails.totalSupply.toLocaleString('en-US')}</p>
          </div>

          <div className="p-4 bg-gray-800 rounded-lg">
            <p className="text-sm text-gray-400">Decimals</p>
            <p className="text-white mt-1">{tokenDetails.decimals}</p>
          </div>

          <div className="p-4 bg-gray-800 rounded-lg">
            <p className="text-sm text-gray-400">Base Units</p>
            <p className="text-sm font-mono text-white mt-1">{actualSupply.toLocaleString('en-US')}</p>
            <p className="text-xs text-gray-500 mt-1">Total supply × 10^{tokenDetails.decimals}</p>
          </div>

          {tokenDetails.description && (
            <div className="p-4 bg-gray-800 rounded-lg">
              <p className="text-sm text-gray-400">Description</p>
              <p className="text-white mt-1">{tokenDetails.description}</p>
            </div>
          )}

          {tokenDetails.url && (
            <div className="p-4 bg-gray-800 rounded-lg">
              <p className="text-sm text-gray-400">URL</p>
              <p className="text-sm text-white break-all mt-1">{tokenDetails.url}</p>
            </div>
          )}

          {logoData?.cid && (
            <div className="p-4 bg-gray-800 rounded-lg">
              <p className="text-sm text-gray-400">Logo IPFS CID</p>
              <p className="text-sm font-mono text-white break-all mt-1">{logoData.cid}</p>
            </div>
          )}

          {(tokenDetails.managerAddress || tokenDetails.reserveAddress || tokenDetails.freezeAddress || tokenDetails.clawbackAddress) && (
            <div className="p-4 bg-gray-800 rounded-lg">
              <p className="text-sm text-gray-400 mb-2">Management Addresses</p>
              <div className="space-y-2 text-sm">
                {tokenDetails.managerAddress && (
                  <div>
                    <span className="text-gray-400">Manager: </span>
                    <span className="font-mono text-xs break-all text-white">{tokenDetails.managerAddress}</span>
                  </div>
                )}
                {tokenDetails.reserveAddress && (
                  <div>
                    <span className="text-gray-400">Reserve: </span>
                    <span className="font-mono text-xs break-all text-white">{tokenDetails.reserveAddress}</span>
                  </div>
                )}
                {tokenDetails.freezeAddress && (
                  <div>
                    <span className="text-gray-400">Freeze: </span>
                    <span className="font-mono text-xs break-all text-white">{tokenDetails.freezeAddress}</span>
                  </div>
                )}
                {tokenDetails.clawbackAddress && (
                  <div>
                    <span className="text-gray-400">Clawback: </span>
                    <span className="font-mono text-xs break-all text-white">{tokenDetails.clawbackAddress}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {tokenDetails.defaultFrozen && (
            <div className="p-4 bg-yellow-900/20 border border-yellow-700 rounded-lg">
              <p className="text-yellow-500 text-sm flex items-center">
                <AlertTriangle className="w-4 h-4 mr-2" />
                Default Frozen: Token transfers will be frozen by default
              </p>
            </div>
          )}

          {/* Warning */}
          {!isConnected && (
            <div className="p-4 bg-yellow-900/20 border border-yellow-700 rounded-lg">
              <p className="text-yellow-500 text-sm">
                Please connect your Wallet before deploying.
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
            <ArrowLeft className="mr-2 w-5 h-5" />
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
                <Loader2 className="mr-2 w-5 h-5 animate-spin" />
                Deploying...
              </>
            ) : (
              'Deploy Token'
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
