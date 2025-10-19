'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { WalletConnect } from '@/components/WalletConnect';
import { ProgressIndicator } from '@/components/ProgressIndicator';
import { ResizableSplit } from '@/components/ResizableSplit';
import { AIChat, AIChatRef } from '@/components/AIChat';
import { TokenStep1Details } from '@/components/TokenStep1Details';
import { TokenStep2Logo } from '@/components/TokenStep2Logo';
import { TokenStep3Review } from '@/components/TokenStep3Review';
import { TokenDetailsFormData } from '@/lib/validation';
import { ClientProviders } from '@/components/ClientProviders';

type StepNumber = 1 | 2 | 3;

export default function TokenDeployPage() {
  const router = useRouter();
  const aiChatRef = useRef<AIChatRef>(null);
  const logoGenerationCallbackRef = useRef<((file: File, dataUrl: string) => void) | null>(null);
  const [currentStep, setCurrentStep] = useState<StepNumber>(1);
  const [tokenDetails, setTokenDetails] = useState<TokenDetailsFormData | null>(null);
  const [logoData, setLogoData] = useState<{
    file?: File;
    url?: string;
    cid?: string;
  } | null>(null);

  const handleTokenStep1Complete = (data: TokenDetailsFormData) => {
    setTokenDetails(data);
    setCurrentStep(2);
  };

  const handleTokenStep2Complete = (data: { file?: File; url?: string; cid?: string } | null) => {
    setLogoData(data);
    setCurrentStep(3);
  };

  const handleTokenBackToStep1 = () => {
    setCurrentStep(1);
  };

  const handleTokenBackToStep2 = () => {
    setCurrentStep(2);
  };

  const handleDeploySuccess = (assetId: number, txId: string) => {
    console.log('Token deployed successfully!', { assetId, txId });
  };

  const aiSuggestionHandlerRef = useRef<((suggestion: any) => void) | null>(null);

  const setAISuggestionHandler = (handler: ((suggestion: any) => void) | null) => {
    aiSuggestionHandlerRef.current = handler;
  };

  const handleAISuggestion = (suggestion: any) => {
    // Call the current step's suggestion handler if available
    console.log('handleAISuggestion called with:', suggestion);
    console.log('aiSuggestionHandler:', aiSuggestionHandlerRef.current);
    if (aiSuggestionHandlerRef.current) {
      aiSuggestionHandlerRef.current(suggestion);
    }
  };

  const handleLogoGenerated = (file: File, dataUrl: string) => {
    // Call the stored callback if it exists
    if (logoGenerationCallbackRef.current) {
      logoGenerationCallbackRef.current(file, dataUrl);
    }
  };

  const handleRequestLogoGeneration = (onGenerated: (file: File, dataUrl: string) => void, onStart: () => void) => {
    // Store the callback
    logoGenerationCallbackRef.current = onGenerated;
    
    // Focus the AI chat
    aiChatRef.current?.focusWithPrompt('token-logo', tokenDetails?.name);
  };

  // Left panel content based on current step
  const leftPanel = (
    <div className="h-full overflow-y-auto bg-gray-900/30 custom-scrollbar">
      {currentStep === 1 && (
        <TokenStep1Details
          initialData={tokenDetails || undefined}
          onNext={handleTokenStep1Complete}
          setSuggestionHandler={setAISuggestionHandler}
        />
      )}

      {currentStep === 2 && tokenDetails && (
        <TokenStep2Logo
          tokenDetails={tokenDetails}
          onNext={handleTokenStep2Complete}
          onBack={handleTokenBackToStep1}
          onRequestLogoGeneration={handleRequestLogoGeneration}
        />
      )}

      {currentStep === 3 && tokenDetails && (
        <TokenStep3Review
          tokenDetails={tokenDetails}
          logoData={logoData}
          onBack={handleTokenBackToStep2}
          onSuccess={handleDeploySuccess}
        />
      )}
    </div>
  );

  // Right panel - persistent AI chat
  const rightPanel = (
    <div className="h-full">
      <AIChat 
        ref={aiChatRef} 
        onSuggestion={handleAISuggestion} 
        assetType="token"
        onImageGenerated={handleLogoGenerated}
        currentStep={currentStep}
        autoGenerateImage={currentStep === 2}
      />
    </div>
  );

  return (
    <div className="h-screen bg-black text-white flex flex-col overflow-hidden">
      <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur-sm z-40 flex-shrink-0">
        <div className="mx-2 px-4 py-4">
          <div className="flex items-center justify-between gap-8">
            <div className="flex-shrink-0">
              <button
                onClick={() => router.push('/')}
                className="text-sm text-gray-400 hover:text-white transition-colors mb-1 flex items-center"
              >
                <ArrowLeft className="w-3 h-3 mr-1" />
                Back to Selection
              </button>
              <h1 className="text-2xl font-bold">Algorand Token Deployer</h1>
              <p className="text-sm text-gray-400">Deploy fungible tokens with AI</p>
            </div>

            <div className="flex-1 max-w-md">
              <ProgressIndicator currentStep={currentStep} />
            </div>

            <div className="flex-shrink-0">
              <WalletConnect />
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-hidden w-full">
        <ResizableSplit
          leftPanel={leftPanel}
          rightPanel={rightPanel}
          minLeftWidth={30}
          maxLeftWidth={70}
          defaultLeftWidth={50}
        />
      </main>
    </div>
  );
}

