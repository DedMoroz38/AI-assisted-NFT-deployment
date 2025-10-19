'use client';

import React, { useState, useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import { Send, Sparkles } from 'lucide-react';
import { Textarea } from './ui/Textarea';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  fieldSuggestions?: {
    [fieldName: string]: string[];
  };
}

interface AIChatProps {
  onSuggestion?: (suggestion: any) => void;
  assetType?: 'nft' | 'token';
  onImageGenerated?: (imageFile: File, imageDataUrl: string) => void;
  currentState?: any; // Current form state in backend template format
  currentStep?: number; // Current step number for auto image generation
  autoGenerateImage?: boolean; // Flag to auto-generate images instead of chat
}

export interface AIChatRef {
  focusWithPrompt: (context: 'nft-art' | 'token-logo', tokenName?: string) => void;
}

export const AIChat = forwardRef<AIChatRef, AIChatProps>(({ onSuggestion, assetType = 'nft', onImageGenerated, currentState, currentStep, autoGenerateImage }, ref) => {

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showQuickActions, setShowQuickActions] = useState(true);
  const [isFocused, setIsFocused] = useState(false);
  const [contextPrompts, setContextPrompts] = useState<string[]>([]);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imageGenerationMode, setImageGenerationMode] = useState(false);
  const [imagePromptHistory, setImagePromptHistory] = useState<string[]>([]); // History of image generation prompts
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const quickActions = assetType === 'token'
    ? [
        'Create utility token',
        'Create stablecoin',
        'What are management addresses?',
        'Help with token economics',
      ]
    : [
        'Create game NFT',
        'Create art collection',
        'What is ARC standard?',
        'Help with idea',
      ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Load message history and image prompt history from localStorage on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('chatMessageHistory');
    if (savedHistory) {
      // Optional: parse and restore messages if needed
      console.log('Loaded message history:', savedHistory);
    }
    
    // Load image prompt history for current step
    const savedImageHistory = localStorage.getItem('imagePromptHistory');
    if (savedImageHistory && autoGenerateImage) {
      try {
        const parsed = JSON.parse(savedImageHistory);
        if (Array.isArray(parsed)) {
          setImagePromptHistory(parsed);
        }
      } catch (e) {
        console.error('Failed to parse image prompt history:', e);
      }
    }
  }, [autoGenerateImage]);

  // Save message history to localStorage whenever messages change
  useEffect(() => {
    if (messages.length > 1) { // Skip saving if only initial message
      const historyString = messages
        .map(msg => {
          const prefix = msg.role === 'assistant' ? '\nagent: ' : '\nuser: ';
          return prefix + msg.content;
        })
        .join('');

      localStorage.setItem('chatMessageHistory', historyString);
    }
  }, [messages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Expose methods to parent components
  useImperativeHandle(ref, () => ({
    focusWithPrompt: (context: 'nft-art' | 'token-logo', tokenName?: string) => {
      setIsFocused(true);
      setImageGenerationMode(true);
      
      // Set context-specific prompts
      if (context === 'nft-art') {
        setContextPrompts([
          'Generate a futuristic cyberpunk city at sunset',
          'Create an abstract art piece with vibrant colors',
          'Design a fantasy landscape with mountains and waterfalls',
          'Make a minimalist geometric pattern',
          'Create a surreal space scene with planets and stars',
        ]);
      } else if (context === 'token-logo') {
        const tokenPromptsBase = [
          tokenName ? `Create a modern logo for ${tokenName} token` : 'Create a professional token logo',
          'Design a minimalist circular token emblem',
          'Generate a crypto-themed geometric icon',
          'Make a sleek and modern brand symbol',
          'Create a premium financial services logo',
        ];
        setContextPrompts(tokenPromptsBase);
      }

      // Focus the input
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);

      // Clear focus effect after 3 seconds
      setTimeout(() => {
        setIsFocused(false);
      }, 3000);
    },
  }));

  // Context prompts are now only set via focusWithPrompt method (when clicking "Generate with AI" button)
  // They are NOT automatically set when entering step 2

  // Save image prompt history to localStorage
  useEffect(() => {
    if (imagePromptHistory.length > 0) {
      localStorage.setItem('imagePromptHistory', JSON.stringify(imagePromptHistory));
    }
  }, [imagePromptHistory]);

  // Clear image prompt history when leaving step 2
  useEffect(() => {
    if (currentStep !== 2 && imagePromptHistory.length > 0) {
      setImagePromptHistory([]);
      localStorage.removeItem('imagePromptHistory');
    }
  }, [currentStep, imagePromptHistory.length]);

  // Clear context prompts when user starts typing
  useEffect(() => {
    if (input.trim()) {
      setContextPrompts([]);
    }
  }, [input]);

  const handleSend = async (message?: string) => {
    const messageToSend = message || input;
    if (!messageToSend.trim() || isLoading || isGeneratingImage) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageToSend,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setShowQuickActions(false);
    setContextPrompts([]);

    // Check if we're in image generation mode (either manual or auto)
    const shouldGenerateImage = imageGenerationMode || autoGenerateImage;
    
    if (shouldGenerateImage) {
      setIsGeneratingImage(true);
      setImageGenerationMode(false);

      try {
        const response = await fetch('/api/ai/generate-image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            prompt: messageToSend,
            history: imagePromptHistory, // Pass history for better context
          }),
        });

        if (!response.ok) throw new Error('Failed to generate image');

        const data = await response.json();

        if (data.imageDataUrl) {
          // Add current prompt to history after successful generation
          setImagePromptHistory((prev) => [...prev, messageToSend]);
          
          // Convert dataURL to File
          const blob = await fetch(data.imageDataUrl).then((r) => r.blob());
          const file = new File([blob], 'generated-image.png', { type: 'image/png' });

          // Call the callback to update parent component
          if (onImageGenerated) {
            onImageGenerated(file, data.imageDataUrl);
          }

          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: 'Image generated',
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, assistantMessage]);
        } else {
          throw new Error('No image data returned');
        }
      } catch (error) {
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: 'Failed to generate image. Please try again.',
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, errorMessage]);
      } finally {
        setIsGeneratingImage(false);
      }
      return;
    }

    // Regular chat mode - call ngrok agent API directly
    setIsLoading(true);
    try {
      // Get message history from localStorage
      const messageHistory = localStorage.getItem('chatMessageHistory') || '';

      // Call ngrok agent API directly with correct structure
      const response = await fetch('https://fd1713bd62ad.ngrok-free.app/api/v1/agent/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: messageToSend,
          // messageHistory: messageHistory,
          messageHistory: "",
          state: currentState ? JSON.stringify(currentState) : '',
        }),
      });

      if (!response.ok) throw new Error('Failed to get response from agent');

      const resp = await response.json();
      const data = resp.result;

      console.log('response', data);
      // Expected structure:
      // {
      //   agent_message: string,
      //   fields_to_generate: { [field_name]: [option1, option2, ...] },
      //   state: { asset_name, unit_name, metadata: {...}, ... }
      // }

      // Create assistant message with agent_message and field suggestions
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.agent_message || 'I\'ve processed your request.',
        timestamp: new Date(),
        fieldSuggestions: data.fields_to_generate || undefined,
      };

      setMessages((prev) => [...prev, assistantMessage]);

      // Map state to form suggestion format
      if (data.state && onSuggestion) {
        const suggestion: any = {};

        if (data.state.asset_name) suggestion.name = data.state.asset_name;
        if (data.state.unit_name) suggestion.unitName = data.state.unit_name;
        if (data.state.recommended_arc) suggestion.arcType = data.state.recommended_arc;

        if (data.state.metadata) {
          if (data.state.metadata.name) suggestion.name = data.state.metadata.name;
          if (data.state.metadata.description) suggestion.description = data.state.metadata.description;
          // Traits are not updated by AI Chat
        }

        onSuggestion(suggestion);
      }
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, an error occurred. Please try again.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleApplyFieldSuggestion = (fieldName: string, value: string | any) => {
    console.log('handleApplyFieldSuggestion called:', { fieldName, value, onSuggestion });
    if (!onSuggestion) {
      console.error('onSuggestion is not defined!');
      return;
    }

    // Skip traits/attributes - AI Chat doesn't handle them
    if (fieldName === 'traits' || fieldName === 'attributes') {
      console.log('Skipping traits/attributes update');
      return;
    }

    // Map agent field names to form field names
    const fieldMapping: Record<string, string> = {
      'asset_name': 'name',
      'unit_name': 'unitName',
      'description': 'description',
      'recommended_arc': 'arcType',
      // Keep original names as fallback
      'name': 'name',
      'unitName': 'unitName',
      'arcType': 'arcType',
      // Traits are not handled by AI Chat
    };

    const mappedFieldName = fieldMapping[fieldName] || fieldName;
    const suggestion: any = {};

    // Set the field value
    suggestion[mappedFieldName] = value;

    console.log('Calling onSuggestion with:', suggestion);
    onSuggestion(suggestion);
  };

  return (
    <div className={`flex flex-col h-full bg-gray-900/50 overflow-hidden relative transition-all duration-300 ${
      isFocused ? 'ring-2 ring-blue-500 ring-opacity-50 shadow-2xl shadow-blue-500/20' : ''
    }`}>
      {/* Glow effect when focused */}
      {isFocused && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-purple-500/5 to-pink-500/10 animate-pulse" />
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 animate-shimmer" />
        </div>
      )}
      
      {/* Chat Header */}
      <div className={`px-4 py-3 border-b border-gray-800 bg-gray-800/50 flex-shrink-0 transition-all duration-300 ${
        isFocused ? 'bg-gray-800/80 border-blue-500/30' : ''
      }`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isFocused ? 'bg-blue-500 animate-pulse' : 'bg-green-500 animate-pulse'}`}></div>
            <div>
              <h3 className="font-semibold text-white flex items-center gap-1">
                AI Assistant
                {isFocused && <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />}
              </h3>
              <p className="text-xs text-gray-400">
                {isFocused ? 'Ready to generate an image for you!' : 'Form filling assistant'}
              </p>
            </div>
          </div>
          
          {/* History indicator and clear button */}
          {autoGenerateImage && imagePromptHistory.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-blue-400 bg-blue-500/10 px-2 py-1 rounded">
                History: {imagePromptHistory.length}
              </span>
              <button
                onClick={() => {
                  setImagePromptHistory([]);
                  localStorage.removeItem('imagePromptHistory');
                  const clearMessage: Message = {
                    id: Date.now().toString(),
                    role: 'assistant',
                    content: 'History cleared',
                    timestamp: new Date(),
                  };
                  setMessages((prev) => [...prev, clearMessage]);
                }}
                className="text-xs text-gray-400 hover:text-white bg-gray-700 hover:bg-gray-600 px-2 py-1 rounded transition-colors"
                title="Clear prompt history"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar min-h-0">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-lg px-4 py-2 ${
                message.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-800 text-gray-100'
              }`}
            >
              <p className="text-lg whitespace-pre-wrap">{message.content}</p>

              {/* Field Suggestions */}
              {message.fieldSuggestions && Object.keys(message.fieldSuggestions).length > 0 && (
                <div className="mt-3 space-y-3">
                  {Object.entries(message.fieldSuggestions)
                    .filter(([fieldName]) => fieldName !== 'traits' && fieldName !== 'attributes')
                    .map(([fieldName, options]) => {
                      // Ensure options is an array
                      const optionsArray = Array.isArray(options) ? options : [];
                      if (optionsArray.length === 0) return null;
                      
                      return (
                        <div key={fieldName} className="border-t border-gray-700 pt-3">
                          <p className="text-sm text-gray-400 mb-2 font-medium">
                            Options for {fieldName}:
                          </p>
                          <div className="space-y-2">
                            {optionsArray.map((option, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between bg-gray-900/50 rounded px-3 py-2"
                              >
                                <span className="text-sm text-gray-300">{option}</span>
                                <button
                                  onClick={() => handleApplyFieldSuggestion(fieldName, option)}
                                  className="ml-3 px-3 py-1 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors"
                                >
                                  Apply
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}

              <p className="text-xs mt-1 opacity-70">
                {message.timestamp.toLocaleTimeString('ru-RU', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>
        ))}
        
        {/* Context Prompts for Image Generation */}
        {contextPrompts.length > 0 && !isLoading && (
          <div className="space-y-3 animate-fadeIn">
            <div className="flex items-center gap-2 text-sm text-blue-400">
              <Sparkles className="w-4 h-4" />
              <span className="font-medium">Try these prompts for generation:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {contextPrompts.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => handleSend(prompt)}
                  className="px-3 py-2 text-sm bg-gradient-to-r from-blue-600/20 to-purple-600/20 hover:from-blue-600/30 hover:to-purple-600/30 text-blue-300 hover:text-blue-200 border border-blue-500/30 hover:border-blue-400/50 rounded-lg transition-all hover:scale-105"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {(isLoading || isGeneratingImage) && (
          <div className="flex justify-start">
            <div className="bg-gray-800 text-gray-100 rounded-lg px-4 py-2">
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></span>
                  <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                  <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                </div>
                {isGeneratingImage && <span className="text-sm text-gray-400">Generating image...</span>}
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
        <div className="p-4">
        {showQuickActions && !isLoading && contextPrompts.length === 0 && !autoGenerateImage && (
            <div className="grid grid-cols-2 gap-x-5 gap-y-3 mb-3">
                {quickActions.map((action) => (
                    <button
                        key={action}
                        onClick={() => handleSend(action)}
                        className="px-3 py-3 text-md bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white border border-gray-700 hover:border-gray-600 rounded-[20px] transition-colors text-left flex flex-col items-start gap-1"
                    >
                        <div className="w-6 h-6 mb-5 rounded-full bg-gray-700 flex items-center justify-center text-xs text-gray-500">
                            <div className="w-4 h-4 text-[10px] rounded-full border border-white flex items-center justify-center text-white">
                                ?
                            </div>
                        </div>
                        <div className="text-xs text-gray-500">Fundamentals</div>
                        <div>{action}</div>
                    </button>
                ))}
            </div>
        )}
        </div>
      {/* Input */}
      <div className={`p-4 border-t flex-shrink-0 transition-all duration-300 ${
        isFocused ? 'border-blue-500/50 bg-gray-800/30' : 'border-gray-800'
      }`}>
        {/* Quick Actions - 2x2 Grid */}


        <div className="flex gap-3 items-center">
          <div className="flex-1">
            <Textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={
                imageGenerationMode
                  ? "Describe the image you want to create..."
                  : autoGenerateImage
                  ? "Enter a prompt to generate an image..."
                  : "Write a message..."
              }
              disabled={isLoading || isGeneratingImage}
              autoResize={true}
              minRows={1}
              maxRows={5}
              className={`!min-h-[42px] !py-2.5 !leading-tight transition-all duration-300 ${
                isFocused ? '!border-blue-500/50 !ring-2 !ring-blue-500/20' : ''
              }`}
            />
          </div>
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading || isGeneratingImage}
            className={`h-[42px] w-[42px] flex items-center justify-center disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded-lg transition-all flex-shrink-0 mb-2 ${
              isFocused
                ? 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg shadow-blue-500/30'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
            aria-label="Send message"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
});

AIChat.displayName = 'AIChat';
