'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronRight } from 'lucide-react';
import { TokenDetailsFormData, tokenDetailsSchema } from '@/lib/validation';
import { DEFAULT_DECIMALS } from '@/lib/constants';
import { Input } from './ui/Input';
import { Textarea } from './ui/Textarea';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';
import { NextStepButton } from './NextStepButton';

interface TokenStep1DetailsProps {
  initialData?: Partial<TokenDetailsFormData>;
  onNext: (data: TokenDetailsFormData) => void;
  setSuggestionHandler?: (handler: (suggestion: any) => void) => void;
}

export function TokenStep1Details({ initialData, onNext, setSuggestionHandler }: TokenStep1DetailsProps) {
  const { showToast } = useToast();
  const [showAdvanced, setShowAdvanced] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<TokenDetailsFormData>({
    resolver: zodResolver(tokenDetailsSchema) as any,
    defaultValues: initialData || {
      name: '',
      unitName: '',
      totalSupply: 1000000,
      decimals: DEFAULT_DECIMALS,
      description: '',
      url: '',
      metadataHash: '',
      managerAddress: '',
      reserveAddress: '',
      freezeAddress: '',
      clawbackAddress: '',
      defaultFrozen: false,
    },
  });

  const totalSupply = watch('totalSupply');
  const decimals = watch('decimals');

  // Register the AI suggestion handler with parent
  useEffect(() => {
    if (setSuggestionHandler) {
      setSuggestionHandler((suggestion: any) => {
        if (!suggestion) return;
        if (suggestion.name) setValue('name', suggestion.name);
        if (suggestion.unitName) setValue('unitName', suggestion.unitName);
        if (suggestion.description) setValue('description', suggestion.description);
        if (suggestion.totalSupply) setValue('totalSupply', Number(suggestion.totalSupply));
        if (suggestion.decimals !== undefined) setValue('decimals', Number(suggestion.decimals));
        if (suggestion.url) setValue('url', suggestion.url);
        showToast('Form updated based on AI suggestions', 'success');
      });
    }
    // Cleanup
    return () => {
      if (setSuggestionHandler) {
        setSuggestionHandler(() => {});
      }
    };
  }, [setValue, showToast, setSuggestionHandler]);

  const onSubmit = (data: TokenDetailsFormData) => {
    onNext(data);
  };

  // Calculate actual supply display with consistent formatting
  const actualSupply = totalSupply && decimals >= 0
    ? (totalSupply * Math.pow(10, decimals)).toLocaleString('en-US')
    : '0';

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-2">Token Details</h2>
          <p className="text-sm text-gray-400">
            Configure your fungible token. AI assistant on the right can help with token economics.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit as any)} className="space-y-6" id="token-step1-form">
        {/* Basic Information */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white">Basic Information</h3>

          <Input
            label="Token Name"
            placeholder="My Token"
            error={errors.name?.message}
            {...register('name')}
          />

          <Input
            label="Unit Name"
            placeholder="MYTOKEN"
            helperText="Maximum 8 characters, letters and numbers only"
            error={errors.unitName?.message}
            {...register('unitName')}
          />

          <Input
            label="Total Supply"
            type="number"
            placeholder="1000000"
            helperText={decimals >= 0 ? `Actual base units: ${actualSupply}` : ''}
            error={errors.totalSupply?.message}
            {...register('totalSupply', { valueAsNumber: true })}
          />

          <Input
            label="Decimals"
            type="number"
            placeholder="6"
            min="0"
            max="19"
            helperText="Number of decimal places (0-19). Common: 6 for standard tokens, 0 for whole units"
            error={errors.decimals?.message}
            {...register('decimals', { valueAsNumber: true })}
          />
        </div>

        {/* Optional Metadata */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white">Metadata (Optional)</h3>

          <Textarea
            label="Description"
            placeholder="A detailed description of your token..."
            error={errors.description?.message}
            autoResize={true}
            minRows={3}
            maxRows={8}
            {...register('description')}
          />

          <Input
            label="URL"
            placeholder="https://example.com/token-info"
            helperText="External website or documentation"
            error={errors.url?.message}
            {...register('url')}
          />
        </div>

        {/* Advanced Options */}
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-2 text-sm font-medium text-gray-300 hover:text-white transition-colors"
          >
            <ChevronRight className={`w-4 h-4 transform transition-transform ${showAdvanced ? 'rotate-90' : ''}`} />
            Advanced Configuration
          </button>

          {showAdvanced && (
            <div className="space-y-4 pl-4 border-l-2 border-gray-700">
              <div className="text-sm text-gray-400 mb-3">
                Management addresses control token behavior. Leave empty to use creator address or set to specific addresses.
                Set all to empty for an immutable token.
              </div>

              <Input
                label="Manager Address"
                placeholder="Leave empty to use creator address"
                helperText="Can change token configuration"
                error={errors.managerAddress?.message}
                {...register('managerAddress')}
              />

              <Input
                label="Reserve Address"
                placeholder="Leave empty to use creator address"
                helperText="Holds non-minted tokens"
                error={errors.reserveAddress?.message}
                {...register('reserveAddress')}
              />

              <Input
                label="Freeze Address"
                placeholder="Leave empty to use creator address"
                helperText="Can freeze token transfers"
                error={errors.freezeAddress?.message}
                {...register('freezeAddress')}
              />

              <Input
                label="Clawback Address"
                placeholder="Leave empty to use creator address"
                helperText="Can revoke tokens from accounts"
                error={errors.clawbackAddress?.message}
                {...register('clawbackAddress')}
              />

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="defaultFrozen"
                  className="w-4 h-4 text-green-600 bg-gray-900 border-gray-700 rounded focus:ring-green-500"
                  {...register('defaultFrozen')}
                />
                <label htmlFor="defaultFrozen" className="text-sm text-gray-300">
                  Default Frozen (tokens frozen by default, require unfreezing)
                </label>
              </div>
            </div>
          )}
        </div>
        </form>
      </div>
      
      <div className="p-4">
        <NextStepButton type="submit" form="token-step1-form" />
      </div>
    </div>
  );
}
