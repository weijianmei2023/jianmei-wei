/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Sparkles, FileText, Loader2, Import, Zap, Check, Download } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { breakdownScript, BreakdownResult } from "@/src/services/ai";
import { Shot } from "@/src/types";
import { MOVEMENT_OPTIONS } from "./MovementSelect";
import { ShotTypeIcon } from "./ShotTypeSelect";
import { CameraAngleIcon } from "./CameraAngleSelect";
import { FocalLengthIcon } from "./FocalLengthSelect";

interface ScriptBreakdownProps {
  onImport: (result: BreakdownResult) => void;
}

export default function ScriptBreakdown({ onImport }: ScriptBreakdownProps) {
  const [script, setScript] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedModel, setSelectedModel] = useState("gemini-3.1-pro-preview");
  const [results, setResults] = useState<BreakdownResult>({ items: [] });
  const [step, setStep] = useState(1); // 1: Input, 2: Preview

  const handleSaveBreakdown = () => {
    let content = `# ${results.title || "剧本分镜分解"}\n\n`;
    
    let globalShotIndex = 1;
    results.items.forEach(item => {
      if (item.type === "scene") {
        content += `## SCENE ${item.number || ""} - ${item.name || ""}\n`;
        content += `> ${item.intExt || ""} | ${item.location || ""} | ${item.timeOfDay || ""}\n\n`;
      } else {
        content += `### 镜头 ${globalShotIndex++}\n`;
        if (item.shotType || item.cameraAngle || item.movement || item.focalLength || item.duration) {
          content += `- **画面参数**: [${item.shotType || "-"}] [${item.cameraAngle || "-"}] [${item.movement || "-"}] [${item.focalLength || "-"}] [${item.duration || "-"} SEC]\n`;
        }
        if (item.content) {
          content += `- **画面描述**: ${item.content}\n`;
        }
        if (item.dialogue) {
          content += `- **台词**: ${item.dialogue}\n`;
        }
        if (item.musicSfx) {
          content += `- **音效**: ${item.musicSfx}\n`;
        }
        if (item.aiPrompt) {
          content += `- **AI提示词**: ${item.aiPrompt}\n`;
        }
        if (item.notes) {
          content += `- **备注**: ${item.notes}\n`;
        }
        content += `\n`;
      }
    });

    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${results.title || "剧本分解_分镜表"}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportMarkdown = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const items: BreakdownResult['items'] = [];
      let currentNumber = 1;
      let title = "";

      const lines = content.split('\n');
      let currentItem: any = null;

      for (const line of lines) {
        if (line.startsWith('# ')) {
          title = line.substring(2).trim();
        } else if (line.startsWith('## SCENE')) {
          if (currentItem) items.push(currentItem);
          const titlePart = line.substring(9).trim();
          const [numStr, ...nameParts] = titlePart.split('-');
          currentItem = {
            type: "scene",
            number: numStr.trim(),
            name: nameParts.join('-').trim()
          };
        } else if (line.startsWith('> ')) {
          if (currentItem && currentItem.type === "scene") {
            const details = line.substring(2).split('|').map(s => s.trim());
            currentItem.intExt = details[0] || "";
            currentItem.location = details[1] || "";
            currentItem.timeOfDay = details[2] || "";
            items.push({ ...currentItem });
            currentItem = null;
          }
        } else if (line.startsWith('### 镜头')) {
          if (currentItem) items.push(currentItem);
          currentItem = { type: "shot", shotNumber: currentNumber.toString() };
          currentNumber++;
        } else if (line.startsWith('- **画面参数**:')) {
          if (currentItem && currentItem.type === "shot") {
            const paramsStr = line.substring(line.indexOf(':') + 1).trim();
            const matches = [...paramsStr.matchAll(/\[(.*?)\]/g)].map(m => m[1]);
            if (matches.length >= 5) {
              currentItem.shotType = matches[0] !== '-' ? matches[0] : "";
              currentItem.cameraAngle = matches[1] !== '-' ? matches[1] : "";
              currentItem.movement = matches[2] !== '-' ? matches[2] : "";
              currentItem.focalLength = matches[3] !== '-' ? matches[3] : "";
              const durMatch = matches[4].match(/\d+/);
              if (durMatch) currentItem.duration = parseInt(durMatch[0], 10);
            }
          }
        } else if (line.startsWith('- **画面描述**:')) {
          if (currentItem && currentItem.type === "shot") {
            currentItem.content = line.substring(line.indexOf(':') + 1).trim();
          }
        } else if (line.startsWith('- **台词**:')) {
          if (currentItem && currentItem.type === "shot") {
            currentItem.dialogue = line.substring(line.indexOf(':') + 1).trim();
          }
        } else if (line.startsWith('- **音效**:')) {
          if (currentItem && currentItem.type === "shot") {
            currentItem.musicSfx = line.substring(line.indexOf(':') + 1).trim();
          }
        } else if (line.startsWith('- **AI提示词**:')) {
          if (currentItem && currentItem.type === "shot") {
            currentItem.aiPrompt = line.substring(line.indexOf(':') + 1).trim();
          }
        } else if (line.startsWith('- **备注**:')) {
          if (currentItem && currentItem.type === "shot") {
            currentItem.notes = line.substring(line.indexOf(':') + 1).trim();
          }
        }
      }

      if (currentItem) items.push(currentItem);
      
      setResults({ title, items });
      setStep(2);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAnalyze = async () => {
    if (!script.trim()) return;
    setIsAnalyzing(true);
    try {
      const breakdown = await breakdownScript(script, selectedModel);
      setResults(breakdown);
      setStep(2);
    } catch (error: any) {
      console.error("Breakdown failed:", error);
      alert(error?.message || "分析剧本时发生错误，请稍后重试");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="h-full flex flex-col lg:p-12 p-6 overflow-hidden bg-transparent">
      <div className="max-w-5xl mx-auto w-full h-full flex flex-col">
        {/* Progress Header */}
        <div className="flex items-center justify-between mb-8">
           <div className="flex flex-col gap-2">
              <h1 className="text-3xl font-black tracking-tight text-white flex items-center gap-3">
                <Sparkles className="text-sky-400" />
                智能剧本分解
              </h1>
              <p className="text-sm text-white/50 font-medium max-w-xl">
                利用 Gemini 视觉认知大模型，将文学剧本转换为专业视听语言。<br/>
                可选择 <strong className="text-sky-400 font-bold">Pro (深度推理)</strong> 或 <strong className="text-sky-400 font-bold">Flash (极速分解)</strong> 模型。
              </p>
           </div>
           
           <div className="flex items-center gap-3 bg-white/5 p-2 rounded-2xl border border-white/5">
              {[1, 2].map(s => (
                <div key={s} className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black transition-all ${step >= s ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20' : 'bg-white/5 text-white/40'}`}>
                    {step > s ? <Check size={16} strokeWidth={3} /> : s}
                  </div>
                  <span className={`text-sm font-bold pr-2 ${step >= s ? 'text-white' : 'text-white/40'}`}>
                    {s === 1 ? '输入剧本' : '预览结果'}
                  </span>
                  {s === 1 && <div className="w-8 h-[2px] bg-white/10 rounded-full mr-2" />}
                </div>
              ))}
           </div>
        </div>

        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div 
              key="input"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="flex-1 flex flex-col gap-6"
            >
              <div className="flex-1 bg-white/5 rounded-3xl border border-white/10 relative p-2 shadow-2xl backdrop-blur-sm flex flex-col">
                 
                 {/* Top Bar inside text area */}
                 <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
                   <h2 className="text-sm font-bold text-white/50 tracking-widest uppercase">文学剧本输入</h2>
                   
                   {/* Segmented Control for Model Selector */}
                   <div className="flex bg-black/20 rounded-xl p-1 border border-white/5">
                      {[
                        { id: "gemini-3.1-pro-preview", label: "Pro", desc: "极致推理" },
                        { id: "gemini-2.5-flash", label: "Flash", desc: "极速分解" }
                      ].map(mod => (
                        <button
                          key={mod.id}
                          onClick={() => setSelectedModel(mod.id)}
                          className={`px-4 py-1.5 rounded-lg transition-all flex items-center gap-2 ${selectedModel === mod.id ? 'bg-white/10 text-sky-400 shadow-sm' : 'text-white/40 hover:text-white/60 hover:bg-white/5'}`}
                        >
                          <span className="text-xs font-black uppercase tracking-wider">{mod.label}</span>
                          <span className="text-[10px] font-bold opacity-60 hidden sm:inline-block">- {mod.desc}</span>
                        </button>
                      ))}
                   </div>
                 </div>

                 <textarea 
                  value={script}
                  onChange={(e) => setScript(e.target.value)}
                  placeholder="在这里粘贴你的文学剧本或场景描述... (例如：第一场，外景，午后。孙悟空在大山深处行走...)"
                  className="w-full flex-1 bg-transparent px-8 py-6 text-white text-base font-medium leading-loose resize-none focus:outline-none placeholder:text-white/20 custom-scrollbar"
                 />

                 <div className="p-6 pt-0 flex justify-between items-center">
                    <label className="bg-white/10 hover:bg-white/20 text-white px-6 py-4 rounded-xl font-bold transition-all flex items-center gap-2 cursor-pointer border border-white/10 shadow-[0_0_20px_rgba(255,255,255,0.05)] hover:shadow-[0_0_30px_rgba(255,255,255,0.1)] active:scale-95">
                      <Import size={18} />
                      <span>导入解析文件</span>
                      <input type="file" accept=".md,.txt" onChange={handleImportMarkdown} className="hidden" />
                    </label>
                    
                    <button 
                      onClick={handleAnalyze}
                      disabled={isAnalyzing || !script.trim()}
                      className="bg-sky-500 hover:bg-sky-400 disabled:bg-white/5 disabled:text-white/20 disabled:border-white/10 text-white px-8 py-4 rounded-2xl font-bold transition-all flex items-center gap-3 shadow-[0_0_20px_rgba(14,165,233,0.3)] disabled:shadow-none hover:shadow-[0_0_30px_rgba(14,165,233,0.5)] border border-sky-400/50"
                    >
                      {isAnalyzing ? (
                        <>
                          <Loader2 size={20} className="animate-spin" />
                          <span>正在深度分析并构建分镜表...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles size={20} />
                          <span>开始智能分解</span>
                        </>
                      )}
                    </button>
                 </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 shrink-0">
                 {[
                   { title: "场景与角色感知", desc: "自动提取场景元数据与核心出场角色，构建立体戏剧空间。" },
                   { title: "镜头逻辑重构", desc: "根据文学描述的节奏，生成符合影视视听语言的景别序列。" },
                   { title: "摄影参数级建议", desc: "精准匹配专业的镜头运动与焦段参数，提升分镜专业度。" },
                 ].map(item => (
                   <div key={item.title} className="p-6 bg-white/[0.02] rounded-2xl border border-white/5 flex flex-col gap-2 relative overflow-hidden group hover:bg-white/[0.04] transition-all">
                      <div className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                        <Sparkles size={16} className="text-sky-400/50" />
                      </div>
                      <h4 className="text-white text-sm font-bold">{item.title}</h4>
                      <p className="text-xs text-white/40 font-medium leading-relaxed">{item.desc}</p>
                   </div>
                 ))}
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="preview"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="flex-1 flex flex-col gap-6 overflow-hidden"
            >
              {results.title && (
                <div className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-2xl p-4 shrink-0 shadow-lg">
                  <div className="w-12 h-12 bg-sky-500/20 border border-sky-500/30 rounded-xl flex items-center justify-center shrink-0">
                    <FileText size={24} className="text-sky-400" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <h3 className="text-xs font-bold text-sky-400 uppercase tracking-widest">分镜剧本预览</h3>
                    <span className="text-xl font-black text-white">{results.title}</span>
                  </div>
                </div>
              )}
              
              <div className="flex-1 bg-white/[0.02] rounded-3xl border border-white/10 overflow-auto p-6 md:p-8 custom-scrollbar shadow-inner">
                <div className="flex flex-col gap-6">
                  {results.items.map((item, idx) => (
                    item.type === "scene" ? (
                      <div key={idx} className="flex flex-col gap-2 mt-4 first:mt-0">
                        <div className="flex items-center gap-3">
                          <div className="bg-sky-500 px-3 py-1 text-white text-xs font-black rounded shadow-lg shadow-sky-500/20 shrink-0">
                            SCENE {item.number}
                          </div>
                          <h4 className="text-lg text-white font-bold tracking-tight">{item.name}</h4>
                        </div>
                        <div className="flex items-center gap-3 pl-20">
                          <span className="text-[10px] text-white/50 font-black uppercase tracking-widest">{item.intExt}</span>
                          <span className="w-1 h-1 rounded-full bg-white/20"></span>
                          <span className="text-[10px] text-white/50 font-black uppercase tracking-widest">{item.location}</span>
                          <span className="w-1 h-1 rounded-full bg-white/20"></span>
                          <span className="text-[10px] text-white/50 font-black uppercase tracking-widest">{item.timeOfDay}</span>
                        </div>
                      </div>
                    ) : (
                      <div key={idx} className="bg-white/5 rounded-2xl border border-white/10 p-5 flex gap-5 hover:bg-white/10 hover:border-sky-500/30 transition-all group ml-0 md:ml-20">
                         <div className="w-12 h-12 bg-black/40 rounded-xl flex items-center justify-center text-sm font-black text-white/30 border border-white/5 shrink-0 group-hover:text-sky-400 group-hover:border-sky-500/30 transition-colors">
                            {idx + 1}
                         </div>
                          <div className="flex-1 flex flex-col gap-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="flex items-center gap-1.5 bg-black/40 text-sky-400 text-[10px] font-black uppercase rounded-lg px-3 py-1 border border-white/5">
                                <ShotTypeIcon label={item.shotType || "全景"} className="w-3 h-3" />
                                {item.shotType || "全景"}
                              </span>
                              <span className="flex items-center gap-1.5 bg-black/40 text-white/80 text-[10px] font-bold rounded-lg px-3 py-1 border border-white/5">
                                <CameraAngleIcon label={item.cameraAngle} className="w-3 h-3 text-amber-400" />
                                {item.cameraAngle}
                              </span>
                              <span className="flex items-center gap-1.5 bg-black/40 text-white/80 text-[10px] font-bold rounded-lg px-3 py-1 border border-white/5">
                                {(() => {
                                  let matchedOption = MOVEMENT_OPTIONS.find(opt => opt.label === item.movement);
                                  // Fallback checking if it includes standard movement string
                                  if (!matchedOption) {
                                    matchedOption = MOVEMENT_OPTIONS.find(opt => item.movement?.includes(opt.label.replace(/^\d+\./, '')));
                                  }
                                  const Icon = matchedOption?.icon;
                                  return (
                                    <>
                                      {Icon && <Icon size={10} className="shrink-0 text-indigo-400" />}
                                      {item.movement}
                                    </>
                                  );
                                })()}
                              </span>
                              <span className="flex items-center gap-1.5 bg-black/40 text-white/80 text-[10px] font-bold rounded-lg px-3 py-1 border border-white/5">
                                <FocalLengthIcon label={item.focalLength} className="w-3 h-3 text-emerald-400" />
                                {item.focalLength}
                              </span>
                              <span className="ml-auto text-[11px] text-white/40 font-black tracking-wider uppercase">
                                {item.duration} SEC
                              </span>
                            </div>
                            
                            <p className="text-sm text-white/90 font-medium leading-relaxed">
                               {item.content}
                            </p>

                            {(item.dialogue || item.musicSfx || item.aiPrompt || item.notes) && (
                              <div className="flex flex-col gap-3 pt-3 border-t border-white/5">
                                {item.dialogue && (
                                  <div className="flex gap-3">
                                    <span className="text-[10px] font-bold text-white/40 mt-0.5 uppercase tracking-wider shrink-0 w-8">台词</span>
                                    <p className="text-sm italic text-white/70 font-medium leading-relaxed">
                                       “{item.dialogue}”
                                    </p>
                                  </div>
                                )}
                                {item.musicSfx && (
                                  <div className="flex gap-3">
                                    <span className="text-[10px] font-bold text-white/40 mt-0.5 uppercase tracking-wider shrink-0 w-8">音效</span>
                                    <p className="text-xs text-white/60 font-medium leading-relaxed">
                                       {item.musicSfx}
                                    </p>
                                  </div>
                                )}
                                {item.aiPrompt && (
                                  <div className="flex gap-3">
                                    <span className="text-[10px] font-bold text-emerald-400/80 mt-0.5 uppercase tracking-wider shrink-0 w-12">AI提示词</span>
                                    <p className="text-xs text-emerald-400/70 font-medium leading-relaxed bg-emerald-500/10 px-2 py-1 rounded">
                                       {item.aiPrompt}
                                    </p>
                                  </div>
                                )}
                                {item.notes && (
                                  <div className="flex gap-3">
                                    <span className="text-[10px] font-bold text-white/40 mt-0.5 uppercase tracking-wider shrink-0 w-8">备注</span>
                                    <p className="text-xs text-white/50 font-medium leading-relaxed bg-[#2A2D31]/50 px-2 py-1 rounded">
                                       {item.notes}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                         </div>
                      </div>
                    )
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between shrink-0 bg-white/5 p-4 rounded-2xl border border-white/10">
                 <button 
                  onClick={() => setStep(1)}
                  className="text-white/60 hover:text-white text-sm font-bold transition-colors px-4 py-2 rounded-xl hover:bg-white/10"
                 >
                   ← 重新修改剧本
                 </button>
                 <div className="flex items-center gap-6">
                    <div className="hidden sm:flex items-center gap-2 text-xs text-white/60 font-bold">
                      <Zap size={14} className="text-sky-400" />
                      <span>
                        <strong className="text-white">{results.items.filter(i => i.type === 'scene').length}</strong> 场，
                        <strong className="text-white">{results.items.filter(i => i.type === 'shot').length}</strong> 个镜头
                      </span>
                    </div>
                    <button 
                      onClick={handleSaveBreakdown}
                      className="bg-white/10 text-white px-6 py-3.5 rounded-xl font-bold transition-all flex items-center gap-3 hover:bg-white/20 active:scale-95 border border-white/10"
                    >
                      <Download size={18} />
                      <span>保存内容</span>
                    </button>
                    <button 
                      onClick={() => onImport(results)}
                      className="bg-white text-black px-8 py-3.5 rounded-xl font-bold transition-all flex items-center gap-3 hover:bg-gray-200 active:scale-95 shadow-lg shadow-white/10"
                    >
                      <Import size={18} />
                      <span>导入至工作区</span>
                    </button>
                 </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
