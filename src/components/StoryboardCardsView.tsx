import React from "react";
import { StoryboardItem, Shot } from "@/src/types";
import { Film, Clock } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { MOVEMENT_OPTIONS } from "./MovementSelect";
import { ShotTypeIcon } from "./ShotTypeSelect";
import { CameraAngleIcon } from "./CameraAngleSelect";
import { FocalLengthIcon } from "./FocalLengthSelect";

interface StoryboardCardsViewProps {
  shots: StoryboardItem[];
  selectedAspectRatio: string;
  projectName?: string;
  synopsis?: string;
}

export default function StoryboardCardsView({ 
  shots, 
  selectedAspectRatio,
  projectName,
  synopsis
}: StoryboardCardsViewProps) {
  const onlyShots = shots.filter(s => s.type === "shot") as Shot[];
  const shotCount = onlyShots.length;
  const totalDuration = onlyShots.reduce((acc, s) => acc + (s.duration || 0), 0);

  return (
    <div id="storyboard-cards-capture-area" className="w-full h-full overflow-y-auto bg-transparent p-8 text-white custom-scrollbar">
      {/* Header */}
      <div className="flex flex-col gap-6 mb-12">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 bg-sky-500/20 rounded-xl flex items-center justify-center border border-sky-500/30">
                <Film size={20} className="text-sky-400" />
             </div>
             <h1 className="text-3xl font-black text-white tracking-tighter">预览故事版</h1>
          </div>
          <div className="h-px w-24 bg-sky-500/50 mt-1" />
        </div>

        <div className="bg-[#1E2023]/50 rounded-2xl border border-white/5 p-6 flex flex-col gap-4">
           <div className="flex flex-col gap-1">
              <h2 className="text-2xl font-bold text-white tracking-tight">{projectName || "未命名项目"}</h2>
              <div className="flex items-center gap-4 text-xs font-medium text-white/40">
                <div className="flex items-center gap-1.5 bg-[#2A2D31] px-2.5 py-1 rounded-md border border-white/5">
                  <Film size={14} className="text-sky-400/70" />
                  <span>镜头数: {shotCount} 拍</span>
                </div>
                <div className="flex items-center gap-1.5 bg-[#2A2D31] px-2.5 py-1 rounded-md border border-white/5">
                  <Clock size={14} className="text-amber-400/70" />
                  <span>总时长: {totalDuration} 秒</span>
                </div>
              </div>
           </div>
           
           {synopsis && (
             <div className="flex flex-col gap-2 pt-4 border-t border-white/5">
                <h3 className="text-xs font-bold text-white/30 uppercase tracking-widest">故事梗概</h3>
                <p className="text-sm leading-relaxed text-white/70 max-w-4xl">{synopsis}</p>
             </div>
           )}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 auto-rows-fr">
        {onlyShots.map((shot, idx) => (
          <div 
            key={shot.id} 
            className="bg-[#1E2023] rounded-xl border border-white/5 p-3 pb-4 flex flex-col transition-all shadow-sm group hover:border-[#38BDF8]/50 h-full"
          >
            {/* Visual Area */}
            <div 
              style={(!shot.visualUrls || shot.visualUrls.length <= 1) ? { aspectRatio: selectedAspectRatio.replace(':', '/') } : undefined}
              className="w-full bg-[#2A2D31] rounded-lg flex flex-col justify-center overflow-hidden mb-3 relative shrink-0 border border-white/5"
            >
              {(() => {
                const images = shot.visualUrls?.length ? shot.visualUrls : shot.visualUrl ? [shot.visualUrl] : [];
                return images.length > 0 ? (
                  <div className={cn("w-full h-full", images.length > 1 ? "flex flex-col gap-1" : "")}>
                    {images.map((img, idx) => (
                      <img key={idx} src={img} alt="visual" className={cn("w-full", images.length > 1 ? "h-auto object-cover" : "h-full object-cover")} />
                    ))}
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center min-h-[160px]">
                    <span className="text-white/40 font-bold text-sm">未添加图片</span>
                  </div>
                );
              })()}
            </div>

            {/* Meta Row */}
            <div className="flex items-center flex-wrap gap-1.5 mb-3 px-1">
              <span className="bg-[#2A2D31] text-white/50 text-xs font-bold px-2 py-0.5 rounded-full border border-white/5 shrink-0">
                镜头{shot.shotNumber || idx + 1}
              </span>
              
              {shot.duration !== undefined && shot.duration > 0 && (
                <span className="bg-[#2A2D31] text-white/80 text-[11px] font-bold px-2 py-0.5 rounded border border-white/5 shrink-0">
                  {shot.duration}s
                </span>
              )}
              
              {shot.shotType && (
                <span className="flex items-center gap-1.5 text-[11px] bg-[#2A2D31] text-[#38BDF8] px-2 py-0.5 rounded border border-[#38BDF8]/20 shrink-0">
                  <ShotTypeIcon label={shot.shotType} className="w-3.5 h-3.5" />
                  {shot.shotType}
                </span>
              )}
              
              {shot.cameraAngle && (
                <span className="flex items-center gap-1.5 text-[11px] bg-[#2A2D31] text-amber-400 px-2 py-0.5 rounded border border-amber-400/20 shrink-0">
                  <CameraAngleIcon label={shot.cameraAngle} className="w-3.5 h-3.5" />
                  {shot.cameraAngle}
                </span>
              )}
              
              {shot.movement && (
                <span className="flex items-center gap-1 text-[11px] bg-[#2A2D31] text-indigo-400 px-2 py-0.5 rounded border border-indigo-400/20 shrink-0">
                  {(() => {
                    const matchedOption = MOVEMENT_OPTIONS.find(opt => opt.label === shot.movement) || MOVEMENT_OPTIONS.find(opt => shot.movement?.includes(opt.label.replace(/^\d+\./, '')));
                    const Icon = matchedOption?.icon;
                    return (
                      <>
                        {Icon && <Icon size={12} className="shrink-0" />}
                        {shot.movement.replace(/^\d+\./, '')}
                      </>
                    );
                  })()}
                </span>
              )}
              
              {shot.focalLength && (
                <span className="flex items-center gap-1.5 text-[11px] bg-[#2A2D31] text-emerald-400 px-2 py-0.5 rounded border border-emerald-400/20 shrink-0">
                  <FocalLengthIcon label={shot.focalLength} className="w-3.5 h-3.5" />
                  {shot.focalLength}
                </span>
              )}
            </div>

            {/* Content Area */}
            <div className="flex flex-col gap-3 flex-1 overflow-hidden px-1">
              {(shot.content || (!shot.content && !shot.dialogue && !shot.notes)) && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-[12px] font-bold text-white/40 tracking-widest uppercase">内容</span>
                  <div className="text-[13px] font-normal text-white/90 leading-[19.5px] whitespace-pre-wrap break-words">
                    {shot.content || <span className="text-white/40 font-normal">暂无内容</span>}
                  </div>
                </div>
              )}

              {shot.dialogue && (
                <div className="flex flex-col gap-1.5 mt-auto">
                  <span className="text-[12px] font-bold text-white/40 tracking-widest uppercase">台词</span>
                  <div className="bg-[#2A2D31] text-white/70 text-[13px] leading-[19.5px] px-3 py-2 rounded-lg border border-white/5 whitespace-pre-wrap break-words">
                    {shot.dialogue}
                  </div>
                </div>
              )}

              {!(shot.content && shot.dialogue) && shot.notes && (
                <div className="flex flex-col gap-1.5 mt-auto">
                  <span className="text-[12px] font-bold text-white/40 tracking-widest uppercase">备注</span>
                  <div className="bg-[#2A2D31]/50 text-white/80 text-[13px] leading-[19.5px] px-3 py-2 rounded-lg border border-white/5 border-dashed whitespace-pre-wrap break-words">
                    {shot.notes}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
