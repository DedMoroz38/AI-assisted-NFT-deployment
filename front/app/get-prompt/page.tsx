'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWallet } from '@txnlab/use-wallet-react';
import { Search, ArrowLeft, ExternalLink, AlertCircle, CheckCircle, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { WalletConnect } from '@/components/WalletConnect';
import { getPromptByAssetId } from '@/lib/contractClient';

export default function GetPromptPage() {
  const router = useRouter();
  const { activeAddress, signTransactions, transactionSigner } = useWallet();
  const [assetId, setAssetId] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    prompt?: string;
    error?: string;
  } | null>(null);

  const handleSearch = async () => {
    if (!activeAddress) {
      setResult({
        success: false,
        error: 'Please connect your wallet first'
      });
      return;
    }

    if (!assetId.trim()) {
      setResult({
        success: false,
        error: 'Please enter an asset ID'
      });
      return;
    }

    const numericAssetId = parseInt(assetId.trim(), 10);
    if (isNaN(numericAssetId) || numericAssetId < 0) {
      setResult({
        success: false,
        error: 'Please enter a valid positive number'
      });
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const response = await getPromptByAssetId(
        numericAssetId,
        activeAddress,
        signTransactions,
        transactionSigner
      );
      setResult(response);
    } catch (error) {
      setResult({
        success: false,
        error: error instanceof Error ? error.message : 'An unexpected error occurred'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && activeAddress) {
      handleSearch();
    }
  };

  const viewOnExplorer = () => {
    if (assetId.trim()) {
      const numericAssetId = parseInt(assetId.trim(), 10);
      if (!isNaN(numericAssetId)) {
        window.open(`https://testnet.algoexplorer.io/asset/${numericAssetId}`, '_blank');
      }
    }
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Button>
          <WalletConnect />
        </div>
      </header>

      <main className="container mx-auto px-4 py-12 max-w-3xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-3">Get NFT Prompt</h1>
          <p className="text-gray-400">
            Retrieve the AI generation prompt for any NFT by its Asset ID
          </p>
        </div>

        {!activeAddress && (
          <Card className="mb-6 border-yellow-500/50 bg-yellow-500/10">
            <CardContent className="p-6">
              <div className="flex items-start gap-3">
                <Wallet className="w-6 h-6 text-yellow-400 flex-shrink-0 mt-1" />
                <div>
                  <h3 className="text-lg font-semibold text-yellow-400 mb-1">Wallet Required</h3>
                  <p className="text-gray-300">
                    Please connect your wallet to query the smart contract. This is a read-only operation
                    and won't cost any ALGO, but requires wallet connection for authentication.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="space-y-4">
              <div>
                <label htmlFor="assetId" className="block text-sm font-medium text-gray-300 mb-2">
                  NFT Asset ID
                </label>
                <div className="flex gap-2">
                  <Input
                    id="assetId"
                    type="text"
                    placeholder="Enter asset ID (e.g., 123456)"
                    value={assetId}
                    onChange={(e) => setAssetId(e.target.value)}
                    onKeyPress={handleKeyPress}
                    className="flex-1"
                    disabled={loading || !activeAddress}
                  />
                  <Button
                    variant="primary"
                    onClick={handleSearch}
                    disabled={loading || !assetId.trim() || !activeAddress}
                    className="flex items-center gap-2"
                  >
                    {loading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Searching...
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4" />
                        Search
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {assetId.trim() && !isNaN(parseInt(assetId.trim(), 10)) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={viewOnExplorer}
                  className="flex items-center gap-2 text-blue-400 hover:text-blue-300"
                >
                  <ExternalLink className="w-4 h-4" />
                  View Asset on AlgoExplorer
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {result && (
          <Card className={result.success ? 'border-green-500' : 'border-red-500'}>
            <CardContent className="p-6">
              {result.success && result.prompt ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-1" />
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-green-400 mb-2">Prompt Found!</h3>
                      <div className="bg-gray-900 rounded-lg p-4 border border-gray-700">
                        <p className="text-gray-200 whitespace-pre-wrap break-words">
                          {result.prompt}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-6 h-6 text-red-400 flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="text-lg font-semibold text-red-400 mb-1">Error</h3>
                    <p className="text-gray-300">{result.error || 'Failed to retrieve prompt'}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="mt-8 p-6 bg-gray-900/50 rounded-lg border border-gray-800">
          <h3 className="text-sm font-semibold text-gray-300 mb-2">How it works</h3>
          <ul className="text-sm text-gray-400 space-y-2">
            <li className="flex items-start gap-2">
              <span className="text-purple-400 mt-1">•</span>
              <span>Connect your Algorand wallet (Pera, Defly, etc.)</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-400 mt-1">•</span>
              <span>Enter the Asset ID of an NFT created with this platform</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-400 mt-1">•</span>
              <span>The system queries the NFTPromptRegistry smart contract on TestNet using an ABI call</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-400 mt-1">•</span>
              <span>The AI generation prompt used to create the NFT artwork is retrieved directly from the blockchain</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-400 mt-1">•</span>
              <span>This is a read-only operation - no transaction fees required</span>
            </li>
          </ul>
          <div className="mt-4 pt-4 border-t border-gray-800">
            <p className="text-xs text-gray-500">
              Contract App ID: 748019417 on Algorand TestNet
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Using direct ABI method calls via AtomicTransactionComposer
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
