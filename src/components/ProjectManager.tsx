import React, { useState, useEffect } from "react";
import { Film, Plus, Clock, Trash2, LayoutGrid, FileText } from "lucide-react";
import localforage from "localforage";

interface ProjectMeta {
  name: string;
  updatedAt: string;
  shotCount: number;
}

interface ProjectManagerProps {
  onOpenProject: (name: string) => void;
  onCreateProject: () => void;
}

export default function ProjectManager({ onOpenProject, onCreateProject }: ProjectManagerProps) {
  const [projects, setProjects] = useState<ProjectMeta[]>([]);
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    const loadedProjects: ProjectMeta[] = [];
    try {
        // Migration from localStorage
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith("project_")) {
                const data = localStorage.getItem(key);
                if (data) {
                    await localforage.setItem(key, data);
                    localStorage.removeItem(key);
                }
            }
        }

        const keys = await localforage.keys();
        for (const key of keys) {
            if (key && key.startsWith("project_")) {
                try {
                    const dataStr = await localforage.getItem<any>(key);
                    let data = dataStr;
                    if (typeof dataStr === 'string') {
                      try {
                        data = JSON.parse(dataStr);
                      } catch(e) {}
                    }
                    if (data) {
                        loadedProjects.push({
                            name: data.name || key.replace("project_", ""),
                            updatedAt: data.updatedAt || new Date().toISOString(),
                            shotCount: (data.shots || []).filter((s: any) => s.type === "shot").length,
                        });
                    }
                } catch (e) {
                    console.error("Failed to parse project data", e);
                }
            }
        }
        
        // Sort by updated at, newest first
        loadedProjects.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        setProjects(loadedProjects);
    } catch (e) {
        console.error("Failed to load projects from localforage", e);
    }
  };

  const handleDeleteClick = (name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setProjectToDelete(name);
  };

  const confirmDelete = async () => {
    if (projectToDelete) {
        await localforage.removeItem(`project_${projectToDelete}`);
        const lastOpened = await localforage.getItem("last_opened_project");
        if (lastOpened === projectToDelete) {
            await localforage.removeItem("last_opened_project");
        }
        await loadProjects();
        setProjectToDelete(null);
    }
  };

  return (
    <div className="h-screen flex flex-col text-white font-sans overflow-y-auto selection:bg-white/10 relative">
      {/* Dynamic Background */}
      <div className="absolute inset-0 bg-[#4F5459] -z-10" />
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-sky-500/10 blur-[120px] rounded-full -z-10 pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/5 blur-[120px] rounded-full -z-10 pointer-events-none" />

      <div className="max-w-6xl mx-auto w-full px-8 py-12 relative z-10">
        <header className="mb-12 flex items-end justify-between">
            <div className="flex flex-col gap-2">
                <div className="w-12 h-12 bg-sky-500/20 rounded-2xl flex items-center justify-center border border-sky-500/30 mb-4">
                   <Film size={24} className="text-sky-400" />
                </div>
                <h1 className="text-4xl font-black tracking-tight text-white">项目管理</h1>
                <p className="text-white/50 text-sm font-medium">管理您的分镜与剧本项目</p>
            </div>
            
            <button 
                onClick={onCreateProject}
                className="bg-sky-500 hover:bg-sky-400 text-white px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(14,165,233,0.3)] hover:shadow-[0_0_30px_rgba(14,165,233,0.5)] border border-sky-400/50"
            >
                <Plus size={18} strokeWidth={3} />
                <span>新建项目</span>
            </button>
        </header>

        {projects.length === 0 ? (
            <div className="bg-white/[0.02] border border-white/5 rounded-3xl p-16 flex flex-col items-center justify-center text-center gap-4">
                <LayoutGrid size={48} className="text-white/10 mb-4" />
                <h3 className="text-xl font-bold text-white/40">还没有任何项目</h3>
                <p className="text-sm text-white/30 mb-4">点击右上角"新建项目"开始您的第一次创作</p>
                <button 
                    onClick={onCreateProject}
                    className="bg-white/10 hover:bg-white/20 text-white px-8 py-3 rounded-xl font-bold transition-colors border border-white/10"
                >
                    立即开始
                </button>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.map(project => (
                    <div 
                        key={project.name}
                        onClick={() => onOpenProject(project.name)}
                        className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 cursor-pointer hover:bg-white/[0.06] hover:border-sky-500/30 transition-all group relative overflow-hidden flex flex-col h-48"
                    >
                        <div className="absolute top-0 left-0 w-1 h-full bg-sky-500/0 group-hover:bg-sky-500 transition-colors" />
                        
                        <div className="flex items-start justify-between mb-auto">
                            <h3 className="text-xl font-bold text-white truncate pr-8" title={project.name}>
                                {project.name}
                            </h3>
                            <button 
                                onClick={(e) => handleDeleteClick(project.name, e)}
                                className="absolute top-6 right-6 text-white/20 hover:text-red-400 transition-colors bg-black/20 hover:bg-red-400/10 p-2 rounded-lg opacity-0 group-hover:opacity-100"
                                title="删除项目"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                        
                        <div className="flex items-center gap-4 text-xs font-medium text-white/40 mt-4">
                            <div className="flex items-center gap-1.5 bg-black/20 px-2.5 py-1.5 rounded-lg border border-white/5">
                                <FileText size={14} className="text-sky-400/70" />
                                <span>{project.shotCount} 个镜头</span>
                            </div>
                            <div className="flex items-center gap-1.5 bg-black/20 px-2.5 py-1.5 rounded-lg border border-white/5">
                                <Clock size={14} />
                                <span>{new Date(project.updatedAt).toLocaleDateString()}</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        )}
      </div>

      {projectToDelete && (
        <div className="fixed inset-0 bg-[#2A2E33]/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-[#3E4246]/90 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 max-w-sm w-full shadow-2xl flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-6 border border-red-500/20 shadow-[0_0_20px_rgba(239,68,68,0.2)]">
              <Trash2 size={24} className="text-red-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3 tracking-tight">确认删除项目？</h3>
            <p className="text-sm text-white/50 mb-8 leading-relaxed">
              您确定要删除项目 <span className="text-white font-bold px-1">"{projectToDelete}"</span> 吗？此操作无法撤销。
            </p>
            <div className="flex items-center justify-center gap-3 w-full">
              <button 
                onClick={() => setProjectToDelete(null)}
                className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl text-sm font-bold transition-colors border border-white/10 shadow-sm"
              >
                取消
              </button>
              <button 
                onClick={confirmDelete}
                className="flex-1 py-3 bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white rounded-xl text-sm font-bold transition-all border border-red-500/30 hover:shadow-[0_0_15px_rgba(239,68,68,0.5)]"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
