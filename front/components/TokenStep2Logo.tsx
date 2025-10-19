'use client';

import React, { useState, useRef } from 'react';
import Image from 'next/image';
import { Upload, Sparkles, ArrowLeft, ArrowRight, SkipForward, Lightbulb } from 'lucide-react';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';
import { TokenDetailsFormData } from '@/lib/validation';
import { MAX_FILE_SIZE, ACCEPTED_IMAGE_TYPES } from '@/lib/constants';

interface TokenStep2LogoProps {
  tokenDetails: TokenDetailsFormData;
  onNext: (logoData: { file?: File; url?: string; cid?: string } | null) => void;
  onBack: () => void;
  onRequestLogoGeneration?: (onGenerated: (file: File, dataUrl: string) => void, onStart: () => void) => void;
}

export function TokenStep2Logo({ tokenDetails, onNext, onBack, onRequestLogoGeneration }: TokenStep2LogoProps) {
  const { showToast } = useToast();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      showToast('Please upload a valid image file (JPEG, PNG, GIF, or WebP)', 'error');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      showToast(`File size must be less than ${MAX_FILE_SIZE / 1024 / 1024}MB`, 'error');
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateWithAI = () => {
    if (onRequestLogoGeneration) {
      const onStart = () => {
        setIsGenerating(true);
      };
      
      const onGenerated = (file: File, dataUrl: string) => {
        setImageFile(file);
        setImagePreview(dataUrl);
        setIsGenerating(false);
        showToast('Logo generated successfully!', 'success');
      };
      
      onRequestLogoGeneration(onGenerated, onStart);
    } else {
      showToast('AI generation feature is not available', 'error');
    }
  };

  const handleSkip = () => {
    onNext(null);
  };

  const handleUseLogo = async () => {
    if (!imageFile) {
      showToast('Please select or generate a logo first', 'error');
      return;
    }

    setIsProcessing(true);
    try {
      const formData = new FormData();
      formData.append('image', imageFile);
      formData.append('isTokenLogo', 'true');

      const response = await fetch('/api/ipfs/pin', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('Failed to pin to IPFS');

      const data = await response.json();
      showToast('Logo pinned to IPFS successfully!', 'success');

      onNext({
        file: imageFile,
        url: imagePreview || undefined,
        cid: data.imageCid || data.metadataCid,
      });
    } catch {
      showToast('Failed to process logo. Please try again.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-2">Add Token Logo (Optional)</h2>
          <p className="text-sm text-gray-400">
            Upload or generate a logo for your token. This step is optional.
          </p>
        </div>

        <div className="space-y-6">
          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1"
            >
              <Upload className="mr-2 w-4 h-4" />
              Upload Logo
            </Button>
            <Button
              variant="primary"
              onClick={handleGenerateWithAI}
              className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              <Sparkles className="mr-2 w-4 h-4" />
              Generate with AI
            </Button>
            <Button
              variant="outline"
              onClick={handleSkip}
              className="flex-1"
            >
              <SkipForward className="mr-2 w-4 h-4" />
              Skip
            </Button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES.join(',')}
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
            <p className="text-sm text-gray-400 text-center flex items-center justify-center">
              <Lightbulb className="w-4 h-4 text-yellow-400 mr-2" />
              <span className="ml-1">Click "Generate with AI" to use the chat assistant for AI logo generation.</span>
            </p>
            <p className="text-xs text-gray-500 mt-2 text-center">
              Accepted formats: JPEG, PNG, GIF, WebP (max {MAX_FILE_SIZE / 1024 / 1024}MB) • Recommended: 512x512px or 1024x1024px
            </p>
          </div>

          {/* Image Preview or Loading Placeholder */}
          {(imagePreview || isGenerating) && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold text-white mb-3">
                {isGenerating ? 'Generating...' : 'Preview'}
              </h3>
              <div className="relative w-full aspect-square max-w-xs mx-auto rounded-xl overflow-hidden border-2 border-gray-700 bg-gray-800">
                {isGenerating ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-800">
                    <div className="relative w-24 h-24 mb-4">
                      <div className="absolute inset-0 border-4 border-gray-700 rounded-full"></div>
                      <div className="absolute inset-0 border-4 border-blue-500 rounded-full border-t-transparent animate-spin"></div>
                    </div>
                    <p className="text-gray-400 text-sm animate-pulse">Generating logo...</p>
                  </div>
                ) : (
                  imagePreview && (
                    <Image
                      src={imagePreview}
                      alt="Preview"
                      fill
                      className="object-contain"
                    />
                  )
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="p-4">
        <div className="flex justify-between gap-3">
          <Button variant="outline" size="lg" onClick={onBack}>
            <ArrowLeft className="mr-2 w-5 h-5" />
            Back
          </Button>
          {imageFile && (
            <Button
              variant="primary"
              size="lg"
              onClick={handleUseLogo}
              isLoading={isProcessing}
              disabled={isProcessing}
            >
              {isProcessing ? 'Processing...' : 'Use This Logo'}
              {!isProcessing && <ArrowRight className="ml-2 w-5 h-5" />}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
