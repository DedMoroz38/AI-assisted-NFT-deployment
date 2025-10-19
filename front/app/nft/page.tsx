'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { WalletConnect } from '@/components/WalletConnect';
import { ProgressIndicator } from '@/components/ProgressIndicator';
import { ResizableSplit } from '@/components/ResizableSplit';
import { AIChat, AIChatRef } from '@/components/AIChat';
import { Step1Details } from '@/components/Step1Details';
import { Step2Art } from '@/components/Step2Art';
import { Step3Review } from '@/components/Step3Review';
import { NFTDetailsFormData } from '@/lib/validation';
import { ClientProviders } from '@/components/ClientProviders';

type StepNumber = 1 | 2 | 3;

export default function NFTDeployPage() {
  const router = useRouter();
  const aiChatRef = useRef<AIChatRef>(null);
  const imageGenerationCallbackRef = useRef<((file: File, dataUrl: string) => void) | null>(null);
  const [currentStep, setCurrentStep] = useState<StepNumber>(1);
  const [nftDetails, setNftDetails] = useState<NFTDetailsFormData | null>(null);
  const [imageData, setImageData] = useState<{
    file?: File;
    url?: string;
    cid: string;
    sha256Bytes?: string;
  } | null>(null);
  const [currentFormState, setCurrentFormState] = useState<Partial<NFTDetailsFormData>>({});

  // Build backend template state from current form values
  const buildBackendState = (formData: Partial<NFTDetailsFormData>) => {
    return {
      asset_name: formData.name || "",
      unit_name: formData.unitName || "",
      total: 1,
      decimals: 0,
      default_frozen: false,
      url: "",
      metadata_hash: "",
      recommended_arc: formData.arcType || "ARC-3",
      security_recommendation: {
        manager: "clear",
        freeze: "clear",
        clawback: "clear",
        explanation: "It's recommended to use clear for better security."
      },
      image_generation_prompt: "",
      metadata: {
        name: formData.name || "",
        description: formData.description || "",
        image: "",
        attributes: formData.traits || [],
        external_url: "",
        background_color: "#000000",
        animation_url: ""
      },
      confidence_score: 0.0,
      reasoning: ""
    };
  };

  const handleStep1Complete = (data: NFTDetailsFormData) => {
    setNftDetails(data);
    setCurrentStep(2);
  };

  const handleStep2Complete = (data: {
    file?: File;
    url?: string;
    cid: string;
    sha256Bytes?: string;
  }) => {
    setImageData(data);
    setCurrentStep(3);
  };

  const handleBackToStep1 = () => {
    setCurrentStep(1);
  };

  const handleBackToStep2 = () => {
    setCurrentStep(2);
  };

  const handleMintSuccess = (assetId: number, txId: string) => {
    console.log('NFT deployed successfully!', { assetId, txId });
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

  const handleFormChange = React.useCallback((formData: Partial<NFTDetailsFormData>) => {
    setCurrentFormState(formData);
  }, []);

  const handleImageGenerated = (file: File, dataUrl: string) => {
    // Call the stored callback if it exists
    if (imageGenerationCallbackRef.current) {
      imageGenerationCallbackRef.current(file, dataUrl);
    }
  };

  const handleRequestImageGeneration = (onGenerated: (file: File, dataUrl: string) => void, onStart: () => void) => {
    // Store the callback
    imageGenerationCallbackRef.current = onGenerated;
    
    // Focus the AI chat
    aiChatRef.current?.focusWithPrompt('nft-art');
  };

  // Left panel content based on current step
  const leftPanel = (
    <div className="h-full overflow-y-auto bg-gray-900/30 custom-scrollbar">
      {currentStep === 1 && (
        <Step1Details
          initialData={nftDetails || undefined}
          onNext={handleStep1Complete}
          setSuggestionHandler={setAISuggestionHandler}
          onFormChange={handleFormChange}
        />
      )}

      {currentStep === 2 && nftDetails && (
        <Step2Art
          nftDetails={nftDetails}
          onNext={handleStep2Complete}
          onBack={handleBackToStep1}
          onRequestImageGeneration={handleRequestImageGeneration}
        />
      )}

      {currentStep === 3 && nftDetails && imageData && (
        <Step3Review
          nftDetails={nftDetails}
          imageData={imageData}
          onBack={handleBackToStep2}
          onSuccess={handleMintSuccess}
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
        assetType="nft"
        onImageGenerated={handleImageGenerated}
        currentState={buildBackendState(currentFormState)}
        currentStep={currentStep}
        autoGenerateImage={currentStep === 2}
      />
    </div>
  );

  return (
    // <ClientProviders>
      <div className="h-screen bg-black text-white flex flex-col overflow-hidden">
      {/* Header */}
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
              <h1 className="text-2xl font-bold">Algorand NFT Deployer</h1>
              <p className="text-sm text-gray-400">Deploy ARC-3 & ARC-19 NFTs with AI</p>
            </div>

            {/* Progress Indicator in Header */}
            <div className="flex-1 max-w-md">
              <ProgressIndicator currentStep={currentStep} />
            </div>

            <div className="flex-shrink-0">
              <WalletConnect />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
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
    // </ClientProviders>
  );
}

