import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, Download, Loader2, Image as ImageIcon, ZoomIn, ZoomOut, Maximize } from 'lucide-react';
import { toPng } from 'html-to-image';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectName: string;
}

export function ExportModal({ isOpen, onClose, projectName }: ExportModalProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportType, setExportType] = useState<'editor' | 'cards' | null>(null);
  
  useEffect(() => {
    if (isOpen) {
      setPreviewUrl(null);
      setError(null);
      setExportType(null);
      generatePreview();
    }
  }, [isOpen]);

  const generatePreview = async () => {
    try {
      setIsExporting(true);
      setError(null);
      
      // small delay to allow DOM to settle if just opened
      await new Promise(r => setTimeout(r, 100));
      
      const editorElement = document.getElementById('storyboard-capture-area');
      const cardsElement = document.getElementById('storyboard-cards-capture-area');
      const element = editorElement || cardsElement;

      if (!element) {
        throw new Error("找不到可导出的内容。");
      }

      setExportType(editorElement ? 'editor' : 'cards');

      const scrollWidth = element.scrollWidth;
      const scrollHeight = element.scrollHeight;

      const url = await toPng(element, {
        pixelRatio: 2,
        backgroundColor: '#1E2023',
        width: scrollWidth,
        height: scrollHeight,
        style: {
          transform: 'none',
          width: `${scrollWidth}px`,
          height: `${scrollHeight}px`,
        }
      });

      setPreviewUrl(url);
    } catch (err: any) {
      console.error("Export preview error:", err);
      setError('预览生成失败，请重试。' + (err.message || ''));
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownload = () => {
    if (!previewUrl) return;
    const a = document.createElement('a');
    a.href = previewUrl;
    const suffix = exportType === 'cards' ? '故事版' : '分镜表';
    a.download = `${projectName || '项目'}_${suffix}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="bg-[#2A2D31] rounded-2xl border border-white/10 shadow-2xl w-full max-w-5xl flex flex-col overflow-hidden max-h-[90vh]"
      >
        <div className="flex items-center justify-between p-6 border-b border-white/5 bg-[#3E4246]">
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <ImageIcon size={20} className="text-sky-400" />
              导出高清 PNG
            </h2>
            <p className="text-xs text-white/50">保存整个分镜表为图片</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg text-white/50 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-auto bg-[#1E2023] relative flex flex-col items-center justify-center p-6 min-h-[400px]">
          {isExporting ? (
            <div className="flex flex-col items-center justify-center gap-4 text-sky-400">
              <Loader2 size={32} className="animate-spin" />
              <p className="text-sm font-medium animate-pulse">正在生成全表预览，可能涉及大量图片资源...</p>
            </div>
          ) : error ? (
            <div className="text-red-400 text-sm bg-red-400/10 p-4 rounded-lg border border-red-400/20">
              {error}
              <div className="mt-4 flex justify-center">
                <button onClick={generatePreview} className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded font-medium text-xs transition-colors">
                  重新尝试
                </button>
              </div>
            </div>
          ) : previewUrl ? (
            <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#1A1C1E] rounded-lg border border-white/5 overflow-hidden">
              <TransformWrapper
                initialScale={0.8}
                minScale={0.05}
                maxScale={8}
                centerOnInit={true}
                wheel={{ step: 0.1 }}
              >
                {({ zoomIn, zoomOut, resetTransform }) => (
                  <>
                    <div className="absolute top-4 left-4 z-10 flex items-center gap-2 bg-black/50 backdrop-blur-md p-1.5 rounded-lg border border-white/10 shadow-xl pointer-events-auto">
                       <span className="text-xs text-white/70 px-2">可用鼠标滚轮缩放，拖动平移查看</span>
                       <div className="h-4 w-px bg-white/10 mx-1"></div>
                       <button onClick={() => zoomIn(0.2)} className="p-1 hover:bg-white/10 rounded text-white/70 hover:text-white transition-colors"><ZoomIn size={14} /></button>
                       <button onClick={() => zoomOut(0.2)} className="p-1 hover:bg-white/10 rounded text-white/70 hover:text-white transition-colors"><ZoomOut size={14} /></button>
                       <button onClick={() => resetTransform()} className="p-1 hover:bg-white/10 rounded text-white/70 hover:text-white transition-colors"><Maximize size={14} /></button>
                    </div>
                    <TransformComponent wrapperClass="w-full h-full" contentClass="w-full h-full flex flex-col items-center justify-center p-8">
                      <img src={previewUrl} alt="Preview" className="max-w-none shadow-2xl rounded-sm" />
                    </TransformComponent>
                  </>
                )}
              </TransformWrapper>
            </div>
          ) : null}
        </div>

        <div className="p-6 border-t border-white/5 bg-[#3E4246] flex justify-between items-center shrink-0">
          <div className="text-xs text-white/40">
            {previewUrl && "预览可能已缩小显示。保存到本地后可查看原始高清大图。"}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-6 py-2.5 rounded-lg font-bold text-[13px] text-white/60 hover:bg-white/5 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleDownload}
              disabled={isExporting || !previewUrl}
              className="flex items-center gap-2 px-6 py-2.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 disabled:hover:bg-sky-600 text-white rounded-lg transition-all font-bold text-[13px] shadow-lg shadow-sky-900/20"
            >
              <Download size={16} />
              <span>保存完整图片</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
