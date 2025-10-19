'use client';

import React, { useState, useRef, useEffect } from 'react';

interface ResizableSplitProps {
  leftPanel: React.ReactNode;
  rightPanel: React.ReactNode;
  minLeftWidth?: number; // in percentage
  maxLeftWidth?: number; // in percentage
  defaultLeftWidth?: number; // in percentage
}

export function ResizableSplit({
  leftPanel,
  rightPanel,
  minLeftWidth = 30,
  maxLeftWidth = 70,
  defaultLeftWidth = 50,
}: ResizableSplitProps) {
  const [leftWidth, setLeftWidth] = useState(defaultLeftWidth);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !containerRef.current) return;

      const container = containerRef.current;
      const containerRect = container.getBoundingClientRect();
      const newLeftWidth = ((e.clientX - containerRect.left) / containerRect.width) * 100;

      // Clamp the width between min and max
      const clampedWidth = Math.min(Math.max(newLeftWidth, minLeftWidth), maxLeftWidth);
      setLeftWidth(clampedWidth);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isDragging, minLeftWidth, maxLeftWidth]);

  const handleMouseDown = () => {
    setIsDragging(true);
  };

  return (
    <div ref={containerRef} className="flex h-full w-full relative">
      {/* Left Panel */}
      <div
        style={{ width: `${leftWidth}%` }}
        className="flex-shrink-0 overflow-hidden"
      >
        {leftPanel}
      </div>

      {/* Resizer */}
      <div
        onMouseDown={handleMouseDown}
        className={`w-2 bg-gray-800 hover:bg-blue-600 cursor-col-resize transition-all flex-shrink-0 relative group ${
          isDragging ? 'bg-blue-500 w-3' : ''
        }`}
      >
        {/* Visual indicator */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-1 h-16 bg-gray-600 group-hover:bg-gray-400 rounded-full flex items-center justify-center transition-colors">
            <div className="flex flex-col gap-1">
              <div className="w-0.5 h-1 bg-gray-400 group-hover:bg-white rounded-full"></div>
              <div className="w-0.5 h-1 bg-gray-400 group-hover:bg-white rounded-full"></div>
              <div className="w-0.5 h-1 bg-gray-400 group-hover:bg-white rounded-full"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 overflow-hidden">
        {rightPanel}
      </div>
    </div>
  );
}

