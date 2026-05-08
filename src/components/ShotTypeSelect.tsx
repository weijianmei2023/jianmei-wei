import React, { useState, useRef, useEffect } from 'react';

export const SHOT_TYPES = [
  "大远景", "远景", "全景", "中全景", "中景", "中近景", "近景", "特写", "大特写"
];

const getShotTypeViewBox = (label: string) => {
  switch (label) {
    case "大远景": return "-24 -11 72 72";
    case "远景": return "-12 -3 48 48";
    case "全景": return "-4 0 32 32";
    case "中全景": return "0 1 24 24";
    case "中景": return "3 2 18 18";
    case "中近景": return "5.5 2.5 13 13";
    case "近景": return "6.5 2.5 11 11";
    case "特写": return "8 2.5 8 8";
    case "大特写": return "9 3.5 6 4";
    default: return "-4 0 32 32";
  }
};

export const ShotTypeIcon = ({ label, className = "" }: { label: string, className?: string }) => (
  <svg 
    width="16" height="16" 
    viewBox={getShotTypeViewBox(label)} 
    className={`overflow-hidden border-2 border-current rounded-[3px] ${className}`}
  >
    <g fill="currentColor">
      <circle cx="12" cy="5" r="2.5" />
      <path d="M16 10 h-8 C6 10 4 12 4 15 v7 h4 v-9 h8 v9 h4 v-7 c0 -3 -2 -5 -4 -5 z" />
    </g>
  </svg>
);

interface ShotTypeSelectProps {
  value: string;
  onChange: (val: string) => void;
}

export function ShotTypeSelect({ value, onChange }: ShotTypeSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selectedLabel = value || SHOT_TYPES[2];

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
        <ShotTypeIcon label={selectedLabel} className="shrink-0 text-sky-400" />
        <span className="truncate max-w-[60px]" title={selectedLabel}>{selectedLabel}</span>
      </button>

      {isOpen && (
        <div className="absolute z-50 top-full left-1/2 -translate-x-1/2 mt-1 w-28 max-h-48 overflow-y-auto custom-scrollbar bg-[#2A2D31] border border-white/10 rounded-md shadow-xl">
          {SHOT_TYPES.map((label) => {
            const isSelected = value === label;
            return (
              <button
                key={label}
                onClick={() => {
                  onChange(label);
                  setIsOpen(false);
                }}
                className={`flex items-center gap-2 w-full px-2.5 py-1.5 text-left text-[11px] hover:bg-white/5 transition-colors ${isSelected ? 'text-sky-400 bg-sky-500/10' : 'text-white/80'}`}
              >
                <ShotTypeIcon label={label} className="shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
