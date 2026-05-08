/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Film, 
  Layout, 
  Share2, 
  Plus, 
  Minus,
  Settings, 
  Save,
  ChevronLeft,
  Sparkles,
  Zap,
  MoreHorizontal,
  Loader2,
  Download,
  Undo2,
  Redo2,
  Home,
  Layers,
  Clock
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Shot, Scene, StoryboardItem, ColumnVisibility } from "@/src/types";
import StoryboardEditor, { DEFAULT_WIDTHS } from "@/src/components/StoryboardEditor";
import StoryboardCardsView from "@/src/components/StoryboardCardsView";
import ScriptBreakdown from "@/src/components/ScriptBreakdown";
import { ExportModal } from "@/src/components/ExportModal";
import ProjectManager from "@/src/components/ProjectManager";
import localforage from "localforage";

const TABS = [
  { id: "breakdown", name: "AI 剧本分解", icon: Zap },
  { id: "storyboard", name: "分镜制作", icon: Film },
  { id: "boards", name: "故事板", icon: Layout },
];

export default function App() {
  const [currentView, setCurrentView] = useState<'home' | 'editor'>('home');
  const [activeTab, setActiveTab] = useState("storyboard");
  const [projectName, setProjectName] = useState("未命名影片");
  const [synopsis, setSynopsis] = useState("");
  const [projectImages, setProjectImages] = useState<string[]>(["", "", ""]);
  const [projectImageTexts, setProjectImageTexts] = useState<string[]>(["", "", ""]);
  const [shots, setShots] = useState<StoryboardItem[]>([]);
  const [history, setHistory] = useState<StoryboardItem[][]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const updateShots = (newShots: StoryboardItem[], isUndoRedo = false) => {
    if (!isUndoRedo) {
      const newHistory = history.slice(0, historyIndex + 1);
      newHistory.push(newShots);
      if (newHistory.length > 50) {
        newHistory.shift();
      }
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
    }
    setShots(newShots);
  };
  const [showPreferences, setShowPreferences] = useState(false);
  const [showAspectRatio, setShowAspectRatio] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [selectedAspectRatio, setSelectedAspectRatio] = useState("16:9");
  const [colWidths, setColWidths] = useState<number[]>(DEFAULT_WIDTHS);
  const [rowHeights, setRowHeights] = useState<Record<string, number>>({});
  const [defaultRowHeight, setDefaultRowHeight] = useState(281); // Based on initial 500px width / (16/9)
  const [visualWidth, setVisualWidth] = useState(500);
  const [isSaving, setIsSaving] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Sync row height with aspect ratio and visual width
  useEffect(() => {
    const parts = selectedAspectRatio.split(":");
    if (parts.length === 2) {
      const ratio = parseFloat(parts[0]) / parseFloat(parts[1]);
      const newHeight = Math.round(visualWidth / ratio);
      setDefaultRowHeight(newHeight);
    }
  }, [selectedAspectRatio, visualWidth]);

  const handleOpenProject = async (name: string) => {
    try {
      const dataStr = await localforage.getItem<string>(`project_${name}`);
      let data: any = null;
      if (typeof dataStr === 'string') {
        data = JSON.parse(dataStr);
      } else {
        data = dataStr; // maybe already parsed by localforage
      }
      
      if (data) {
        setProjectName(data.name || "未命名影片");
        setSynopsis(data.synopsis || "");
        setProjectImages(data.projectImages || ["", "", ""]);
        setProjectImageTexts(data.projectImageTexts || ["", "", ""]);
        const loadedShots = data.shots || [];
        setShots(loadedShots);
        setHistory([loadedShots]);
        setHistoryIndex(0);
        setSelectedAspectRatio(data.aspectRatio || "16:9");
        if (data.colWidths) setColWidths(data.colWidths);
        if (data.rowHeights) setRowHeights(data.rowHeights);
        await localforage.setItem('last_opened_project', name);
        setCurrentView('editor');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateProject = () => {
    setProjectName("未命名影片");
    setSynopsis("");
    setProjectImages(["", "", ""]);
    setProjectImageTexts(["", "", ""]);
    setShots([]);
    setHistory([[]]);
    setHistoryIndex(0);
    setSelectedAspectRatio("16:9");
    setColWidths(DEFAULT_WIDTHS);
    setRowHeights({});
    setCurrentView('editor');
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const projectData = {
        name: projectName,
        synopsis: synopsis,
        projectImages,
        projectImageTexts,
        shots: shots,
        aspectRatio: selectedAspectRatio,
        colWidths,
        rowHeights,
        updatedAt: new Date().toISOString()
      };
      
      await localforage.setItem(`project_${projectName}`, JSON.stringify(projectData));
      await localforage.setItem(`last_opened_project`, projectName);
    } catch (error) {
      console.error("Save failed:", error);
      alert(`Save failed: ${error}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      setHistoryIndex(prevIndex);
      updateShots(history[prevIndex], true);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      updateShots(history[nextIndex], true);
    }
  };

  const [visibleColumns, setVisibleColumns] = useState<ColumnVisibility>({
    sort: true,
    shotNumber: true,
    duration: true,
    visual: true,
    content: true,
    aiPrompt: true,
    dialogue: true,
    musicSfx: true,
    shotType: true,
    cameraAngle: true,
    movement: true,
    focalLength: true,
    notes: true,
  });

  const toggleColumn = (key: keyof ColumnVisibility) => {
    setVisibleColumns(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const columnsList: { key: keyof ColumnVisibility; label: string }[] = [
    { key: "sort", label: "排序" },
    { key: "shotNumber", label: "镜号" },
    { key: "duration", label: "时长" },
    { key: "visual", label: "画面" },
    { key: "content", label: "内容" },
    { key: "aiPrompt", label: "AI 提示词" },
    { key: "dialogue", label: "台词/旁白" },
    { key: "musicSfx", label: "音乐/音效" },
    { key: "shotType", label: "景别" },
    { key: "cameraAngle", label: "角度" },
    { key: "movement", label: "运镜" },
    { key: "focalLength", label: "焦段" },
    { key: "notes", label: "备注" },
  ];

  if (currentView === 'home') {
    return (
      <ProjectManager 
        onOpenProject={handleOpenProject}
        onCreateProject={handleCreateProject}
      />
    );
  }

  return (
    <div className="h-screen flex flex-col bg-transparent text-white font-sans selection:bg-white/10 overflow-hidden relative">
      
      {/* Dynamic Background */}
      <div className="absolute inset-0 bg-[#4F5459] -z-10" />
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-sky-500/10 blur-[120px] rounded-full -z-10 pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/5 blur-[120px] rounded-full -z-10 pointer-events-none" />

      <ExportModal 
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        projectName={projectName}
      />

      {/* Top Navigation Bar */}
      <header className="h-16 border-b border-white/10 flex items-center justify-between px-6 bg-[#3E4246]/80 backdrop-blur-2xl flex-shrink-0 z-50 overflow-visible shadow-sm">
        <div className="flex items-center gap-6">
          <button
            onClick={() => setCurrentView('home')}
            className="flex items-center justify-center w-8 h-8 rounded-full bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 transition-all cursor-pointer shadow-sm hover:shadow-md hover:scale-105 group"
            title="返回首页"
          >
            <Home size={16} className="group-hover:-translate-x-0.5 transition-transform" />
          </button>
          
          <div className="w-[1px] h-6 bg-white/10" />

          <div className="flex items-center gap-3 group transition-all">
            <div className="flex items-center justify-center w-7 h-7 bg-sky-500/20 rounded-lg border border-sky-500/30">
               <Film size={14} className="text-sky-400" />
            </div>
            <input 
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="text-[16px] font-bold text-white bg-transparent border-none focus:outline-none placeholder:text-white/20 min-w-[180px] hover:bg-white/5 px-2 py-1 -ml-2 rounded-md transition-colors"
              placeholder="未命名项目..."
            />
          </div>
        </div>

        <nav className="flex items-center h-full absolute left-1/2 -translate-x-1/2">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-6 h-full transition-all relative text-sm font-bold whitespace-nowrap ${
                activeTab === tab.id 
                  ? "text-white" 
                  : "text-white/50 hover:text-white/80 hover:bg-white/5"
              }`}
            >
              {tab.id === 'breakdown' && <Sparkles size={14} className={activeTab === tab.id ? "text-sky-400 animate-pulse" : ""} />}
              {tab.name}
              {activeTab === tab.id && (
                <motion.div 
                  layoutId="activeTab"
                  className="absolute bottom-[-1px] left-0 right-0 h-[3px] bg-sky-400 rounded-t-full shadow-[0_-2px_12px_rgba(56,189,248,0.5)]"
                />
              )}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 disabled:opacity-50 text-white rounded-xl transition-all font-bold text-xs border border-white/10 shadow-sm"
          >
            {isSaving ? (
               <Loader2 size={14} className="animate-spin text-sky-400" />
            ) : (
               <Save size={14} className="text-sky-400" />
            )}
            <span>{isSaving ? "保存中" : "保存项目"}</span>
          </button>

          <button 
            onClick={() => setIsExportModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white rounded-xl transition-all font-bold text-xs shadow-[0_0_15px_rgba(14,165,233,0.3)] hover:shadow-[0_0_25px_rgba(14,165,233,0.5)] border border-sky-400/50"
          >
            <Download size={14} />
            <span>导出 PNG</span>
          </button>
        </div>
      </header>

      {/* Tool Ribbon */}
      <div className="h-14 bg-[#3E4246]/50 backdrop-blur-xl border-b border-white/10 flex items-center justify-between px-6 flex-shrink-0 z-40">
        <div className="flex items-center gap-4">
          <div className="flex items-center bg-white/5 p-1 rounded-xl border border-white/10 shadow-inner">
             <button
               onClick={handleUndo}
               disabled={historyIndex <= 0}
               className="p-2 hover:bg-white/10 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed group"
               title="撤销"
             >
               <Undo2 size={16} className="text-white group-hover:-translate-x-0.5 transition-transform" />
             </button>
             <div className="w-[1px] h-4 bg-white/10 mx-1" />
             <button
               onClick={handleRedo}
               disabled={historyIndex >= history.length - 1 || history.length === 0}
               className="p-2 hover:bg-white/10 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed group"
               title="重做"
             >
               <Redo2 size={16} className="text-white group-hover:translate-x-0.5 transition-transform" />
             </button>
          </div>

          <div className="flex items-center bg-white/5 rounded-xl p-1 gap-1 border border-white/10 relative shadow-inner">
             <button 
              onClick={() => {
                const shotItems = shots.filter(s => s.type === "shot") as Shot[];
                const lastNum = shotItems.length > 0 ? Math.max(...shotItems.map(s => parseInt(s.shotNumber) || 0)) : 0;
                const newShot: Shot = {
                  id: Date.now().toString(),
                  type: "shot",
                  order: shots.length + 1,
                  shotNumber: (lastNum + 1).toString(),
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
                updateShots([...shots, newShot]);
              }}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs transition-all flex items-center gap-2 font-bold shadow-sm"
            >
              <Plus size={14} className="text-sky-400" />
              <span>新建镜头</span>
            </button>
            <button 
              onClick={() => setShowAddMenu(!showAddMenu)}
              className={`px-3 py-2 hover:bg-white/20 rounded-lg transition-colors ${showAddMenu ? 'bg-white/10 text-white' : 'text-white'}`}
            >
              <MoreHorizontal size={16} />
            </button>

            <AnimatePresence>
              {showAddMenu && (
                <>
                  <div className="fixed inset-0 z-[60]" onClick={() => setShowAddMenu(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute left-0 top-full mt-2 w-48 bg-[#2A2E33]/90 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl z-[70] p-1.5 overflow-hidden"
                  >
                    <button
                      onClick={() => {
                        const sceneItems = shots.filter(s => s.type === "scene") as Scene[];
                        const lastNum = sceneItems.length > 0 ? Math.max(...sceneItems.map(s => parseInt(s.number) || 0)) : 0;
                        const newScene: Scene = {
                          id: `scene-${Date.now()}`,
                          type: "scene",
                          order: shots.length + 1,
                          number: (lastNum + 1).toString(),
                          name: "未命名",
                          isCollapsed: false,
                          timeOfDay: "白天",
                          intExt: "内景",
                          location: "场景地点",
                          actors: "",
                          costume: "",
                          makeup: "",
                          props: ""
                        };
                        updateShots([...shots, newScene]);
                        setShowAddMenu(false);
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-white/10 rounded-lg transition-colors text-left"
                    >
                      <div className="w-6 h-6 rounded bg-sky-500/20 flex items-center justify-center border border-sky-500/30">
                        <Plus size={14} className="text-sky-400" />
                      </div>
                      <span className="text-xs text-white font-bold tracking-wide">添加场次</span>
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

        </div>

        <div className="flex items-center gap-3 relative">
          <div className="relative">
            <button 
              onClick={() => setShowAspectRatio(!showAspectRatio)}
              className={`px-4 py-2 text-xs hover:bg-white/10 rounded-xl transition-all flex items-center gap-2 border shadow-sm ${showAspectRatio ? 'bg-white/10 text-white border-white/20' : 'bg-white/5 border-white/10 text-white font-bold'}`}
            >
              <Layout size={14} className="text-sky-400" />
              <span>画面比例 <span className="text-white/50 ml-1 font-mono">{selectedAspectRatio}</span></span>
            </button>

            <AnimatePresence>
              {showAspectRatio && (
                <>
                  <div 
                    className="fixed inset-0 z-[60]" 
                    onClick={() => setShowAspectRatio(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 top-full mt-2 w-72 bg-[#2A2E33]/90 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl z-[70] p-4"
                  >
                    <div className="px-2 py-1 border-b border-white/5 mb-3">
                      <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">选择画面比例</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: "1:1", value: "1:1", w: 20, h: 20 },
                        { label: "16:9", value: "16:9", w: 32, h: 18 },
                        { label: "2:1", value: "2:1", w: 34, h: 17 },
                        { label: "1.85:1", value: "1.85:1", w: 32, h: 17 },
                        { label: "2.35:1", value: "2.35:1", w: 35, h: 15 },
                        { label: "2.39:1", value: "2.39:1", w: 36, h: 15 },
                        { label: "1.66:1", value: "1.66:1", w: 28, h: 17 },
                        { label: "4:3", value: "4:3", w: 24, h: 18 },
                        { label: "9:16", value: "9:16", w: 14, h: 25 },
                        { label: "1:2", value: "1:2", w: 12, h: 24 },
                        { label: "3:4", value: "3:4", w: 18, h: 24 },
                      ].map((ratio) => (
                        <button
                          key={ratio.value}
                          onClick={() => {
                            setSelectedAspectRatio(ratio.value);
                            setShowAspectRatio(false);
                          }}
                          className={`flex flex-col items-center justify-center gap-2 py-3 rounded-xl border transition-all ${
                            selectedAspectRatio === ratio.value 
                              ? "bg-sky-500/10 border-sky-500/30 text-sky-400 shadow-sm" 
                              : "bg-white/5 border-white/5 text-white/70 hover:bg-white/10 hover:border-white/20 hover:text-white"
                          }`}
                        >
                          <div 
                            className={`border-2 rounded-sm ${selectedAspectRatio === ratio.value ? 'border-sky-400' : 'border-white/30'}`}
                            style={{ width: ratio.w, height: ratio.h }}
                          />
                          <span className="text-[10px] font-bold uppercase tracking-widest">{ratio.label}</span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          <button 
            onClick={() => setShowPreferences(!showPreferences)}
            className={`px-4 py-2 text-xs hover:bg-white/10 rounded-xl transition-all flex items-center gap-2 border shadow-sm ${showPreferences ? 'bg-white/10 text-white border-white/20' : 'bg-white/5 border-white/10 text-white font-bold'}`}
          >
            <Settings size={14} className="text-white/70" />
            <span>首选项</span>
          </button>

          <AnimatePresence>
            {showPreferences && (
              <>
                <div 
                  className="fixed inset-0 z-[60]" 
                  onClick={() => setShowPreferences(false)}
                />
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 top-full mt-2 w-64 bg-[#2A2E33]/90 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl z-[70] p-2 overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-white/5 bg-white/5 rounded-t-xl mb-2">
                    <span className="text-[10px] font-black text-sky-400 uppercase tracking-widest flex items-center gap-2">
                      <Layout size={12} />
                      显示列设置
                    </span>
                  </div>
                  <div className="max-h-[300px] overflow-y-auto custom-scrollbar px-2 space-y-1">
                    {columnsList.map((col) => (
                      <button
                        key={col.key}
                        onClick={() => toggleColumn(col.key)}
                        className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-white/10 rounded-lg transition-colors text-xs"
                      >
                        <span className={visibleColumns[col.key] ? "text-white font-bold" : "text-white/40 font-medium"}>{col.label}</span>
                        <div className={`w-6 h-6 rounded-md flex items-center justify-center transition-all ${
                          visibleColumns[col.key] 
                            ? "bg-sky-500/20 text-sky-400 border border-sky-500/30" 
                            : "bg-white/5 text-white/20 border border-white/5"
                        }`}>
                          {visibleColumns[col.key] ? <Minus size={12} strokeWidth={3} /> : <Plus size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 pt-4 border-t border-white/5 px-4 pb-3 flex flex-col gap-3 bg-white/[0.02] rounded-b-xl">
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest">默认行高</span>
                        <span className="text-[10px] text-sky-400 font-mono bg-sky-500/10 px-2 py-0.5 rounded">{defaultRowHeight}px</span>
                      </div>
                      <input 
                        type="range" 
                        min="100" 
                        max="600" 
                        value={defaultRowHeight}
                        onChange={(e) => setDefaultRowHeight(parseInt(e.target.value))}
                        className="w-full accent-sky-500 h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer hover:bg-white/20 transition-colors outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest">画面宽度</span>
                        <span className="text-[10px] text-sky-400 font-mono bg-sky-500/10 px-2 py-0.5 rounded">{visualWidth}px</span>
                      </div>
                      <input 
                        type="range" 
                        min="200" 
                        max="800" 
                        value={visualWidth}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          setVisualWidth(val);
                          const newWidths = [...colWidths];
                          newWidths[3] = val; // Index 3 is Visual column
                          setColWidths(newWidths);
                        }}
                        className="w-full accent-sky-500 h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer hover:bg-white/20 transition-colors outline-none"
                      />
                    </div>
                  </div>
                  <div className="pt-2 mt-1 px-2 pb-1">
                    <button 
                      onClick={() => {
                        const allVisible = columnsList.every(c => visibleColumns[c.key]);
                        const nextValue = !allVisible;
                        const newState = { ...visibleColumns };
                        columnsList.forEach(c => newState[c.key] = nextValue);
                        setVisibleColumns(newState);
                      }}
                      className="w-full py-2 text-[11px] font-bold tracking-wider rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                    >
                      {columnsList.every(c => visibleColumns[c.key]) ? "隐藏全部" : "显示全部"}
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden relative">
        <AnimatePresence mode="wait">
          {activeTab === "storyboard" && (
            <motion.div
              key="storyboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full"
            >
              <StoryboardEditor 
                projectName={projectName}
                synopsis={synopsis}
                setSynopsis={setSynopsis}
                projectImages={projectImages}
                setProjectImages={setProjectImages}
                projectImageTexts={projectImageTexts}
                setProjectImageTexts={setProjectImageTexts}
                shots={shots} 
                setShots={updateShots} 
                visibleColumns={visibleColumns}
                colWidths={colWidths}
                setColWidths={setColWidths}
                rowHeights={rowHeights}
                setRowHeights={setRowHeights}
                defaultRowHeight={defaultRowHeight}
                selectedAspectRatio={selectedAspectRatio}
              />
            </motion.div>
          )}

          {activeTab === "breakdown" && (
            <motion.div
              key="breakdown"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="h-full bg-[#4F5459]"
            >
              <ScriptBreakdown 
                onImport={(result) => {
                  let currentSceneId: string | undefined = undefined;
                  const mappedItems: StoryboardItem[] = result.items.map((item, idx) => {
                    const id = Math.random().toString(36).substr(2, 9);
                    
                    if (item.type === "scene") {
                      currentSceneId = `scene-${id}`;
                      return {
                        id: currentSceneId,
                        type: "scene",
                        order: idx + 1,
                        number: item.number || "",
                        name: item.name || "未命名场次",
                        isCollapsed: false,
                        timeOfDay: item.timeOfDay || "白天",
                        intExt: item.intExt || "内景",
                        location: item.location || "",
                        actors: item.actors || "",
                        costume: item.costume || "",
                        makeup: item.makeup || "",
                        props: item.props || ""
                      } as Scene;
                    } else {
                      return {
                        id: id,
                        type: "shot",
                        sceneId: currentSceneId,
                        order: idx + 1,
                        shotNumber: "", // Will be renumbered
                        duration: item.duration || 5,
                        content: item.content || "",
                        aiPrompt: item.aiPrompt || "",
                        dialogue: item.dialogue || "",
                        musicSfx: item.musicSfx || "",
                        shotType: item.shotType || "全景",
                        cameraAngle: item.cameraAngle || "视平",
                        movement: item.movement || "1.静态镜头",
                        focalLength: item.focalLength || "35mm",
                        notes: item.notes || "",
                      } as Shot;
                    }
                  });

                  // Renumber shots
                  let shotCount = 0;
                  const renumberedItems = mappedItems.map(item => {
                    if (item.type === "shot") {
                      shotCount++;
                      return { ...item, shotNumber: shotCount.toString() };
                    }
                    return item;
                  });

                  updateShots(renumberedItems);
                  if (result.title) setProjectName(result.title);
                  if (result.synopsis) setSynopsis(result.synopsis);
                  setActiveTab("storyboard");
                }}
              />
            </motion.div>
          )}

          {activeTab === "boards" && (
            <motion.div
              key="boards"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="h-full bg-transparent"
            >
              <StoryboardCardsView 
                shots={shots}
                selectedAspectRatio={selectedAspectRatio}
                projectName={projectName}
                synopsis={synopsis}
              />
            </motion.div>
          )}

          {!["storyboard", "breakdown", "boards"].includes(activeTab) && (
            <div className="flex flex-col items-center justify-center h-full text-white select-none">
                <div className="relative">
                  <div className="absolute -inset-8 bg-white/5 blur-3xl rounded-full" />
                  <div className="relative bg-[#3E4246] border border-white/10 p-12 rounded-3xl flex flex-col items-center gap-6 max-w-sm text-center">
                    <div className="w-20 h-20 bg-[#4F5459] rounded-2xl flex items-center justify-center text-white shadow-inner">
                      {TABS.find(t => t.id === activeTab)?.icon && React.createElement(TABS.find(t => t.id === activeTab)!.icon, { size: 40 })}
                    </div>
                    <div>
                      <h3 className="text-white font-bold text-lg mb-1">{TABS.find(t => t.id === activeTab)?.name}</h3>
                      <p className="text-xs leading-relaxed opacity-60">这个模块属于进阶功能，目前正在受邀测试中。请联系管理员申请内测权限。</p>
                    </div>
                    <button 
                      onClick={() => setActiveTab("storyboard")}
                      className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold transition-all"
                    >
                      返回分镜表
                    </button>
                  </div>
                </div>
            </div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Status Bar */}
      <footer className="h-10 border-t border-white/10 bg-[#3E4246]/80 backdrop-blur-xl px-6 flex items-center justify-between text-white text-xs flex-shrink-0 select-none z-40 relative shadow-[0_-4px_10px_rgba(0,0,0,0.1)]">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-4 bg-white/5 py-1 px-3 rounded-full border border-white/5 hidden sm:flex">
             <span className="flex items-center gap-2 font-medium text-white/60">
               <Layers size={14} className="text-white/40" />
               镜号统计: <span className="text-white font-black">{shots.filter(s => s.type === "shot").length}</span>
             </span>
             <div className="w-[1px] h-3 bg-white/20" />
             <span className="flex items-center gap-2 font-medium text-white/60">
               <Clock size={14} className="text-white/40" />
               累计时长: <span className="text-white font-black">{shots.filter(s => s.type === "shot").reduce((acc, s) => acc + (s.duration || 0), 0)}s</span>
             </span>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 bg-white/5 px-3 py-1 rounded-full border border-white/5">
            <div className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.8)]"></span>
            </div>
             <span className="font-bold tracking-widest text-sky-100 text-[10px]">全部更改已保存</span>
          </div>
          <div className="text-white/30 font-bold font-mono tracking-widest text-[10px]">V 2.0.0-BETA</div>
        </div>
      </footer>
    </div>
  );
}
