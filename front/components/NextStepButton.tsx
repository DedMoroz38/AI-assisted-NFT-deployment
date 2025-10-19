'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from './ui/Button';

interface NextStepButtonProps {
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  form?: string;
}

export function NextStepButton({ onClick, type = 'submit', disabled = false, form }: NextStepButtonProps) {
  return (
    <div className="flex justify-end gap-3">
      <Button 
        type={type} 
        variant="primary" 
        size="lg"
        onClick={onClick}
        disabled={disabled}
        form={form}
      >
        Next
        <ArrowRight className="ml-2 w-5 h-5" />
      </Button>
    </div>
  );
}

