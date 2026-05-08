/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { 
  Plus, 
  Trash2, 
  Image as ImageIcon, 
  Sparkles, 
  Loader2, 
  Play, 
  Upload,
  ChevronDown,
  ChevronRight,
  GripVertical,
  MoreHorizontal,
  Film,
  Clock,
  RefreshCcw,
  ArrowUp,
  ArrowDown
} from "lucide-react";
import { Shot, Scene, StoryboardItem, ColumnVisibility } from "@/src/types";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/src/lib/utils";
import { generateImage, generateSynopsis } from "@/src/services/ai";
import ImageCropperModal from "./ImageCropperModal";
import { MovementSelect } from "./MovementSelect";
import { ShotTypeSelect, SHOT_TYPES } from "./ShotTypeSelect";
import { CameraAngleSelect, CAMERA_ANGLE_OPTIONS } from "./CameraAngleSelect";
import { FocalLengthSelect, FOCAL_LENGTH_OPTIONS } from "./FocalLengthSelect";
import { AIPromptInput } from "./AIPromptInput";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';

interface StoryboardEditorProps {
  projectName: string;
  synopsis: string;
  setSynopsis: (s: string) => void;
  projectImages: string[];
  setProjectImages: React.Dispatch<React.SetStateAction<string[]>>;
  projectImageTexts: string[];
  setProjectImageTexts: React.Dispatch<React.SetStateAction<string[]>>;
  shots: StoryboardItem[];
  setShots: React.Dispatch<React.SetStateAction<StoryboardItem[]>>;
  visibleColumns: ColumnVisibility;
  colWidths: number[];
  setColWidths: (widths: number[]) => void;
  rowHeights: Record<string, number>;
  setRowHeights: (heights: Record<string, number> | ((prev: Record<string, number>) => Record<string, number>)) => void;
  defaultRowHeight: number;
  selectedAspectRatio: string;
}

const COLUMNS = [
  { key: "shotNumber", name: "镜号" },
  { key: "duration", name: "时长 (S)" },
  { key: "visual", name: "画面" },
  { key: "content", name: "内容" },
  { key: "aiPrompt", name: "AI 提示词" },
  { key: "dialogue", name: "台词/旁白" },
  { key: "musicSfx", name: "音乐/音效" },
  { key: "shotType", name: "景别" },
  { key: "cameraAngle", name: "角度" },
  { key: "movement", name: "运镜" },
  { key: "focalLength", name: "焦段" },
  { key: "notes", name: "备注" },
  { key: "actions", name: "" },
];

export const DEFAULT_WIDTHS = [40, 60, 60, 500, 200, 200, 200, 150, 100, 100, 100, 100, 200, 50];

interface SortableRowProps {
  shot: Shot;
  gridStyle: any;
  rowHeight: number;
  defaultRowHeight: number;
  updateShot: (id: string, field: keyof Shot, value: any) => void;
  deleteShot: (id: string) => void;
  handleGenerateImage: (shot: Shot) => void;
  handleRowResize: (shotId: string, startY: number, startHeight: number) => void;
  loadingShotId: string | null;
  onInsertAfter: (shot: Shot) => void;
  onInsertBefore: (shot: Shot) => void;
  onDuplicate: (shot: Shot) => void;
  onToggleSceneGroup: (shot: Shot) => void;
  visibleColumns: ColumnVisibility;
  selectedAspectRatio: string;
  isSubItem?: boolean;
  handleImageUpload: (shotId: string, e: React.ChangeEvent<HTMLInputElement>, replaceIdx?: number) => void;
  isSelected?: boolean;
  onSelect?: () => void;
  zIndex?: number;
}

function SortableRow({ 
  shot, 
  gridStyle, 
  rowHeight, 
  defaultRowHeight,
  updateShot, 
  deleteShot, 
  handleGenerateImage, 
  handleRowResize,
  loadingShotId,
  onInsertAfter,
  onInsertBefore,
  onDuplicate,
  onToggleSceneGroup,
  visibleColumns,
  selectedAspectRatio,
  isSubItem,
  handleImageUpload,
  isSelected,
  onSelect,
  zIndex
}: SortableRowProps) {
  const [showShotMenu, setShowShotMenu] = useState(false);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: shot.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : (zIndex ?? 0),
    position: 'relative' as const,
    paddingLeft: isSubItem ? "20px" : "0px",
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style}
      onClick={onSelect}
      className={cn(
        "bg-white/[0.02] border-b border-white/5 group flex-shrink-0 transition-colors hover:bg-white/[0.05] focus-within:bg-sky-500/[0.05] relative",
        isDragging && "opacity-80 scale-[0.99] shadow-2xl z-50 backdrop-blur-md"
      )}
    >
      <div 
        style={{ ...gridStyle, minHeight: rowHeight || defaultRowHeight }}
      >
        {/* Handle / Menu Column */}
        {(visibleColumns as any).sort !== false && (
          <div className={cn(
            "flex items-center justify-center text-white transition-colors bg-white/5 relative group/handle",
            isSubItem && "border-l-4 border-sky-500/20"
          )}>
            <button 
              onContextMenu={(e) => {
                e.preventDefault();
                setShowShotMenu(true);
              }}
              {...attributes} 
              {...listeners}
              className="w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing"
            >
              <div className="w-3.5 flex flex-col gap-0.5 pointer-events-none">
                <div className="h-[2px] bg-white" />
                <div className="h-[2px] bg-white" />
                <div className="h-[2px] bg-white" />
              </div>
            </button>

            <AnimatePresence>
              {showShotMenu && (
                <>
                  <div 
                    className="fixed inset-0 z-[80]" 
                    onClick={() => setShowShotMenu(false)} 
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setShowShotMenu(false);
                    }}
                  />
                  <motion.div
                    initial={{ opacity: 0, x: 10, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 10, scale: 0.95 }}
                    className="absolute left-full top-0 ml-2 w-44 bg-[#1A1A1A] border border-[#252525] rounded-lg shadow-2xl z-[90] p-1 overflow-hidden"
                  >
                    {[
                      { label: "向前插入镜头", onClick: () => onInsertBefore(shot) },
                      { label: "向后插入镜头", onClick: () => onInsertAfter(shot) },
                      { label: "移动镜头...", onClick: () => {}, disabled: true },
                      { label: "复制镜头...", onClick: () => onDuplicate(shot) },
                      { 
                        label: shot.sceneId ? "从场次中移除" : "添加到场次", 
                        onClick: () => onToggleSceneGroup(shot)
                      },
                      { label: "删除", onClick: () => deleteShot(shot.id), danger: true },
                    ].map((item, idx) => (
                      <React.Fragment key={idx}>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!item.disabled) {
                              item.onClick();
                              setShowShotMenu(false);
                            }
                          }}
                          className={cn(
                            "w-full text-left px-3 py-2 text-[11px] transition-colors flex items-center justify-between",
                            item.danger ? "text-red-400 hover:bg-red-500/10" : "text-[#AAA] hover:bg-[#252525]",
                            item.disabled && "opacity-50 cursor-default hover:bg-transparent"
                          )}
                        >
                          <span>{item.label}</span>
                          {item.disabled && <span className="text-[9px] opacity-70">(拖拽移动)</span>}
                        </button>
                        {(idx === 1 || idx === 3) && <div className="h-[1px] bg-[#252525] my-1 mx-1" />}
                      </React.Fragment>
                    ))}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        )}

      {/* Shot Number */}
      {visibleColumns.shotNumber && (
        <div className="p-2 border-l border-white/5 flex items-center justify-center bg-white/[0.01]">
          <input 
            value={shot.shotNumber} 
            onChange={(e) => updateShot(shot.id, "shotNumber", e.target.value)}
            className="w-full bg-transparent text-center text-sm font-bold focus:outline-none text-white/50 focus:text-white transition-colors"
          />
        </div>
      )}

      {/* Duration */}
      {visibleColumns.duration && (
        <div className="p-2 border-l border-white/5 flex items-center justify-center group/duration bg-white/[0.01]">
          <div className="flex items-center justify-center w-full bg-black/20 rounded-lg px-1 py-1 relative border border-white/5">
            <input 
              type="number"
              value={shot.duration} 
              onChange={(e) => updateShot(shot.id, "duration", parseInt(e.target.value) || 0)}
              className="w-full bg-transparent text-center text-sm focus:outline-none text-sky-400 font-mono font-bold [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
            <span className="text-[10px] text-white/30 absolute right-2">s</span>
          </div>
        </div>
      )}

      {/* Visual Cell */}
      {visibleColumns.visual && (
        <div className="p-3 border-l border-white/5 flex items-center justify-center overflow-hidden">
          {(() => {
             const images = shot.visualUrls?.length ? shot.visualUrls : shot.visualUrl ? [shot.visualUrl] : [];
             const hasMultiple = images.length > 1;

             return (
               <div 
                 style={!hasMultiple ? { aspectRatio: selectedAspectRatio.replace(':', '/') } : undefined}
                 className={cn(
                   "w-full bg-black/40 rounded-xl flex flex-col justify-center border border-white/10 hover:border-sky-500/50 transition-all cursor-pointer relative shadow-inner",
                   images.length > 0 && "border-white/20 shadow-none",
                   !hasMultiple && "items-center group/visual overflow-hidden",
                   hasMultiple && ""
                 )}
               >
                 {images.length > 0 ? (
                   <>
                     <div className={cn("w-full", hasMultiple ? "flex flex-col gap-2 p-1" : "h-full")}>
                        {images.map((img, idx) => (
                          <div key={idx} className={cn("relative group/img flex-shrink-0 w-full", hasMultiple ? "rounded overflow-hidden" : "h-full")}>
                            <img 
                              src={img} 
                              alt={`visual-${idx}`} 
                              className={cn("w-full block", hasMultiple ? "h-auto object-cover" : "h-full object-cover")} 
                              referrerPolicy="no-referrer"
                            />
                            {/* Hover overlay for individual image */}
                            {hasMultiple && (
                              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center gap-1 z-10">
                                {idx > 0 && (
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const newUrls = [...images];
                                      [newUrls[idx - 1], newUrls[idx]] = [newUrls[idx], newUrls[idx - 1]];
                                      updateShot(shot.id, "visualUrls", newUrls);
                                      updateShot(shot.id, "visualUrl", newUrls[0] || "");
                                    }}
                                    className="p-1.5 bg-zinc-800/80 rounded text-white hover:bg-zinc-700 transition-colors shadow-lg"
                                    title="上移"
                                  >
                                    <ArrowUp size={12} />
                                  </button>
                                )}
                                {idx < images.length - 1 && (
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const newUrls = [...images];
                                      [newUrls[idx], newUrls[idx + 1]] = [newUrls[idx + 1], newUrls[idx]];
                                      updateShot(shot.id, "visualUrls", newUrls);
                                      updateShot(shot.id, "visualUrl", newUrls[0] || "");
                                    }}
                                    className="p-1.5 bg-zinc-800/80 rounded text-white hover:bg-zinc-700 transition-colors shadow-lg"
                                    title="下移"
                                  >
                                    <ArrowDown size={12} />
                                  </button>
                                )}
                                <label className="p-1.5 bg-zinc-800/80 rounded text-white hover:bg-zinc-700 transition-colors shadow-lg cursor-pointer" title="替换/追加图片">
                                  <Upload size={12} />
                                  <input 
                                    type="file" 
                                    accept="image/*" 
                                    multiple
                                    className="hidden" 
                                    onChange={(e) => handleImageUpload(shot.id, e, idx)}
                                  />
                                </label>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const newUrls = images.filter((_, i) => i !== idx);
                                    updateShot(shot.id, "visualUrls", newUrls);
                                    updateShot(shot.id, "visualUrl", newUrls[0] || "");
                                  }}
                                  className="p-1.5 bg-red-900/80 rounded text-white hover:bg-red-800 transition-colors shadow-lg"
                                  title="删除图片"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                        {hasMultiple && (
                           <div className="flex gap-2 w-full mt-1">
                             <button 
                               onClick={() => handleGenerateImage(shot)}
                               disabled={loadingShotId === shot.id}
                               className="flex-1 flex items-center justify-center gap-2 py-3 bg-white/5 hover:bg-white/10 border border-white/10 border-dashed rounded text-[10px] text-white/50 hover:text-white transition-all cursor-pointer"
                             >
                               {loadingShotId === shot.id ? (
                                 <Loader2 size={12} className="animate-spin" />
                               ) : (
                                 <Sparkles size={12} />
                               )}
                               <span className="font-bold uppercase tracking-wider">生成画面</span>
                             </button>
                             <label className="flex-1 flex items-center justify-center gap-2 py-3 bg-white/5 hover:bg-white/10 border border-white/10 border-dashed rounded text-[10px] text-white/50 hover:text-white transition-all cursor-pointer">
                               <Plus size={12} />
                               <span className="font-bold uppercase tracking-wider">添加图片</span>
                               <input 
                                 type="file" 
                                 accept="image/*" 
                                 multiple
                                 className="hidden" 
                                 onChange={(e) => handleImageUpload(shot.id, e)}
                               />
                             </label>
                           </div>
                        )}
                     </div>
                     {!hasMultiple && (
                       <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/visual:opacity-100 transition-opacity flex items-center justify-center gap-3 z-10">
                         <button 
                           onClick={() => handleGenerateImage(shot)}
                           className="p-2 bg-zinc-800 rounded-full text-white hover:bg-zinc-700 transition-colors shadow-lg"
                           title="重新生成"
                         >
                           <Sparkles size={14} />
                         </button>
                         <label className="p-2 bg-zinc-800 rounded-full text-white hover:bg-zinc-700 transition-colors shadow-lg cursor-pointer" title="上传本地图片">
                           <Upload size={14} />
                           <input 
                             type="file" 
                             accept="image/*" 
                             multiple
                             className="hidden" 
                             onChange={(e) => handleImageUpload(shot.id, e)}
                           />
                         </label>
                         <button 
                           onClick={() => {
                             updateShot(shot.id, "visualUrl", "");
                             updateShot(shot.id, "visualUrls", []);
                           }}
                           className="p-2 bg-red-900/80 rounded-full text-white hover:bg-red-800 transition-colors shadow-lg"
                           title="删除图片"
                         >
                           <Trash2 size={14} />
                         </button>
                       </div>
                     )}
                   </>
                 ) : (
                   <div className="flex flex-col items-center gap-3 w-full h-full justify-center opacity-50 group-hover/visual:opacity-100 transition-opacity">
                     <button 
                       onClick={() => handleGenerateImage(shot)}
                       disabled={loadingShotId === shot.id}
                       className="flex flex-col items-center gap-2 text-[#444] hover:text-white transition-colors"
                     >
                       {loadingShotId === shot.id ? (
                         <Loader2 size={24} className="animate-spin text-zinc-500" />
                       ) : (
                         <>
                           <Plus size={20} />
                           <span className="text-[10px] uppercase tracking-widest font-bold">生成画面</span>
                         </>
                       )}
                     </button>
                     
                     {!loadingShotId && (
                       <label className="flex items-center gap-2 px-3 py-1 bg-[#1A1A1A] border border-[#333] rounded text-[10px] text-[#666] hover:text-white hover:border-[#444] transition-all cursor-pointer group-hover/visual:border-sky-500/30">
                         <Upload size={12} />
                         <span className="font-bold uppercase tracking-wider">导入图片</span>
                         <input 
                           type="file" 
                           accept="image/*" 
                           multiple
                           className="hidden" 
                           onChange={(e) => handleImageUpload(shot.id, e)}
                         />
                       </label>
                     )}
                   </div>
                 )}
               </div>
             );
          })()}
        </div>
      )}

      {/* Content Cells */}
      {[
        { key: "content", placeholder: "输入画面内容...", visible: visibleColumns.content },
        { key: "aiPrompt", placeholder: "AI绘画提示词...", visible: visibleColumns.aiPrompt },
        { key: "dialogue", placeholder: "输入台词...", visible: visibleColumns.dialogue },
        { key: "musicSfx", placeholder: "音频说明...", visible: visibleColumns.musicSfx },
      ].filter(f => f.visible).map((field) => (
        <div key={field.key} className="p-3 border-l border-white/5 min-h-[100px] relative group/textarea">
           {field.key === "aiPrompt" ? (
             <AIPromptInput
               shot={shot as Shot}
               value={(shot as any)[field.key] || ""}
               onChange={(val) => updateShot(shot.id, field.key as keyof Shot, val)}
               placeholder={field.placeholder}
               className="w-full h-full bg-transparent resize-none text-xs leading-relaxed focus:outline-none text-white placeholder:text-white/20 transition-colors focus:bg-white/[0.02] rounded-md p-1"
             />
           ) : (
             <textarea 
               value={(shot as any)[field.key]} 
               onChange={(e) => updateShot(shot.id, field.key as keyof Shot, e.target.value)}
               placeholder={field.placeholder}
               className="w-full h-full bg-transparent resize-none text-xs leading-relaxed focus:outline-none text-white placeholder:text-white/20 transition-colors focus:bg-white/[0.02] rounded-md p-1"
             />
           )}
        </div>
      ))}

      {/* Selection / Options cells */}
      {[
        {key: "shotType", visible: visibleColumns.shotType },
        { key: "cameraAngle", visible: visibleColumns.cameraAngle },
        { key: "movement", visible: visibleColumns.movement },
        { key: "focalLength", visible: visibleColumns.focalLength },
      ].filter(f => f.visible).map((field) => (
        <div key={field.key} className="p-2 border-l border-white/5 flex items-center justify-center bg-white/[0.01]">
          {field.key === "movement" && (
             <MovementSelect value={(shot as any)[field.key]} onChange={(val) => updateShot(shot.id, field.key as keyof Shot, val)} />
          )}
          {field.key === "shotType" && (
             <ShotTypeSelect value={(shot as any)[field.key]} onChange={(val) => updateShot(shot.id, field.key as keyof Shot, val)} />
          )}
          {field.key === "cameraAngle" && (
             <CameraAngleSelect value={(shot as any)[field.key]} onChange={(val) => updateShot(shot.id, field.key as keyof Shot, val)} />
          )}
          {field.key === "focalLength" && (
             <FocalLengthSelect value={(shot as any)[field.key]} onChange={(val) => updateShot(shot.id, field.key as keyof Shot, val)} />
          )}
        </div>
      ))}

      {/* Notes */}
      {visibleColumns.notes && (
        <div className="p-3 border-l border-white/5 relative group/notes">
          <textarea 
              value={shot.notes} 
              onChange={(e) => updateShot(shot.id, "notes", e.target.value)}
              placeholder="备注..."
              className="w-full h-full bg-transparent resize-none text-[11px] leading-relaxed focus:outline-none text-white/70 placeholder:text-white/20 focus:bg-white/[0.02] rounded p-1 transition-colors"
            />
        </div>
      )}

      {/* Action Cell */}
      <div className="border-l border-white/5 flex items-center justify-center hover:bg-red-500/10 transition-colors group/action">
        <button 
          onClick={() => deleteShot(shot.id)}
          className="text-white/20 group-hover/action:text-red-400 transition-colors w-full h-full flex items-center justify-center"
        >
          <Trash2 size={16} />
        </button>
      </div>
      </div>

      {/* Row Resize Handle */}
      <div 
        onMouseDown={(e) => {
          const el = e.currentTarget.parentElement;
          if (el) {
            handleRowResize(shot.id, e.clientY, el.offsetHeight);
          }
        }}
        className="absolute bottom-0 left-0 right-0 h-1 cursor-row-resize hover:bg-white/10 transition-colors z-30"
      />

      {/* Floating Insert Button */}
      {!isDragging && (
        <button 
          onClick={() => onInsertAfter(shot)}
          className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-zinc-700 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all z-20 hover:scale-125 hover:bg-zinc-600"
        >
          <Plus size={10} className="text-white" />
        </button>
      )}
    </div>
  );
}

function SortableSceneRow({
  scene,
  shotsCount,
  updateScene,
  deleteScene,
  onCollapse,
  isSelected,
  onSelect,
  zIndex
}: {
  scene: Scene;
  shotsCount: number;
  updateScene: (id: string, field: keyof Scene, value: any) => void;
  deleteScene: (id: string) => void;
  onCollapse: (id: string) => void;
  isSelected?: boolean;
  onSelect?: () => void;
  zIndex?: number;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: scene.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : (zIndex ?? 0),
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={cn(
        "h-12 bg-[#2A2E33]/90 backdrop-blur-md border-b border-white/10 flex items-center justify-between px-4 group flex-shrink-0 transition-colors hover:bg-white/[0.05] shadow-sm relative z-10",
        isDragging && "opacity-80 scale-[0.99] shadow-xl blur-none"
      )}
    >
      <div className="flex items-center gap-3">
        <button 
          onClick={() => onCollapse(scene.id)}
          className="text-white hover:text-sky-500 transition-colors p-1"
        >
          {scene.isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
        </button>
        <div 
          {...attributes} 
          {...listeners}
          className="text-white cursor-grab active:cursor-grabbing hover:text-sky-500 transition-colors opacity-100"
        >
          <GripVertical size={16} />
        </div>
        <div className="bg-[#3E4246] px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white flex items-center gap-1 border border-white/40">
          <span>{scene.number}</span>
          <span className="text-white">场</span>
        </div>
        <input 
          value={scene.name}
          onChange={(e) => updateScene(scene.id, "name", e.target.value)}
          className="bg-transparent border-none text-[11px] text-white focus:outline-none w-24 font-bold tracking-tight"
        />
        <span className="text-[10px] text-white font-mono">{shotsCount}</span>
      </div>

      <div className="flex items-center gap-1.5">
        {[
          { key: "timeOfDay", placeholder: "白天", width: "w-14" },
          { key: "intExt", placeholder: "内/外", width: "w-14" },
          { key: "location", placeholder: "场景地点", width: "w-20" },
          { key: "actors", placeholder: "演员", width: "w-14" },
          { key: "costume", placeholder: "服装", width: "w-14" },
          { key: "makeup", placeholder: "化妆", width: "w-14" },
          { key: "props", placeholder: "道具", width: "w-14" },
        ].map((tag) => (
          <input 
            key={tag.key}
            value={(scene as any)[tag.key] || ""}
            onChange={(e) => updateScene(scene.id, tag.key as keyof Scene, e.target.value)}
            placeholder={tag.placeholder}
            className={cn(
              "px-2.5 py-0.5 bg-[#4F5459] hover:bg-[#5A5F64] focus:bg-[#6A6F74] border border-white/20 focus:border-sky-500/50 rounded-full text-[10px] text-white font-bold transition-all text-center outline-none placeholder:text-white/40",
              tag.width
            )}
          />
        ))}
        <div className="w-[1px] h-4 bg-white/10 mx-1" />
        <button 
          onClick={() => deleteScene(scene.id)}
          className="p-1.5 text-[#333] hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
        >
          <Trash2 size={13} />
        </button>
        <button className="p-1.5 text-[#333] hover:text-[#555] transition-colors">
          <MoreHorizontal size={14} />
        </button>
      </div>
    </div>
  );
}

export default function StoryboardEditor({ 
  projectName,
  synopsis,
  setSynopsis,
  projectImages,
  setProjectImages,
  projectImageTexts,
  setProjectImageTexts,
  shots, 
  setShots, 
  visibleColumns,
  colWidths,
  setColWidths,
  rowHeights,
  setRowHeights,
  defaultRowHeight,
  selectedAspectRatio
}: StoryboardEditorProps) {
  const [loadingShotId, setLoadingShotId] = useState<string | null>(null);
  const [isGeneratingSynopsis, setIsGeneratingSynopsis] = useState(false);

  const shotCount = shots.filter(s => s.type === "shot").length;
  const totalDuration = shots.filter(s => s.type === "shot").reduce((sum, s) => sum + ((s as Shot).duration || 0), 0);

  const handleGenerateSynopsis = async () => {
    setIsGeneratingSynopsis(true);
    try {
      const shotsData = shots
        .filter((s) => s.type === "shot")
        .map((s) => (s as Shot).content)
        .filter(Boolean)
        .join("\n");
      const generated = await generateSynopsis(shotsData);
      setSynopsis(generated);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingSynopsis(false);
    }
  };
  const [cropperQueue, setCropperQueue] = useState<{ type?: "shot" | "projectImage"; shotId: string; image: string; replaceIdx?: number; aspectRatio?: string }[]>([]);
  const cropperData = cropperQueue[0] || null;
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleImageUpload = async (shotId: string, e: React.ChangeEvent<HTMLInputElement>, replaceIdx?: number) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    
    const newItems = await Promise.all(
      files.map(file => new Promise<{ image: string }>((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          resolve({ image: event.target?.result as string });
        };
        reader.readAsDataURL(file);
      }))
    );

    const tasks = newItems.map((item, i) => ({
      type: "shot" as const,
      shotId,
      image: item.image,
      replaceIdx: i === 0 ? replaceIdx : undefined
    }));

    setCropperQueue(prev => [...prev, ...tasks]);
    e.target.value = '';
  };

  const handleProjectImageUpload = async (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setCropperQueue(prev => [...prev, {
        type: "projectImage",
        shotId: idx.toString(),
        image: event.target?.result as string,
        aspectRatio: "1:1"
      }]);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const filteredColumns = COLUMNS.filter(col => {
    if (col.key === 'actions') return true;
    return (visibleColumns as any)[col.key];
  });

  const getColIndex = (key: string) => {
    return COLUMNS.findIndex(c => c.key === key);
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const renumberItems = (items: StoryboardItem[]) => {
    let shotCount = 0;
    return items.map((item) => {
      if (item.type === "shot") {
        shotCount++;
        return { ...item, shotNumber: shotCount.toString() };
      }
      return item;
    });
  };

  const updateShot = (id: string, field: keyof Shot, value: any) => {
    setShots(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const updateScene = (id: string, field: keyof Scene, value: any) => {
    setShots(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const deleteShot = (id: string) => {
    const remainingShots = shots.filter(s => s.id !== id);
    setShots(renumberItems(remainingShots));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const activeIndex = shots.findIndex((s) => s.id === active.id);
      const overIndex = shots.findIndex((s) => s.id === over.id);
      
      const draggedItem = shots[activeIndex];

      if (draggedItem.type === "scene") {
        // Move scene along with its children
        const children = shots.filter(s => s.type === "shot" && (s as Shot).sceneId === draggedItem.id);
        const childrenIds = new Set(children.map(c => c.id));
        
        const itemsToMove = [draggedItem, ...children];
        const itemsToMoveIds = new Set(itemsToMove.map(i => i.id));
        
        const remainingItems = shots.filter(s => !itemsToMoveIds.has(s.id));
        
        // Find new insertion index
        let newBaseIndex = remainingItems.findIndex(s => s.id === over.id);
        if (overIndex > activeIndex) newBaseIndex += 1;
        
        const result = [...remainingItems];
        result.splice(newBaseIndex, 0, ...itemsToMove);
        setShots(renumberItems(result));
      } else {
        // Moving a single shot
        let newShots = arrayMove(shots, activeIndex, overIndex);
        const movedShot = newShots[overIndex] as Shot;
        
        // Automatically adopt the scene of the new location
        let nearestSceneId: string | undefined = undefined;
        for (let i = overIndex - 1; i >= 0; i--) {
          if (newShots[i].type === "scene") {
            nearestSceneId = newShots[i].id;
            break;
          }
        }
        movedShot.sceneId = nearestSceneId;
        
        setShots(renumberItems(newShots));
      }
    }
  };

  const handleColumnResize = (index: number, startX: number) => {
    const startWidth = colWidths[index];
    const onMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - startX;
      const newWidths = [...colWidths];
      newWidths[index] = Math.max(50, startWidth + deltaX);
      setColWidths(newWidths);
    };
    const onMouseUp = () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const handleRowResize = (shotId: string, startY: number, startHeight: number) => {
    const onMouseMove = (e: MouseEvent) => {
      const deltaY = e.clientY - startY;
      setRowHeights(prev => ({
        ...prev,
        [shotId]: Math.max(100, startHeight + deltaY)
      }));
    };
    const onMouseUp = () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const hasSortCol = (visibleColumns as any).sort !== false;
  const gridStyle = {
    display: "grid",
    gridTemplateColumns: `${hasSortCol ? `${colWidths[0]}px` : ''} ${filteredColumns.map(col => `${colWidths[getColIndex(col.key) + 1]}px`).join(" ")}`.trim()
  };

  const handleGenerateImage = async (shot: Shot) => {
    if (!shot.aiPrompt) return;
    setLoadingShotId(shot.id);
    try {
      const activeReferences = projectImages.filter(img => img !== "");
      
      const comprehensivePrompt = `
      基础提示词: ${shot.aiPrompt}
      景别: ${shot.shotType || '无'}
      角度: ${shot.cameraAngle || '无'}
      运镜: ${shot.movement || '无'}
      焦段: ${shot.focalLength || '无'}
      备注: ${shot.notes || '无'}
      请确保画面准确体现上述景别、角度、焦段等摄影参数，并在内容上体现备注中的细节要求。
      `.trim();
      
      const url = await generateImage(comprehensivePrompt, selectedAspectRatio, activeReferences);
      if (url) {
        const currentUrls = [...(shot.visualUrls || (shot.visualUrl ? [shot.visualUrl] : []))];
        currentUrls.push(url);
        updateShot(shot.id, "visualUrls" as keyof Shot, currentUrls as any);
        if (!shot.visualUrl) {
          updateShot(shot.id, "visualUrl", url);
        }
      }
    } catch (error) {
      console.error("Error generating image:", error);
    } finally {
      setLoadingShotId(null);
    }
  };

  let targetWidth = 40;
  for (const col of filteredColumns) {
    targetWidth += (colWidths[getColIndex(col.key) + 1] || 0);
    if (col.key === 'dialogue') break;
  }

  return (
    <div className="w-full h-full overflow-auto scrollbar-hide select-none transition-all">
      <div className="min-w-max pb-32" id="storyboard-capture-area">
        {/* Project Profile Header */}
        <div className="bg-[#2A2D31] p-6 text-white border-b border-white/5 flex flex-col xl:flex-row gap-6 items-start">
          <div className="flex flex-col gap-4 flex-1 w-full">
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-bold tracking-tight text-white">{projectName}</h1>
              <div className="flex items-center gap-4 text-xs font-medium text-white/50">
                <div className="flex items-center gap-1.5 bg-[#1E2023] px-2 py-1 rounded-md border border-white/5">
                  <Film size={14} className="text-sky-400" />
                  <span>镜头数: {shotCount} 拍</span>
                </div>
                <div className="flex items-center gap-1.5 bg-[#1E2023] px-2 py-1 rounded-md border border-white/5">
                  <Clock size={14} className="text-amber-400" />
                  <span>总时长: {totalDuration} 秒</span>
                </div>
              </div>
            </div>
            
            <div className="flex flex-col gap-2 mt-2">
              <h2 className="text-sm font-bold text-white/80">故事梗概</h2>
              <div 
                style={{ width: `${Math.max(100, targetWidth - 24)}px` }}
                className="text-sm leading-relaxed text-white/80 bg-[#1E2023] p-4 rounded-lg border border-white/5 relative group"
              >
                <textarea 
                  value={synopsis}
                  onChange={(e) => setSynopsis(e.target.value)}
                  className="w-full bg-transparent outline-none resize-none overflow-y-auto custom-scrollbar"
                  rows={Math.min(6, Math.max(3, synopsis.split('\n').length))}
                  placeholder="在此输入或粘贴故事梗概..."
                />
              </div>
            </div>
          </div>

          <div className="flex gap-4">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="flex flex-col gap-2 w-32 md:w-40 xl:w-48">
                <span className="text-xs font-bold text-white/80 text-left">
                  {['角色一：', '角色二：', '角色三：'][idx]}
                </span>
                <div 
                  className="w-full aspect-square rounded-xl border border-white/10 hover:border-white/30 bg-black/40 flex items-center justify-center relative group overflow-hidden transition-all shadow-inner"
                >
                  {projectImages[idx] ? (
                    <>
                      <img src={projectImages[idx]} alt={`project-img-${idx}`} className="w-full h-full object-cover block" />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 z-10">
                        <label className="p-2 bg-zinc-800 rounded-full text-white hover:bg-zinc-700 transition-colors shadow-lg cursor-pointer" title="替换图片">
                          <Upload size={14} />
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={(e) => handleProjectImageUpload(idx, e)}
                          />
                        </label>
                        <button 
                          onClick={() => {
                            setProjectImages(prev => {
                              const newImages = [...prev];
                              newImages[idx] = "";
                              return newImages;
                            });
                          }}
                          className="p-2 bg-red-900/80 rounded-full text-white hover:bg-red-800 transition-colors shadow-lg"
                          title="删除图片"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </>
                  ) : (
                    <label className="flex flex-col items-center justify-center gap-2 text-white/30 hover:text-white/60 transition-colors cursor-pointer w-full h-full">
                      <Upload size={20} />
                      <span className="text-[10px] font-bold tracking-wider uppercase">添加参考图</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={(e) => handleProjectImageUpload(idx, e)}
                      />
                    </label>
                  )}
                </div>
                <input
                  type="text"
                  value={projectImageTexts[idx]}
                  onChange={(e) => {
                    const newTexts = [...projectImageTexts];
                    newTexts[idx] = e.target.value;
                    setProjectImageTexts(newTexts);
                  }}
                  className="w-full bg-[#1E2023] border border-white/5 rounded-md px-3 py-2 text-xs text-white/80 outline-none focus:border-sky-500/50 transition-colors placeholder:text-white/30"
                  placeholder="输入图片说明..."
                />
              </div>
            ))}
          </div>
        </div>

        {/* Header */}
        <div style={gridStyle} className="bg-[#1E2024]/80 backdrop-blur-xl border-b border-white/5 sticky top-0 z-30 shadow-sm">
          {(visibleColumns as any).sort !== false && (
            <div className="p-3 text-[10px] font-bold text-white/50 uppercase tracking-widest text-center flex items-center justify-center relative group/handle bg-white/[0.02]">
              排序
              <div 
                onMouseDown={(e) => handleColumnResize(0, e.clientX)}
                className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-sky-500/50 transition-colors z-40"
              />
            </div>
          )}
          {filteredColumns.map((col) => (
             <div 
               key={col.key} 
               className="p-3 text-[10px] font-bold text-white/60 uppercase tracking-widest border-l border-white/5 first:border-l-0 text-center flex items-center justify-center whitespace-nowrap relative group/col bg-white/[0.02] hover:bg-white/[0.04] transition-colors"
             >
               {col.name}
               <div 
                onMouseDown={(e) => handleColumnResize(getColIndex(col.key) + 1, e.clientX)}
                className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-sky-500/50 transition-colors z-40"
               />
             </div>
          ))}
        </div>

        {/* Rows */}
        <div className="flex flex-col">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
            modifiers={[restrictToVerticalAxis]}
          >
            <SortableContext
              items={shots.map(s => s.id)}
              strategy={verticalListSortingStrategy}
            >
              {shots.map((item, index) => {
                if (item.type === "scene") {
                  return (
                    <SortableSceneRow
                      key={item.id}
                      scene={item as Scene}
                      shotsCount={shots.filter(s => s.type === "shot" && (s as Shot).sceneId === item.id).length}
                      updateScene={updateScene}
                      deleteScene={(id) => setShots(renumberItems(shots.filter(s => s.id !== id)))}
                      onCollapse={(id) => {
                        setShots(shots.map(s => s.id === id ? { ...s, isCollapsed: !(s as Scene).isCollapsed } : s));
                      }}
                      isSelected={selectedId === item.id}
                      onSelect={() => setSelectedId(item.id)}
                      zIndex={shots.length - index}
                    />
                  );
                }

                const shot = item as Shot;
                const parentScene = shots.find(s => s.id === shot.sceneId) as Scene | undefined;
                
                if (parentScene?.isCollapsed) return null;

                return (
                  <SortableRow 
                    key={shot.id}
                    shot={shot}
                    zIndex={shots.length - index}
                    gridStyle={gridStyle}
                    rowHeight={rowHeights[shot.id]}
                    defaultRowHeight={defaultRowHeight}
                    updateShot={updateShot}
                    deleteShot={deleteShot}
                    handleGenerateImage={handleGenerateImage}
                    handleRowResize={handleRowResize}
                    loadingShotId={loadingShotId}
                    onInsertBefore={(s) => {
                      const newShot: Shot = {
                        id: Date.now().toString(),
                        type: "shot",
                        sceneId: s.sceneId,
                        order: 0,
                        shotNumber: "", // Will be re-numbered
                        duration: 5,
                        content: "",
                        aiPrompt: "",
                        dialogue: "",
                        musicSfx: "",
                        shotType: "中景",
                        cameraAngle: "平视",
                        movement: "1.静态镜头",
                        focalLength: "35mm",
                        notes: ""
                      };
                      const index = shots.findIndex(i => i.id === s.id);
                      const newItems = [...shots];
                      newItems.splice(index, 0, newShot);
                      setShots(renumberItems(newItems));
                    }}
                    onInsertAfter={(s) => {
                      const newShot: Shot = {
                        id: Date.now().toString(),
                        type: "shot",
                        sceneId: s.sceneId,
                        order: 0,
                        shotNumber: "", // Will be re-numbered
                        duration: 5,
                        content: "",
                        aiPrompt: "",
                        dialogue: "",
                        musicSfx: "",
                        shotType: "中景",
                        cameraAngle: "平视",
                        movement: "1.静态镜头",
                        focalLength: "35mm",
                        notes: ""
                      };
                      const index = shots.findIndex(i => i.id === s.id);
                      const newItems = [...shots];
                      newItems.splice(index + 1, 0, newShot);
                      setShots(renumberItems(newItems));
                    }}
                    onDuplicate={(s) => {
                      const newShot: Shot = {
                        ...s,
                        id: Date.now().toString(),
                        shotNumber: "", // Will be re-numbered
                      };
                      const index = shots.findIndex(i => i.id === s.id);
                      const newItems = [...shots];
                      newItems.splice(index + 1, 0, newShot);
                      setShots(renumberItems(newItems));
                    }}
                    onToggleSceneGroup={(s) => {
                      if (s.sceneId) {
                        updateShot(s.id, "sceneId", undefined);
                      } else {
                        const idx = shots.findIndex(item => item.id === s.id);
                        let prevSceneId: string | undefined;
                        for (let i = idx - 1; i >= 0; i--) {
                          if (shots[i].type === "scene") {
                            prevSceneId = shots[i].id;
                            break;
                          }
                        }
                        if (prevSceneId) {
                          updateShot(s.id, "sceneId", prevSceneId);
                        }
                      }
                    }}
                    handleImageUpload={handleImageUpload}
                    visibleColumns={visibleColumns}
                    selectedAspectRatio={selectedAspectRatio}
                    isSubItem={!!shot.sceneId}
                    isSelected={selectedId === shot.id}
                    onSelect={() => setSelectedId(shot.id)}
                  />
                );
              })}
            </SortableContext>
          </DndContext>

          {cropperData && (
            <ImageCropperModal
              image={cropperData.image}
              aspectRatio={cropperData.aspectRatio || selectedAspectRatio}
              onClose={() => setCropperQueue(prev => prev.slice(1))}
              onCropComplete={(croppedImage) => {
                if (cropperData.type === "projectImage") {
                  const idx = parseInt(cropperData.shotId, 10);
                  setProjectImages(prev => {
                    const newImages = [...prev];
                    newImages[idx] = croppedImage;
                    return newImages;
                  });
                } else {
                  setShots(prevShots => {
                    const newShots = [...prevShots];
                    const shotIdx = newShots.findIndex(s => s.id === cropperData.shotId);
                    if (shotIdx !== -1) {
                      const updatedShot = newShots[shotIdx] as Shot;
                      let currentUrls = [...(updatedShot.visualUrls || (updatedShot.visualUrl ? [updatedShot.visualUrl] : []))];
                      
                      if (cropperData.replaceIdx !== undefined) {
                        currentUrls[cropperData.replaceIdx] = croppedImage;
                      } else {
                        currentUrls.push(croppedImage);
                      }
                      
                      newShots[shotIdx] = {
                        ...updatedShot,
                        visualUrls: currentUrls,
                        visualUrl: currentUrls[0] || ""
                      };
                    }
                    return newShots;
                  });
                }
                
                setCropperQueue(prev => prev.slice(1));
              }}
            />
          )}

          {/* Add Bottom Shot Button */}
          <div 
            onClick={() => {
              const lastOrder = shots.length > 0 ? Math.max(...shots.map(s => s.order)) : 0;
              setShots(renumberItems([...shots, {
                id: Date.now().toString(),
                type: "shot",
                order: lastOrder + 1,
                shotNumber: "",
                duration: 5,
                content: "",
                aiPrompt: "",
                dialogue: "",
                musicSfx: "",
                shotType: "全景",
                cameraAngle: "平视",
                movement: "1.静态镜头",
                focalLength: "35mm",
                notes: ""
              } as Shot]));
            }}
            className="flex h-12 items-center justify-center border-b border-dashed border-[#38BDF8] group cursor-pointer hover:bg-[#5A5F64] transition-all"
          >
            <div className="flex items-center gap-2 text-white group-hover:text-sky-500 transition-colors uppercase tracking-widest text-[10px] font-bold">
               <Plus size={16} />
               <span>点击添加新镜头</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
