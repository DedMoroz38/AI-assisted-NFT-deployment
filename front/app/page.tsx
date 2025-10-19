'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { WalletConnect } from '@/components/WalletConnect';
import { AssetTypeSelector } from '@/components/AssetTypeSelector';

export default function Home() {
  const router = useRouter();

  const handleSelectNFT = () => {
    router.push('/nft');
  };

  const handleSelectToken = () => {
    router.push('/token');
  };

  const handleSelectGetPrompt = () => {
    router.push('/get-prompt');
  };

  return (
    <div className="h-screen bg-black text-white flex flex-col overflow-hidden">
      <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur-sm z-40 flex-shrink-0">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-end">
            <WalletConnect />
          </div>
        </div>
      </header>
      <AssetTypeSelector
        onSelectNFT={handleSelectNFT}
        onSelectToken={handleSelectToken}
        onSelectGetPrompt={handleSelectGetPrompt}
      />
    </div>
  );
}
