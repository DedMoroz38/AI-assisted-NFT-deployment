'use client';

import React, { useRef, useImperativeHandle, forwardRef } from 'react';
import { ResizableSplit } from './ResizableSplit';
import { AIChat, AIChatRef } from './AIChat';

interface FormWithAILayoutProps {
  title: string;
  description: string;
  formContent: React.ReactNode;
  onAISuggestion?: (suggestion: any) => void;
  assetType?: 'nft' | 'token';
}

export interface FormWithAILayoutRef {
  focusAIChat: (context: 'nft-art' | 'token-logo', tokenName?: string) => void;
}

export const FormWithAILayout = forwardRef<FormWithAILayoutRef, FormWithAILayoutProps>(({
  title,
  description,
  formContent,
  onAISuggestion,
  assetType = 'nft',
}, ref) => {
  const chatRef = useRef<AIChatRef>(null);

  useImperativeHandle(ref, () => ({
    focusAIChat: (context: 'nft-art' | 'token-logo', tokenName?: string) => {
      chatRef.current?.focusWithPrompt(context, tokenName);
    },
  }));

  const formPanel = (
    <div className="h-full overflow-y-auto bg-gray-900/30 p-6 custom-scrollbar">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white mb-2">{title}</h2>
        <p className="text-sm text-gray-400">{description}</p>
      </div>
      {formContent}
    </div>
  );

  const chatPanel = (
    <div className="h-full">
      <AIChat ref={chatRef} onSuggestion={onAISuggestion} assetType={assetType} />
    </div>
  );

  return (
    <div className="h-full">
      <ResizableSplit
        leftPanel={formPanel}
        rightPanel={chatPanel}
        minLeftWidth={30}
        maxLeftWidth={70}
        defaultLeftWidth={50}
      />
    </div>
  );
});

FormWithAILayout.displayName = 'FormWithAILayout';

