'use client';

import React, { useState, useRef } from 'react';
import Image from 'next/image';
import { Upload, Sparkles, ArrowLeft, ArrowRight, Lightbulb } from 'lucide-react';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';
import { NFTDetailsFormData } from '@/lib/validation';
import { MAX_FILE_SIZE, ACCEPTED_IMAGE_TYPES } from '@/lib/constants';

interface Step2ArtProps {
  nftDetails: NFTDetailsFormData;
  onNext: (imageData: { file?: File; url?: string; cid: string; sha256Bytes?: string }) => void;
  onBack: () => void;
  onRequestImageGeneration?: (onGenerated: (file: File, dataUrl: string) => void, onStart: () => void) => void;
}

export function Step2Art({ nftDetails, onNext, onBack, onRequestImageGeneration }: Step2ArtProps) {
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
    if (onRequestImageGeneration) {
      const onStart = () => {
        setIsGenerating(true);
      };
      
      const onGenerated = (file: File, dataUrl: string) => {
        setImageFile(file);
        setImagePreview(dataUrl);
        setIsGenerating(false);
        showToast('Image generated successfully!', 'success');
      };
      
      onRequestImageGeneration(onGenerated, onStart);
    } else {
      showToast('AI generation feature is not available', 'error');
    }
  };

  const handleUseImage = async () => {
    if (!imageFile) {
      showToast('Please select or generate an image first', 'error');
      return;
    }

    setIsProcessing(true);
    try {
      const formData = new FormData();
      formData.append('image', imageFile);
      formData.append('metadata', JSON.stringify(nftDetails));
      formData.append('arcType', nftDetails.arcType);

      const response = await fetch('/api/ipfs/pin', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('Failed to pin to IPFS');

      const data = await response.json();
      showToast('Image pinned to IPFS successfully!', 'success');

      onNext({
        file: imageFile,
        url: imagePreview || undefined,
        cid: data.metadataCid,
        sha256Bytes: data.sha256Bytes,
      });
    } catch {
      showToast('Failed to process image. Please try again.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-2">Add Your Art</h2>
          <p className="text-sm text-gray-400">
            Generate an image with AI or upload your own artwork.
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
              Upload Image
            </Button>
            <Button
              variant="primary"
              onClick={handleGenerateWithAI}
              className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              <Sparkles className="mr-2 w-4 h-4" />
              Generate with AI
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
              <span className="font-medium text-gray-300">Tip:</span>
              <span className="ml-1">Click "Generate with AI" to use the chat assistant for AI image generation.</span>
            </p>
            <p className="text-xs text-gray-500 mt-2 text-center">
              Accepted formats: JPEG, PNG, GIF, WebP (max {MAX_FILE_SIZE / 1024 / 1024}MB)
            </p>
          </div>

          {/* Image Preview or Loading Placeholder */}
          {(imagePreview || isGenerating) && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold text-white mb-3">
                {isGenerating ? 'Generating...' : 'Preview'}
              </h3>
              <div className="relative w-full aspect-square max-w-md mx-auto rounded-xl overflow-hidden border-2 border-gray-700 bg-gray-800">
                {isGenerating ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-800">
                    <div className="relative w-32 h-32 mb-4">
                      <div className="absolute inset-0 border-4 border-gray-700 rounded-full"></div>
                      <div className="absolute inset-0 border-4 border-blue-500 rounded-full border-t-transparent animate-spin"></div>
                    </div>
                    <p className="text-gray-400 text-sm animate-pulse">Generating image...</p>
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
          <Button
            variant="primary"
            size="lg"
            onClick={handleUseImage}
            isLoading={isProcessing}
            disabled={!imageFile || isProcessing}
          >
            {isProcessing ? 'Processing...' : 'Use This Image'}
            {!isProcessing && <ArrowRight className="ml-2 w-5 h-5" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
