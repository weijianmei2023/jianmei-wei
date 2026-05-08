import React, { useState, useRef, useEffect } from 'react';
import { 
  Camera, ArrowRightLeft, MoveUp, MoveDown, MoveHorizontal, Footprints, 
  ArrowDownToLine, ArrowUpToLine, ArrowUp, ArrowDown, ZoomIn, ZoomOut, 
  Orbit, RotateCw, Activity 
} from 'lucide-react';

export const MOVEMENT_OPTIONS = [
  { label: "1.静态镜头", icon: Camera },
  { label: "2.左右摇镜", icon: ArrowRightLeft },
  { label: "3.推进运镜", icon: MoveUp },
  { label: "4.拉远运镜", icon: MoveDown },
  { label: "5.平移运镜", icon: MoveHorizontal },
  { label: "6.跟随运镜", icon: Footprints },
  { label: "7.俯拍运镜", icon: ArrowDownToLine },
  { label: "8.仰拍运镜", icon: ArrowUpToLine },
  { label: "9.上升运镜", icon: ArrowUp },
  { label: "10.下降运镜", icon: ArrowDown },
  { label: "11.变焦推进", icon: ZoomIn },
  { label: "12.变焦拉远", icon: ZoomOut },
  { label: "13.环绕运镜", icon: Orbit },
  { label: "14.旋转运镜", icon: RotateCw },
  { label: "15.晃动运镜", icon: Activity }
];

interface MovementSelectProps {
  value: string;
  onChange: (val: string) => void;
}

export function MovementSelect({ value, onChange }: MovementSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selectedOption = MOVEMENT_OPTIONS.find(o => o.label === value) || MOVEMENT_OPTIONS[0];
  const Icon = selectedOption.icon;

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
        <Icon size={12} className="shrink-0" />
        <span className="truncate max-w-[60px]" title={selectedOption.label.replace(/^\d+\./, '')}>{selectedOption.label.replace(/^\d+\./, '')}</span>
      </button>

      {isOpen && (
        <div className="absolute z-50 top-full left-1/2 -translate-x-1/2 mt-1 w-32 max-h-48 overflow-y-auto custom-scrollbar bg-[#2A2D31] border border-white/10 rounded-md shadow-xl">
          {MOVEMENT_OPTIONS.map((opt) => {
            const OptionIcon = opt.icon;
            const isSelected = value === opt.label;
            return (
              <button
                key={opt.label}
                onClick={() => {
                  onChange(opt.label);
                  setIsOpen(false);
                }}
                className={`flex items-center gap-2 w-full px-2.5 py-1.5 text-left text-[11px] hover:bg-white/5 transition-colors ${isSelected ? 'text-sky-400 bg-sky-500/10' : 'text-white/80'}`}
              >
                <OptionIcon size={12} className="shrink-0" />
                <span className="truncate">{opt.label.replace(/^\d+\./, '')}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
