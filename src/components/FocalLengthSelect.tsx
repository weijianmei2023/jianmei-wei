import React, { useState, useRef, useEffect } from 'react';

export const FOCAL_LENGTH_OPTIONS = [
  "14mm", "18mm", "24mm", "35mm", "50mm", "85mm", "100mm", "135mm"
];

export const FocalLengthIcon = ({ label, className = "" }: { label: string, className?: string }) => {
  const angles: Record<string, number> = {
    "14mm": 104,
    "18mm": 90,
    "24mm": 74,
    "35mm": 54,
    "50mm": 40,
    "85mm": 24,
    "100mm": 20,
    "135mm": 15,
  };
  const angle = angles[label] || 47;
  const halfAngle = (angle / 2) * (Math.PI / 180);
  const R = 15;
  const x0 = 8;
  const y0 = 12;
  const x1 = x0 + R * Math.cos(halfAngle);
  const y1 = y0 - R * Math.sin(halfAngle);
  const x2 = x0 + R * Math.cos(halfAngle);
  const y2 = y0 + R * Math.sin(halfAngle);

  const conePath = `M ${x0} ${y0} L ${x1} ${y1} A ${R} ${R} 0 0 1 ${x2} ${y2} Z`;

  return (
    <svg width="16" height="16" viewBox="0 0 24 24" className={className}>
      <path d={conePath} fill="currentColor" opacity="0.25" />
      <path d={`M ${x0} ${y0} L ${x1} ${y1} M ${x0} ${y0} L ${x2} ${y2}`} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      
      <rect x="2" y="9" width="4" height="6" rx="1" fill="currentColor"/>
      <path d="M6 10 L9 9 v6 L6 14 Z" fill="currentColor"/>
    </svg>
  );
};

interface FocalLengthSelectProps {
  value: string;
  onChange: (val: string) => void;
}

export function FocalLengthSelect({ value, onChange }: FocalLengthSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selectedLabel = value || FOCAL_LENGTH_OPTIONS[3];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative w-full" ref={ref}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-center gap-1.5 w-full bg-transparent text-[11px] text-white/80 hover:text-white hover:bg-white/5 rounded py-1 transition-colors outline-none"
      >
        <FocalLengthIcon label={selectedLabel} className="shrink-0 text-amber-400" />
        <span className="truncate max-w-[60px]" title={selectedLabel}>{selectedLabel}</span>
      </button>

      {isOpen && (
        <div className="absolute z-50 top-full left-1/2 -translate-x-1/2 mt-1 w-24 max-h-48 overflow-y-auto custom-scrollbar bg-[#2A2D31] border border-white/10 rounded-md shadow-xl">
          {FOCAL_LENGTH_OPTIONS.map((label) => {
            const isSelected = value === label;
            return (
              <button
                key={label}
                onClick={() => {
                  onChange(label);
                  setIsOpen(false);
                }}
                className={`flex items-center gap-2 w-full px-2.5 py-1.5 text-left text-[11px] hover:bg-white/5 transition-colors ${isSelected ? 'text-amber-400 bg-amber-500/10' : 'text-white/80'}`}
              >
                <FocalLengthIcon label={label} className="shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
