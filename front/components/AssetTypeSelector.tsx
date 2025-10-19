'use client';

import React from 'react';
import { Palette, Coins, Check, ArrowRight, Search } from 'lucide-react';
import { Button } from './ui/Button';
import { Card, CardContent } from './ui/Card';

interface AssetTypeSelectorProps {
  onSelectNFT: () => void;
  onSelectToken: () => void;
  onSelectGetPrompt: () => void;
}

export function AssetTypeSelector({ onSelectNFT, onSelectToken, onSelectGetPrompt }: AssetTypeSelectorProps) {
  return (
    <div className="min-h-[calc(100vh-80px)] flex items-center justify-center bg-black py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">
            Algorand Asset Deployer
          </h1>
          <p className="text-base text-gray-400">
            Deploy NFTs and Tokens on Algorand with AI assistance
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto mb-6">
          {/* NFT Option */}
          <Card className="hover:border-blue-500 transition-all cursor-pointer group">
            <CardContent className="p-6 text-center">
              <div className="mb-3 flex justify-center">
                <Palette className="w-12 h-12 text-blue-400" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Deploy NFT</h2>
              <p className="text-gray-400 mb-4 text-sm">
                Create unique digital collectibles with ARC-3 or ARC-19 standards.
                Perfect for art, music, and one-of-a-kind assets.
              </p>
              <ul className="text-xs text-gray-400 mb-4 space-y-1.5 text-left">
                <li className="flex items-start">
                  <Check className="text-blue-400 mr-1.5 w-4 h-4 flex-shrink-0" />
                  <span>Upload or generate artwork with AI</span>
                </li>
                <li className="flex items-start">
                  <Check className="text-blue-400 mr-1.5 w-4 h-4 flex-shrink-0" />
                  <span>Add custom traits and metadata</span>
                </li>
                <li className="flex items-start">
                  <Check className="text-blue-400 mr-1.5 w-4 h-4 flex-shrink-0" />
                  <span>IPFS storage included</span>
                </li>
              </ul>
              <Button
                variant="primary"
                size="md"
                onClick={onSelectNFT}
                className="w-full group-hover:bg-blue-600"
              >
                Create NFT
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </CardContent>
          </Card>

          {/* Token Option */}
          <Card className="hover:border-green-500 transition-all cursor-pointer group">
            <CardContent className="p-6 text-center">
              <div className="mb-3 flex justify-center">
                <Coins className="w-12 h-12 text-green-400" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Deploy Token</h2>
              <p className="text-gray-400 mb-4 text-sm">
                Launch fungible tokens for currencies, rewards, or utility.
                Full control over supply, decimals, and management.
              </p>
              <ul className="text-xs text-gray-400 mb-4 space-y-1.5 text-left">
                <li className="flex items-start">
                  <Check className="text-green-400 mr-1.5 w-4 h-4 flex-shrink-0" />
                  <span>Custom supply and decimals</span>
                </li>
                <li className="flex items-start">
                  <Check className="text-green-400 mr-1.5 w-4 h-4 flex-shrink-0" />
                  <span>Optional logo with AI generation</span>
                </li>
                <li className="flex items-start">
                  <Check className="text-green-400 mr-1.5 w-4 h-4 flex-shrink-0" />
                  <span>Configure management addresses</span>
                </li>
              </ul>
              <Button
                variant="primary"
                size="md"
                onClick={onSelectToken}
                className="w-full group-hover:bg-green-600 hover:bg-green-700"
              >
                Create Token
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Get Prompt Option - Below the main two */}
        <div className="max-w-5xl mx-auto">
          <Card className="hover:border-purple-500 transition-all cursor-pointer group">
            <CardContent className="p-5">
              <div className="flex items-center gap-6">
                <div className="flex-shrink-0">
                  <Search className="w-12 h-12 text-purple-400" />
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-white mb-1">Get NFT Prompt</h2>
                  <p className="text-gray-400 text-sm mb-3">
                    Retrieve the AI generation prompt used to create any NFT. Query by Asset ID from the smart contract.
                  </p>
                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-gray-400">
                    <div className="flex items-center">
                      <Check className="text-purple-400 mr-1.5 w-3.5 h-3.5 flex-shrink-0" />
                      <span>Look up prompts by Asset ID</span>
                    </div>
                    <div className="flex items-center">
                      <Check className="text-purple-400 mr-1.5 w-3.5 h-3.5 flex-shrink-0" />
                      <span>Connect wallet for blockchain query</span>
                    </div>
                    <div className="flex items-center">
                      <Check className="text-purple-400 mr-1.5 w-3.5 h-3.5 flex-shrink-0" />
                      <span>Powered by smart contract</span>
                    </div>
                  </div>
                </div>
                <div className="flex-shrink-0">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={onSelectGetPrompt}
                    className="group-hover:bg-purple-600 hover:bg-purple-700"
                  >
                    Get Prompt
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 text-center">
          <p className="text-sm text-gray-500">
            Deploy to Algorand TestNet • Connect with Pera Wallet • AI-Powered
          </p>
        </div>
      </div>
    </div>
  );
}
