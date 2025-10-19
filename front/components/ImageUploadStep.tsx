'use client';

import React, { useState, useRef } from 'react';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Upload } from 'lucide-react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/Card';
import { useToast } from './ui/Toast';
import { MAX_FILE_SIZE, ACCEPTED_IMAGE_TYPES } from '@/lib/constants';

interface ImageUploadStepProps {
  title: string;
  description: string;
  promptPlaceholder?: string;
  onNext: (imageData: { file?: File; url?: string; cid?: string } | null) => void;
  onBack: () => void;
  allowSkip?: boolean;
  isOptional?: boolean;
  imageType?: 'art' | 'logo';
  autoPrompt?: string;
  processImage?: (file: File, metadata?: any) => Promise<{ cid: string; sha256Bytes?: string }>;
  metadata?: any;
}

export function ImageUploadStep({
  title,
  description,
  promptPlaceholder = 'Describe the image...',
  onNext,
  onBack,
  allowSkip = false,
  isOptional = false,
  imageType = 'art',
  autoPrompt,
  processImage,
  metadata,
}: ImageUploadStepProps) {
  const { showToast } = useToast();
  const [mode, setMode] = useState<'upload' | 'generate' | 'skip'>(allowSkip ? 'skip' : 'upload');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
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

  const handleGenerateImage = async () => {
    const finalPrompt = prompt.trim() || autoPrompt;
    if (!finalPrompt) {
      showToast('Please enter a prompt', 'error');
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch('/api/ai/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: finalPrompt }),
      });

      if (!response.ok) throw new Error('Failed to generate image');

      const data = await response.json();

      if (data.imageDataUrl) {
        setImagePreview(data.imageDataUrl);
        const blob = await fetch(data.imageDataUrl).then((r) => r.blob());
        const fileName = imageType === 'logo' ? 'generated-logo.png' : 'generated-image.png';
        const file = new File([blob], fileName, { type: 'image/png' });
        setImageFile(file);
        showToast('Image generated successfully!', 'success');
      } else {
        throw new Error('No image data returned');
      }
    } catch {
      showToast('Failed to generate image. Please try again.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSkip = () => {
    onNext(null);
  };

  const handleUseImage = async () => {
    if (!imageFile) {
      showToast('Please select or generate an image first', 'error');
      return;
    }

    setIsProcessing(true);
    try {
      if (processImage) {
        const result = await processImage(imageFile, metadata);
        onNext({
          file: imageFile,
          url: imagePreview || undefined,
          cid: result.cid,
        });
      } else {
        // Default IPFS pinning
        const formData = new FormData();
        formData.append('image', imageFile);
        if (imageType === 'logo') {
          formData.append('isTokenLogo', 'true');
        }
        if (metadata) {
          formData.append('metadata', JSON.stringify(metadata));
          if (metadata.arcType) {
            formData.append('arcType', metadata.arcType);
          }
        }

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
          cid: data.imageCid || data.metadataCid,
        });
      }
    } catch {
      showToast('Failed to process image. Please try again.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const aspectRatio = imageType === 'logo' ? 'aspect-square' : 'aspect-square';
  const maxWidth = imageType === 'logo' ? 'max-w-xs' : 'max-w-md';

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Mode Selector */}
          <div className="flex gap-3">
            <Button
              variant={mode === 'upload' ? 'primary' : 'outline'}
              onClick={() => setMode('upload')}
              className="flex-1"
            >
              <Upload className="mr-2 w-4 h-4" />
              Upload {imageType === 'logo' ? 'Logo' : 'Image'}
            </Button>
            <Button
              variant={mode === 'generate' ? 'primary' : 'outline'}
              onClick={() => setMode('generate')}
              className="flex-1"
            >
              Generate with AI
            </Button>
            {allowSkip && (
              <Button
                variant={mode === 'skip' ? 'primary' : 'outline'}
                onClick={() => setMode('skip')}
                className="flex-1"
              >
                Skip
              </Button>
            )}
          </div>

          {/* Upload Mode */}
          {mode === 'upload' && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_IMAGE_TYPES.join(',')}
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="w-full"
              >
                <Upload className="mr-2 w-4 h-4" />
                Choose File
              </Button>
              <p className="text-sm text-gray-500 mt-2">
                Accepted formats: JPEG, PNG, GIF, WebP (max {MAX_FILE_SIZE / 1024 / 1024}MB)
              </p>
              {imageType === 'logo' && (
                <p className="text-sm text-gray-400 mt-1">
                  Recommended size: 512x512px or 1024x1024px
                </p>
              )}
            </div>
          )}

          {/* Generate Mode */}
          {mode === 'generate' && (
            <div className="space-y-3">
              <Input
                label={`${imageType === 'logo' ? 'Logo' : 'Image'} Prompt`}
                placeholder={promptPlaceholder}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
              <Button
                variant="primary"
                onClick={handleGenerateImage}
                isLoading={isGenerating}
                className="w-full"
              >
                {isGenerating ? 'Generating...' : `Generate ${imageType === 'logo' ? 'Logo' : 'Image'}`}
              </Button>
            </div>
          )}

          {/* Skip Mode */}
          {mode === 'skip' && allowSkip && (
            <div className="p-6 bg-gray-800 rounded-lg text-center">
              <p className="text-gray-300 mb-4">
                You can deploy your {imageType === 'logo' ? 'token without a logo' : 'asset without an image'}.
                {isOptional && ' This can be added later if needed.'}
              </p>
              <Button variant="primary" onClick={handleSkip} className="w-full">
                Continue Without {imageType === 'logo' ? 'Logo' : 'Image'}
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </div>
          )}

          {/* Image Preview */}
          {imagePreview && mode !== 'skip' && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold text-white mb-3">Preview</h3>
              <div
                className={`relative w-full ${aspectRatio} ${maxWidth} mx-auto rounded-xl overflow-hidden border-2 border-gray-700 ${
                  imageType === 'logo' ? 'bg-gray-800' : ''
                }`}
              >
                <Image
                  src={imagePreview}
                  alt="Preview"
                  fill
                  className="object-contain"
                />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {mode !== 'skip' && (
            <div className="flex justify-between gap-3 pt-4">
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
                {isProcessing ? 'Processing...' : `Use This ${imageType === 'logo' ? 'Logo' : 'Image'}`}
                {!isProcessing && <ArrowRight className="ml-2 w-5 h-5" />}
              </Button>
            </div>
          )}

          {/* Back button for skip mode */}
          {mode === 'skip' && (
            <div className="flex justify-start pt-4">
              <Button variant="outline" size="lg" onClick={onBack}>
                <ArrowLeft className="mr-2 w-5 h-5" />
                Back
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

