import React, { forwardRef, useEffect, useRef, useImperativeHandle } from 'react';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  autoResize?: boolean;
  minRows?: number;
  maxRows?: number;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, helperText, className = '', autoResize = false, minRows = 3, maxRows = 10, onChange, onInput, ...props }, ref) => {
    const internalRef = useRef<HTMLTextAreaElement>(null);
    
    // Merge external ref with internal ref
    useImperativeHandle(ref, () => internalRef.current!);

    const adjustHeight = () => {
      const textarea = internalRef.current;
      if (!textarea || !autoResize) return;

      // Calculate line height and padding
      const computedStyle = window.getComputedStyle(textarea);
      const lineHeight = parseInt(computedStyle.lineHeight);
      const paddingTop = parseInt(computedStyle.paddingTop);
      const paddingBottom = parseInt(computedStyle.paddingBottom);
      
      const minHeight = lineHeight * minRows + paddingTop + paddingBottom;
      const maxHeight = lineHeight * maxRows + paddingTop + paddingBottom;
      
      // If textarea is empty or only whitespace, set to min height immediately
      if (!textarea.value || textarea.value.length === 0) {
        textarea.style.height = `${minHeight}px`;
        textarea.style.overflowY = 'hidden';
        return;
      }

      // Reset height to minimal to get the correct scrollHeight
      textarea.style.height = '0px';
      
      // Set new height based on content
      const contentHeight = textarea.scrollHeight;
      const newHeight = Math.min(Math.max(contentHeight, minHeight), maxHeight);
      textarea.style.height = `${newHeight}px`;
      
      // Handle overflow for max height
      if (contentHeight > maxHeight) {
        textarea.style.overflowY = 'auto';
      } else {
        textarea.style.overflowY = 'hidden';
      }
    };

    useEffect(() => {
      // Use requestAnimationFrame to ensure DOM is updated
      requestAnimationFrame(() => {
        adjustHeight();
      });
    }, [props.value, autoResize, minRows, maxRows]);

    // Adjust height on mount
    useEffect(() => {
      // Small delay to ensure textarea is fully rendered
      const timer = setTimeout(() => {
        adjustHeight();
      }, 0);
      return () => clearTimeout(timer);
    }, []);

    const handleInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
      // Immediate adjustment
      requestAnimationFrame(() => {
        adjustHeight();
      });
      if (onInput) {
        onInput(e);
      }
    };

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      // Immediate adjustment
      requestAnimationFrame(() => {
        adjustHeight();
      });
      if (onChange) {
        onChange(e);
      }
    };

    return (
      <div className="w-full">
        {label && (
          <label className="block text-sm font-medium text-gray-300 mb-2">
            {label}
          </label>
        )}
        <textarea
          ref={internalRef}
          onChange={handleChange}
          onInput={handleInput}
          rows={autoResize ? minRows : undefined}
          className={`w-full px-4 py-3 bg-gray-900 border ${
            error ? 'border-red-500' : 'border-gray-700'
          } text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
            autoResize ? 'resize-none overflow-hidden' : 'resize-vertical min-h-[100px]'
          } ${className}`}
          {...props}
        />
        {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        {helperText && !error && (
          <p className="mt-1 text-sm text-gray-500">{helperText}</p>
        )}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';
