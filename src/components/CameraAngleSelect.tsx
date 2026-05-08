import React, { useState, useRef, useEffect } from 'react';

export const CAMERA_ANGLE_OPTIONS = [
  "视平", "高位俯拍", "低位仰拍", "斜拍", "越肩", "鸟瞰", "昆虫视角"
];

export const CameraAngleIcon = ({ label, className = "" }: { label: string, className?: string }) => {
  if (label === "斜拍") {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" className={className}>
        <g transform="rotate(20 12 12)">
          <rect x="3" y="5" width="18" height="14" rx="1.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M3 12 h18 M12 5 v14" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
        </g>
      </svg>
    )
  }

  const getTransform = () => {
    switch (label) {
      case "视平": return "rotate(0 16 12)";
      case "高位俯拍": return "rotate(-40 16 12)";
      case "低位仰拍": return "rotate(40 16 12)";
      case "鸟瞰": return "rotate(-90 16 12)";
      case "昆虫视角": return "rotate(90 16 12)";
      case "越肩": return "rotate(0 16 12)";
      default: return "rotate(0 16 12)";
    }
  };

  return (
    <svg width="16" height="16" viewBox="0 0 24 24" className={className}>
      <g transform={getTransform()}>
        <rect x="2" y="9" width="6" height="6" rx="1" fill="currentColor"/>
        <path d="M8 10.5 L12 9 v6 L8 13.5 Z" fill="currentColor"/>
      </g>
      
      {label === "鸟瞰" || label === "昆虫视角" ? (
         <g fill="currentColor">
           <circle cx="16" cy="12" r="3" />
           <rect x="13.5" y="9" width="5" height="2" rx="0.5" />
         </g>
      ) : (
         <g fill="currentColor">
           <circle cx="16" cy="8" r="2.5" />
           <path d="M16 11 c-2 0 -3 1 -3 3 v7 h6 v-7 C19 12 18 11 16 11 Z" />
         </g>
      )}

      {label === "越肩" && (
        <path d="M0 24 c0 -6 3 -10 6 -10 c2 0 3 1 4 3 v7 z" fill="currentColor" opacity="0.5" />
      )}
    </svg>
  );
};

interface CameraAngleSelectProps {
  value: string;
  onChange: (val: string) => void;
}

export function CameraAngleSelect({ value, onChange }: CameraAngleSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selectedLabel = value || CAMERA_ANGLE_OPTIONS[0];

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
        <CameraAngleIcon label={selectedLabel} className="shrink-0 text-emerald-400" />
        <span className="truncate max-w-[60px]" title={selectedLabel}>{selectedLabel}</span>
      </button>

      {isOpen && (
        <div className="absolute z-50 top-full left-1/2 -translate-x-1/2 mt-1 w-28 max-h-48 overflow-y-auto custom-scrollbar bg-[#2A2D31] border border-white/10 rounded-md shadow-xl">
          {CAMERA_ANGLE_OPTIONS.map((label) => {
            const isSelected = value === label;
            return (
              <button
                key={label}
                onClick={() => {
                  onChange(label);
                  setIsOpen(false);
                }}
                className={`flex items-center gap-2 w-full px-2.5 py-1.5 text-left text-[11px] hover:bg-white/5 transition-colors ${isSelected ? 'text-emerald-400 bg-emerald-500/10' : 'text-white/80'}`}
              >
                <CameraAngleIcon label={label} className="shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
