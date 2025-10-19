'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Sparkles, ArrowLeft, ExternalLink } from 'lucide-react';
import { Button } from './ui/Button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/Card';
import { useToast } from './ui/Toast';
import { useWallet } from '@txnlab/use-wallet-react';
import { getExplorerUrl } from '@/lib/algorand';

interface ReviewField {
  label: string;
  value: string | number | React.ReactNode;
  fullWidth?: boolean;
}

interface ReviewStepProps {
  title: string;
  description: string;
  imageData?: { url?: string } | null;
  fields: ReviewField[];
  onBack: () => void;
  onSuccess: (assetId: number, txId: string) => void;
  buildTransaction: (accountAddress: string) => Promise<{ txnBytes: string }>;
  submitTransaction: (signedTxn: number[]) => Promise<{ assetId: number; txId: string }>;
  actionButtonText?: string;
  actionButtonLoadingText?: string;
  successTitle?: string;
  successDescription?: string;
  imageSize?: 'small' | 'medium' | 'large';
}

export function ReviewStep({
  title,
  description,
  imageData,
  fields,
  onBack,
  onSuccess,
  buildTransaction,
  submitTransaction,
  actionButtonText = 'Deploy',
  actionButtonLoadingText = 'Deploying...',
  successTitle = 'Deployed Successfully!',
  successDescription = 'Your asset has been deployed to the Algorand blockchain.',
  imageSize = 'medium',
}: ReviewStepProps) {
  const { showToast } = useToast();
  const { activeAddress, activeWallet, signTransactions } = useWallet();
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [result, setResult] = useState<{ assetId: number; txId: string } | null>(null);

  const isConnected = !!activeAddress && !!activeWallet;

  const handleDeploy = async () => {
    if (!isConnected || !activeAddress) {
      showToast('Please connect your wallet first', 'error');
      return;
    }

    setIsProcessing(true);
    try {
      // Step 1: Build transaction
      const { txnBytes } = await buildTransaction(activeAddress);

      // Step 2: Sign transaction with wallet
      const txnBytesArray = new Uint8Array(Buffer.from(txnBytes, 'base64'));
      const signedTxn = await signTransactions([txnBytesArray]);
      console.log('signedTxn 1: ', signedTxn);

      if (!signedTxn || signedTxn.length === 0 || !signedTxn[0]) {
        throw new Error('Transaction signing was cancelled');
      }

      // Step 3: Submit signed transaction
      const deployResult = await submitTransaction(Array.from(signedTxn[0]));
      
      setResult(deployResult);
      setShowSuccess(true);
      showToast('Deployed successfully!', 'success');
      onSuccess(deployResult.assetId, deployResult.txId);
    } catch (error) {
      console.error('Deployment error:', error);
      const message = error instanceof Error ? error.message : 'Failed to deploy. Please try again.';
      showToast(message, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const imageSizeClass = {
    small: 'w-32 h-32',
    medium: 'w-64 h-64',
    large: 'w-full aspect-square max-w-sm',
  }[imageSize];

  if (showSuccess && result) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{successTitle}</CardTitle>
          <CardDescription>{successDescription}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="bg-green-900/20 border border-green-700 rounded-xl p-6 text-center">
              <div className="mb-4 flex justify-center">
                <Sparkles className="w-16 h-16 text-green-400" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">Congratulations!</h3>
              <p className="text-gray-300">Your asset has been deployed on Algorand.</p>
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

            <div className="flex gap-3">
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
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Image Preview */}
          {imageData?.url && (
            <div className={`relative ${imageSizeClass} mx-auto rounded-xl overflow-hidden border-2 border-gray-700 bg-gray-800`}>
              <Image src={imageData.url} alt="Preview" fill className="object-contain" />
            </div>
          )}

          {/* Details */}
          <div className="space-y-4">
            {fields.map((field, index) => (
              <div
                key={index}
                className={`p-4 bg-gray-800 rounded-lg ${field.fullWidth ? 'col-span-2' : ''}`}
              >
                <p className="text-sm text-gray-400">{field.label}</p>
                <div className="text-white mt-1">
                  {typeof field.value === 'string' || typeof field.value === 'number' ? (
                    <p className={typeof field.value === 'number' || field.label.toLowerCase().includes('id') || field.label.toLowerCase().includes('cid') ? 'font-mono' : ''}>
                      {field.value}
                    </p>
                  ) : (
                    field.value
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Warning */}
          {!isConnected && (
            <div className="p-4 bg-yellow-900/20 border border-yellow-700 rounded-lg">
              <p className="text-yellow-500 text-sm">
                Please connect your Wallet before deploying.
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-between gap-3 pt-4">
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
              {isProcessing ? actionButtonLoadingText : actionButtonText}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

