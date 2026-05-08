import React, { useState, useRef, useEffect } from "react";
import { Shot } from "../types";
import { Sparkles, X, Plus } from "lucide-react";
import { SHOT_TYPES } from "./ShotTypeSelect";
import { CAMERA_ANGLE_OPTIONS } from "./CameraAngleSelect";
import { MOVEMENT_OPTIONS } from "./MovementSelect";
import { FOCAL_LENGTH_OPTIONS } from "./FocalLengthSelect";

interface AIPromptInputProps {
  shot: Shot;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

const COMMON_TAGS = [
  "High contrast",
  "Cinematic lighting",
  "8k resolution",
  "Masterpiece",
  "Extremely detailed",
  "Unreal Engine 5",
  "Studio lighting",
  "Volumetric lighting",
  "Photorealistic",
];

export function AIPromptInput({ shot, value, onChange, placeholder, className }: AIPromptInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Compute context-based tags
  const contextTags: string[] = [];
  if (shot.shotType && shot.shotType !== '无') contextTags.push(shot.shotType);
  if (shot.cameraAngle && shot.cameraAngle !== '无') contextTags.push(shot.cameraAngle);
  if (shot.movement && shot.movement !== '无') contextTags.push(shot.movement);
  if (shot.focalLength && shot.focalLength !== '无') contextTags.push(shot.focalLength);
  if (shot.notes && shot.notes.trim() !== '') {
    // Only add a truncated version of notes if it exists
    contextTags.push(shot.notes.length > 15 ? shot.notes.substring(0, 15) + "..." : shot.notes);
  }

  const handleAddTag = (tag: string) => {
    // Append tag to the end of prompt appropriately
    let newValue = value.trim();
    if (newValue && !newValue.endsWith(",")) {
      newValue += ", ";
    } else if (newValue && newValue.endsWith(",")) {
      newValue += " ";
    }
    newValue += tag;
    onChange(newValue);
  };

  return (
    <div className="w-full h-full relative" ref={containerRef}>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setIsFocused(true)}
        placeholder={placeholder}
        className={className}
      />
      
      {isFocused && (
        <div className="absolute z-[100] left-0 right-0 top-full mt-1 bg-[#2A2D31] border border-white/10 rounded-lg shadow-xl shadow-black/50 p-3 flex flex-col gap-3">
          <div className="flex items-center gap-2 border-b border-white/5 pb-2">
            <Sparkles size={14} className="text-emerald-400" />
            <span className="text-[11px] font-bold text-white/80">智能提示与建议</span>
          </div>
          
          {contextTags.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-[10px] text-white/50 font-bold tracking-wider uppercase">当前镜头参数</span>
              <div className="flex flex-wrap gap-2">
                {contextTags.map((tag, idx) => {
                  const isNotes = shot.notes && tag === (shot.notes.length > 15 ? shot.notes.substring(0, 15) + "..." : shot.notes);
                  return (
                    <button
                      key={'ctx' + idx}
                      onClick={() => handleAddTag(isNotes ? shot.notes : tag)}
                      className="px-2 py-1 text-[10px] bg-sky-500/10 text-sky-400 hover:bg-sky-500/20 active:bg-sky-500/30 rounded flex items-center gap-1 transition-colors border border-sky-500/20"
                    >
                      <Plus size={10} />
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <span className="text-[10px] text-white/50 font-bold tracking-wider uppercase">绘画质量辅助词</span>
            <div className="flex flex-wrap gap-2">
              {COMMON_TAGS.map((tag, idx) => (
                <button
                  key={'tag' + idx}
                  onClick={() => handleAddTag(tag)}
                  className="px-2 py-1 text-[10px] bg-white/5 hover:bg-white/10 active:bg-white/15 text-white/80 rounded flex items-center gap-1 transition-colors border border-white/10"
                >
                  <Plus size={10} />
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
