'use client';

import React, { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, X } from 'lucide-react';
import { NFTDetailsFormData, nftDetailsSchema } from '@/lib/validation';
import { ARC_TYPES } from '@/lib/constants';
import { Input } from './ui/Input';
import { Textarea } from './ui/Textarea';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';
import { NextStepButton } from './NextStepButton';

interface Step1DetailsProps {
  initialData?: Partial<NFTDetailsFormData>;
  onNext: (data: NFTDetailsFormData) => void;
  setSuggestionHandler?: (handler: (suggestion: any) => void) => void;
  onFormChange?: (formData: Partial<NFTDetailsFormData>) => void;
}

export function Step1Details({ initialData, onNext, setSuggestionHandler, onFormChange }: Step1DetailsProps) {
  const { showToast } = useToast();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<NFTDetailsFormData>({
    resolver: zodResolver(nftDetailsSchema),
    defaultValues: initialData || {
      name: '',
      unitName: '',
      description: '',
      arcType: ARC_TYPES.ARC3,
      traits: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'traits',
  });

  // Watch all form fields and notify parent on changes
  useEffect(() => {
    const subscription = watch((formValues) => {
      if (onFormChange) {
        onFormChange(formValues as Partial<NFTDetailsFormData>);
      }
    });
    return () => subscription.unsubscribe();
  }, [watch, onFormChange]);

  // Register the AI suggestion handler with parent
  useEffect(() => {
    if (setSuggestionHandler) {
      setSuggestionHandler((suggestion: any) => {
        if (!suggestion) return;

        let updated = false;

        if (suggestion.name) {
          setValue('name', suggestion.name);
          updated = true;
        }
        if (suggestion.unitName) {
          setValue('unitName', suggestion.unitName);
          updated = true;
        }
        if (suggestion.description) {
          setValue('description', suggestion.description);
          updated = true;
        }
        if (suggestion.arcType) {
          setValue('arcType', suggestion.arcType);
          updated = true;
        }
        if (suggestion.traits && Array.isArray(suggestion.traits)) {
          setValue('traits', suggestion.traits);
          updated = true;
        }

        if (updated) {
          showToast('Form updated based on AI suggestions', 'success');
        }
      });
    }
    return () => {
      if (setSuggestionHandler) {
        setSuggestionHandler(() => {});
      }
    };
  }, [setValue, showToast, setSuggestionHandler]);

  const onSubmit = (data: NFTDetailsFormData) => {
    onNext(data);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-2">NFT Details</h2>
          <p className="text-sm text-gray-400">
            Fill in the basic information about your NFT. The AI assistant on the right will help you.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" id="step1-form">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-3">
            ARC Standard
          </label>
          <div className="inline-flex rounded-lg bg-gray-800/50 p-1 gap-1">
            <button
              type="button"
              onClick={() => setValue('arcType', ARC_TYPES.ARC3)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                watch('arcType') === ARC_TYPES.ARC3
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'bg-transparent text-gray-400 hover:text-gray-300'
              }`}
            >
              ARC-3
            </button>
            <button
              type="button"
              onClick={() => setValue('arcType', ARC_TYPES.ARC19)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                watch('arcType') === ARC_TYPES.ARC19
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'bg-transparent text-gray-400 hover:text-gray-300'
              }`}
            >
              ARC-19
            </button>
          </div>
          {errors.arcType && (
            <p className="mt-1 text-sm text-red-500">{errors.arcType.message}</p>
          )}
        </div>

        <Input
          label="Name"
          placeholder="My Awesome NFT"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Unit Name"
          placeholder="MYNFT"
          helperText="Maximum 8 characters, letters and numbers only"
          error={errors.unitName?.message}
          {...register('unitName')}
        />

        <Textarea
          label="Description"
          placeholder="A detailed description of your NFT..."
          error={errors.description?.message}
          autoResize={true}
          minRows={3}
          maxRows={8}
          {...register('description')}
        />

        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="block text-sm font-medium text-gray-300">
              Traits (Optional)
            </label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => append({ trait_type: '', value: '' })}
            >
              <Plus className="w-4 h-4 mr-1" />
              Add Trait
            </Button>
          </div>

          <div className="space-y-3">
            {fields.map((field, index) => (
              <div key={field.id} className="flex gap-3 items-start">
                <Input
                  placeholder="Trait type (e.g., Color)"
                  error={errors.traits?.[index]?.trait_type?.message}
                  {...register(`traits.${index}.trait_type` as const)}
                />
                <Input
                  placeholder="Value (e.g., Blue)"
                  error={errors.traits?.[index]?.value?.message}
                  {...register(`traits.${index}.value` as const)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => remove(index)}
                  className="mt-1"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
        </form>
      </div>
      
      <div className="p-4">
        <NextStepButton type="submit" form="step1-form" />
      </div>
    </div>
  );
}
