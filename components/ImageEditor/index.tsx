import { useRef, useState, useCallback } from 'react';
import Cropper, { ReactCropperElement } from 'react-cropper';
import 'cropperjs/dist/cropper.css';
import { X, RotateCcw, RotateCw, FlipHorizontal, FlipVertical, ZoomIn, ZoomOut, Trash2, MousePointer2, Sparkles, Wand2, Info, Download, Save, Bookmark, Plus } from 'lucide-react';
import type { SavedPrompt, TransformOptions } from '@/types';

import { useSettingsStore } from '@/stores/settings.store';

interface ImageEditorProps {
  imageUrl: string;
  action?: 'analysis' | 'transform' | 'save';
  onSave: (base64: string, mimeType: string, isTransform: boolean, instructions: string, transformOptions?: TransformOptions) => void;
  onCancel: () => void;
}

const ASPECT_RATIOS: { label: string; value: number | undefined }[] = [
  { label: 'Auto from crop', value: undefined },
  { label: '1:1', value: 1 },
  { label: '2:3', value: 2 / 3 },
  { label: '3:2', value: 3 / 2 },
  { label: '3:4', value: 3 / 4 },
  { label: '4:3', value: 4 / 3 },
  { label: '4:5', value: 4 / 5 },
  { label: '5:4', value: 5 / 4 },
  { label: '9:16', value: 9 / 16 },
  { label: '16:9', value: 16 / 9 },
  { label: '21:9', value: 21 / 9 },
];

const RESOLUTIONS = ['1K', '2K (Default)', '4K'];
const THINKING_LEVELS = ['Minimal (Default)', 'Low', 'Medium', 'High'];

const PROMPT_TEMPLATES: { label: string; prompt: string; hint: string }[] = [
  {
    label: 'Quick Clone (Default)',
    prompt: 'Recreate this product image faithfully. Keep the same composition, colors, lighting, and style. Reproduce every visual detail as accurately as possible while producing a clean, high-quality result.',
    hint: 'Reconstruct the original design faithfully.',
  },
  {
    label: 'Detailed Design Extraction',
    prompt: 'Analyze and recreate every design element of this product image in detail: layout structure, typography, color palette (provide hex codes), spacing, shadows, gradients, icons, and visual hierarchy. Output a pixel-perfect recreation with all design tokens preserved.',
    hint: 'Extract full design system from the image.',
  },
  {
    label: 'Professional Enhancement',
    prompt: 'Enhance this product image to professional studio quality. Improve lighting, color balance, sharpness, and contrast. Remove any imperfections. Add subtle professional touches like refined shadows and highlights while keeping the product recognizable.',
    hint: 'Studio-quality enhancement of the product.',
  },
  {
    label: 'Marketing Creative',
    prompt: 'Transform this product image into an eye-catching marketing visual. Create a bold, vibrant composition optimized for social media and ads. Add dynamic lighting, modern gradients, and a premium feel that drives engagement and conversions.',
    hint: 'Create scroll-stopping marketing visuals.',
  },
  {
    label: 'Background Swap',
    prompt: 'Keep the main product/subject exactly as-is but replace the background with a clean, professional studio backdrop. Use soft gradient lighting with neutral tones. Ensure natural edges and shadows where the product meets the new background.',
    hint: 'Swap background while preserving the subject.',
  },
  {
    label: 'Custom Only',
    prompt: '',
    hint: 'Use only your custom instructions below.',
  },
];

export default function ImageEditor({ imageUrl, action, onSave, onCancel }: ImageEditorProps) {
  const { settings, updateSettings } = useSettingsStore();
  const cropperRef = useRef<ReactCropperElement>(null);

  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(50);
  const [flipH, setFlipH] = useState(1);
  const [flipV, setFlipV] = useState(1);
  const [aspectRatio, setAspectRatio] = useState<number | undefined>(undefined);
  const [resolution, setResolution] = useState('2K (Default)');
  const [thinkingLevel, setThinkingLevel] = useState('Minimal (Default)');
  const [directMode, setDirectMode] = useState(true);
  const [searchGrounding, setSearchGrounding] = useState(false);
  const [promptTemplate, setPromptTemplate] = useState(0);
  const [customInstructions, setCustomInstructions] = useState('');
  const [savingPrompt, setSavingPrompt] = useState(false);
  const [newPromptName, setNewPromptName] = useState('');

  const savedPrompts: SavedPrompt[] = settings.customPrompts || [];

  const onCropperReady = useCallback(() => {
    setReady(true);
    console.log('[ImageEditor] Cropper ready!');
  }, []);

  const onCropperError = useCallback(() => {
    setError('Failed to load image');
  }, []);

  // === Controls ===
  const handleRotate = (deg: number) => {
    cropperRef.current?.cropper.rotate(deg);
    setRotation(prev => prev + deg);
  };

  const handleRotationSlider = (value: number) => {
    const cropper = cropperRef.current?.cropper;
    if (!cropper) return;
    cropper.rotateTo(value);
    setRotation(value);
  };

  const handleZoomSlider = (value: number) => {
    const cropper = cropperRef.current?.cropper;
    if (!cropper) return;
    const ratio = value / 50;
    cropper.zoomTo(ratio);
    setZoom(value);
  };

  const handleFlipH = () => {
    const newFlip = flipH * -1;
    cropperRef.current?.cropper.scaleX(newFlip);
    setFlipH(newFlip);
  };

  const handleFlipV = () => {
    const newFlip = flipV * -1;
    cropperRef.current?.cropper.scaleY(newFlip);
    setFlipV(newFlip);
  };

  const handleAspectRatio = (value: number | undefined) => {
    setAspectRatio(value);
    cropperRef.current?.cropper.setAspectRatio(value || NaN);
  };

  const handleReset = () => {
    const cropper = cropperRef.current?.cropper;
    if (!cropper) return;
    cropper.reset();
    setRotation(0);
    setZoom(50);
    setFlipH(1);
    setFlipV(1);
    setAspectRatio(undefined);
  };

  const handleClear = () => {
    cropperRef.current?.cropper.clear();
  };

  const handleSelectAll = () => {
    const cropper = cropperRef.current?.cropper;
    if (!cropper) return;
    const containerData = cropper.getContainerData();
    cropper.setCropBoxData({
      left: 0, top: 0,
      width: containerData.width,
      height: containerData.height,
    });
  };

  // === Export ===
  const getCroppedCanvas = () => {
    try {
      const cropper = cropperRef.current?.cropper;
      if (!cropper) return null;
      let maxW = 2048;
      if (resolution === '1K') maxW = 1024;
      if (resolution === '4K') maxW = 4096;
      return cropper.getCroppedCanvas({ maxWidth: maxW, maxHeight: maxW });
    } catch (err) {
      console.error('[ImageEditor] getCroppedCanvas failed:', err);
      setError('Failed to export image. Try reloading.');
      return null;
    }
  };

  const buildFinalPrompt = (): string => {
    const templatePrompt = PROMPT_TEMPLATES[promptTemplate]?.prompt || '';
    const custom = customInstructions.trim();
    if (templatePrompt && custom) return `${templatePrompt}\n\nAdditional instructions: ${custom}`;
    if (templatePrompt) return templatePrompt;
    if (custom) return custom;
    return 'Enhance and professionally remix this product image.';
  };

  const handleSaveCustomPrompt = async () => {
    const finalPrompt = buildFinalPrompt();
    if (!finalPrompt || !newPromptName.trim()) return;
    const newSaved: SavedPrompt = {
      id: `prompt_${Date.now()}`,
      name: newPromptName.trim(),
      prompt: finalPrompt,
      createdAt: Date.now(),
    };
    await updateSettings({ customPrompts: [...savedPrompts, newSaved] });
    setNewPromptName('');
    setSavingPrompt(false);
  };

  const handleDeleteCustomPrompt = async (id: string) => {
    await updateSettings({ customPrompts: savedPrompts.filter(p => p.id !== id) });
  };

  const handleLoadCustomPrompt = (saved: SavedPrompt) => {
    setPromptTemplate(PROMPT_TEMPLATES.length - 1); // "Custom Only"
    setCustomInstructions(saved.prompt);
  };

  const getAspectRatioLabel = (): string | undefined => {
    if (aspectRatio === undefined) return undefined;
    const found = ASPECT_RATIOS.find(a => a.value === aspectRatio);
    return found?.label;
  };

  const handleSave = (isTransform: boolean) => {
    const canvas = getCroppedCanvas();
    if (!canvas) return;
    const mimeType = 'image/jpeg';
    const dataUrl = canvas.toDataURL(mimeType, 0.92);
    const base64 = dataUrl.split(',')[1];
    const opts: TransformOptions = {
      resolution,
      thinkingLevel,
      directMode,
      searchGrounding,
      aspectRatio: getAspectRatioLabel(),
    };
    onSave(base64, mimeType, isTransform, buildFinalPrompt(), isTransform ? opts : undefined);
  };

  const handleDownload = () => {
    const canvas = getCroppedCanvas();
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `edited_${Date.now()}.jpg`;
    link.href = canvas.toDataURL('image/jpeg', 0.92);
    link.click();
  };

  const selectClass = "w-full bg-dark-950 border border-dark-800 rounded-lg py-1.5 px-2 text-xs text-white outline-none focus:border-primary-500/50";
  const labelClass = "text-[10px] font-bold text-dark-400 uppercase tracking-widest";
  const hintClass = "text-[9px] text-dark-500 leading-tight";

  return (
    <div className="flex flex-col h-full fade-in">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-dark-950 border-b border-dark-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary-500/10 flex items-center justify-center">
            <Wand2 className="w-4 h-4 text-primary-400" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white tracking-tight">AI Image Studio</h2>
            <p className="text-[10px] text-dark-400 font-medium">Crop, transform & remix with AI</p>
          </div>
        </div>
        <button onClick={onCancel} className="p-1.5 rounded-lg text-dark-500 hover:text-white hover:bg-dark-800 transition-all">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Toolbar */}
      <div className="px-4 py-2 flex items-center gap-2 border-b border-dark-800 bg-dark-900/30 flex-wrap">
        <button onClick={handleReset} className="btn-toolbar"><RotateCcw className="w-3.5 h-3.5" /> Reset</button>
        <button onClick={handleSelectAll} className="btn-toolbar"><MousePointer2 className="w-3.5 h-3.5" /> Select All</button>
        <button onClick={handleClear} className="btn-toolbar text-rose-400"><Trash2 className="w-3.5 h-3.5" /> Clear</button>
        <div className="h-5 w-px bg-dark-700 mx-1" />
        <button onClick={() => handleRotate(-90)} className="btn-toolbar"><RotateCcw className="w-3.5 h-3.5" /> -90°</button>
        <button onClick={() => handleRotate(90)} className="btn-toolbar"><RotateCw className="w-3.5 h-3.5" /> +90°</button>
        <button onClick={handleFlipH} className={`btn-toolbar ${flipH === -1 ? 'text-primary-400' : ''}`}><FlipHorizontal className="w-3.5 h-3.5" /> H</button>
        <button onClick={handleFlipV} className={`btn-toolbar ${flipV === -1 ? 'text-primary-400' : ''}`}><FlipVertical className="w-3.5 h-3.5" /> V</button>
        <div className="h-5 w-px bg-dark-700 mx-1" />
        <button onClick={() => cropperRef.current?.cropper.zoom(0.1)} className="btn-toolbar"><ZoomIn className="w-3.5 h-3.5" /></button>
        <button onClick={() => cropperRef.current?.cropper.zoom(-0.1)} className="btn-toolbar"><ZoomOut className="w-3.5 h-3.5" /></button>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Cropper Canvas */}
        <div className="flex-1 bg-dark-950 overflow-hidden flex flex-col">
          <div className="flex-1 relative">
            {error ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="p-4 rounded-xl bg-rose-500/5 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-3">
                  <Info className="w-4 h-4 shrink-0" /> {error}
                </div>
              </div>
            ) : (
              <Cropper
                ref={cropperRef}
                src={imageUrl}
                style={{ height: '100%', width: '100%' }}
                initialAspectRatio={NaN}
                aspectRatio={aspectRatio || NaN}
                guides={true}
                background={true}
                responsive={true}
                autoCropArea={1}
                checkOrientation={false}
                viewMode={1}
                ready={onCropperReady}
                onError={onCropperError}
              />
            )}
            {!ready && !error && (
              <div className="absolute inset-0 flex items-center justify-center bg-dark-950/80 z-10">
                <div className="flex flex-col items-center">
                  <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mb-4" />
                  <p className="text-xs text-dark-400 font-medium">Loading image...</p>
                </div>
              </div>
            )}
          </div>

          {/* Bottom controls: Rotation & Zoom sliders */}
          <div className="px-4 py-3 bg-dark-900/50 border-t border-dark-800 space-y-2">
            <div className="flex items-center gap-3">
              <RotateCcw className="w-3 h-3 text-dark-500 shrink-0" />
              <input type="range" min="-180" max="180" value={rotation} onChange={(e) => handleRotationSlider(Number(e.target.value))} className="flex-1 accent-primary-500 h-1" />
              <span className="text-[10px] text-dark-400 font-mono w-8 text-right">{rotation}°</span>
              <div className="h-4 w-px bg-dark-700 mx-1" />
              <button onClick={handleFlipH} className={`text-[10px] font-bold px-2 py-0.5 rounded border ${flipH === -1 ? 'border-primary-500 text-primary-400' : 'border-dark-700 text-dark-400'}`}>↔ H</button>
              <button onClick={handleFlipV} className={`text-[10px] font-bold px-2 py-0.5 rounded border ${flipV === -1 ? 'border-primary-500 text-primary-400' : 'border-dark-700 text-dark-400'}`}>↕ V</button>
            </div>
            <div className="flex items-center gap-3">
              <ZoomOut className="w-3 h-3 text-dark-500 shrink-0" />
              <input type="range" min="10" max="200" value={zoom} onChange={(e) => handleZoomSlider(Number(e.target.value))} className="flex-1 accent-primary-500 h-1" />
              <span className="text-[10px] text-dark-400 font-mono w-10 text-right">{zoom}%</span>
            </div>
          </div>
        </div>

        {/* Right: AI Settings Sidebar */}
        <div className="w-[220px] border-l border-dark-800 bg-dark-900/50 flex flex-col">
          <div className="flex-1 p-3 space-y-3.5 overflow-y-auto scrollbar-hide text-left">
            <p className="text-[10px] font-bold text-dark-300 uppercase tracking-widest">AI Settings</p>

            {/* Provider */}
            <div className="space-y-1">
              <label className={labelClass}>Provider</label>
              <select value={settings.activeProvider} onChange={(e) => updateSettings({ activeProvider: e.target.value as any })} className={selectClass}>
                <option value="google">Google AI</option>
                <option value="openai">OpenAI</option>
              </select>
            </div>

            {/* Model */}
            <div className="space-y-1">
              <label className={labelClass}>Model</label>
              <select value={settings.activeProvider === 'openai' ? settings.openaiModel : settings.analysisModel} className={selectClass}>
                {settings.activeProvider === 'openai' ? (
                  <>
                    <option value="gpt-4o">GPT-4o Vision</option>
                    <option value="gpt-4o-mini">GPT-4o Mini</option>
                  </>
                ) : (
                  <>
                    <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                    <option value="gemini-2.5-pro">Gemini 2.5 Pro</option>
                  </>
                )}
              </select>
            </div>

            {/* Prompt Template */}
            <div className="space-y-1">
              <label className={labelClass}>Prompt Template</label>
              <select value={promptTemplate} onChange={(e) => setPromptTemplate(Number(e.target.value))} className={selectClass}>
                {PROMPT_TEMPLATES.map((t, i) => (
                  <option key={t.label} value={i}>{t.label}</option>
                ))}
              </select>
              <p className={hintClass}>{PROMPT_TEMPLATES[promptTemplate]?.hint}</p>
            </div>

            {/* Saved Prompts */}
            <div className="space-y-1.5 pt-2 border-t border-dark-800">
              <div className="flex items-center justify-between">
                <label className={labelClass}>
                  <Bookmark className="w-3 h-3 inline mr-1" />Saved Prompts ({savedPrompts.length})
                </label>
                <button onClick={() => setSavingPrompt(!savingPrompt)} className="text-[10px] text-primary-400 hover:text-primary-300 font-bold flex items-center gap-0.5">
                  <Plus className="w-3 h-3" /> Save Current
                </button>
              </div>

              {savingPrompt && (
                <div className="flex gap-1">
                  <input
                    value={newPromptName}
                    onChange={(e) => setNewPromptName(e.target.value)}
                    placeholder="Prompt name..."
                    className="flex-1 bg-dark-950 border border-dark-700 rounded-lg px-2 py-1 text-[10px] text-white outline-none focus:border-primary-500/50"
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveCustomPrompt()}
                    autoFocus
                  />
                  <button onClick={handleSaveCustomPrompt} className="px-2 py-1 rounded-lg bg-primary-500 text-white text-[10px] font-bold hover:bg-primary-400">
                    <Save className="w-3 h-3" />
                  </button>
                  <button onClick={() => setSavingPrompt(false)} className="px-2 py-1 rounded-lg bg-dark-700 text-dark-300 text-[10px] font-bold hover:bg-dark-600">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              {savedPrompts.length === 0 ? (
                <p className={hintClass}>No saved prompts yet. Configure a template + instructions, then click "Save Current".</p>
              ) : (
                <div className="space-y-1 max-h-32 overflow-y-auto scrollbar-hide">
                  {savedPrompts.map(sp => (
                    <div key={sp.id} className="flex items-center gap-1 group">
                      <button
                        onClick={() => handleLoadCustomPrompt(sp)}
                        className="flex-1 text-left px-2 py-1.5 rounded-lg bg-dark-800/50 border border-dark-700/50 hover:border-primary-500/50 hover:bg-dark-800 transition-all truncate"
                        title={sp.prompt}
                      >
                        <span className="text-[10px] font-medium text-white">{sp.name}</span>
                        <span className="text-[9px] text-dark-500 block truncate">{sp.prompt.slice(0, 60)}...</span>
                      </button>
                      <button
                        onClick={() => handleDeleteCustomPrompt(sp.id)}
                        className="p-1 rounded text-dark-600 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                        title="Delete"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Aspect Ratio */}
            <div className="space-y-1">
              <label className={labelClass}>Aspect Ratio</label>
              <select value={aspectRatio === undefined ? '' : String(aspectRatio)} onChange={(e) => handleAspectRatio(e.target.value === '' ? undefined : Number(e.target.value))} className={selectClass}>
                {ASPECT_RATIOS.map(ar => (
                  <option key={ar.label} value={ar.value === undefined ? '' : String(ar.value)}>{ar.label}</option>
                ))}
              </select>
              <p className={hintClass}>Automatically matches your crop selection.</p>
            </div>

            {/* Resolution */}
            <div className="space-y-1">
              <label className={labelClass}>Resolution</label>
              <select value={resolution} onChange={(e) => setResolution(e.target.value)} className={selectClass}>
                {RESOLUTIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
              <p className={hintClass}>Gemini 3.1 supports 1K, 2K, and 4K.</p>
            </div>

            {/* Thinking Level */}
            <div className="space-y-1">
              <label className={labelClass}>Thinking Level</label>
              <select value={thinkingLevel} onChange={(e) => setThinkingLevel(e.target.value)} className={selectClass}>
                {THINKING_LEVELS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <p className={hintClass}>Higher thinking improves complex edits but uses more tokens.</p>
            </div>

            {/* Google Search Grounding */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={searchGrounding} onChange={(e) => setSearchGrounding(e.target.checked)} className="accent-primary-500 w-3 h-3" />
              <span className="text-[10px] font-bold text-dark-300">Google Search Grounding</span>
            </label>
            <p className={hintClass}>Grounds generation with real-time search results.</p>

            {/* Direct Mode */}
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-dark-300">Direct Mode</span>
              <button onClick={() => setDirectMode(!directMode)} className={`w-9 h-5 rounded-full transition-colors ${directMode ? 'bg-primary-500' : 'bg-dark-700'} relative`}>
                <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${directMode ? 'left-[18px]' : 'left-0.5'}`} />
              </button>
            </div>
            <p className={hintClass}>Generates images directly without analysis step (faster).</p>

            {/* Custom Instructions */}
            <div className="space-y-1 pt-2 border-t border-dark-800">
              <label className={labelClass}>Custom Instructions</label>
              <textarea
                value={customInstructions}
                onChange={(e) => setCustomInstructions(e.target.value)}
                placeholder="e.g. 'Make it more vibrant', 'Add a sunset background'..."
                className="w-full h-24 bg-dark-950 border border-dark-800 rounded-lg p-2 text-xs text-white outline-none focus:border-primary-500/50 resize-none scrollbar-hide"
              />
            </div>
          </div>

          {/* Config summary */}
          <div className="p-3 bg-dark-950/50 border-t border-dark-800">
            <div className="p-2 rounded-lg bg-dark-800/50 border border-dark-700/50">
              <p className="text-[9px] font-bold text-dark-400 uppercase mb-1">Configuration</p>
              <p className="text-[10px] text-white">Provider: <span className="text-primary-400">{settings.activeProvider}</span></p>
              <p className="text-[10px] text-white">Model: <span className="text-primary-400">
                {settings.activeProvider === 'openai' ? settings.openaiModel : settings.analysisModel}
              </span></p>
              <p className="text-[10px] text-white">Resolution: <span className="text-primary-400">{resolution}</span></p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 flex items-center justify-between border-t border-dark-800 bg-dark-950">
        <div className="flex gap-2">
          <button onClick={() => handleSave(false)} className="px-5 py-2 rounded-xl bg-dark-800 border border-dark-700 text-white text-xs font-bold hover:bg-dark-700 transition-all">
            Product Analysis
          </button>
          <button
            onClick={() => handleSave(true)}
            className={`px-5 py-2 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 text-white text-xs font-bold shadow-lg shadow-primary-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 ${action === 'transform' ? 'ring-2 ring-primary-400 ring-offset-2 ring-offset-dark-950' : ''}`}
          >
            <Sparkles className="w-3.5 h-3.5" /> Remix (Pro)
          </button>
        </div>

        <div className="flex gap-2 items-center">
          <button onClick={handleReset} className="btn-toolbar"><RotateCcw className="w-3.5 h-3.5" /> Reset</button>
          <button onClick={handleSelectAll} className="btn-toolbar"><MousePointer2 className="w-3.5 h-3.5" /> Select All</button>
          <button onClick={handleClear} className="btn-toolbar text-rose-400"><Trash2 className="w-3.5 h-3.5" /> Clear</button>
          <button onClick={handleDownload} className="btn-toolbar text-emerald-400"><Download className="w-3.5 h-3.5" /> Save</button>
        </div>
      </div>

      {/* Status bar */}
      <div className="px-4 py-1.5 bg-dark-950 border-t border-dark-800 text-center">
        <p className="text-[9px] text-dark-500">Drag to select area &bull; Resize handles &bull; Double-click to toggle drag mode &bull; Cmd+V to paste</p>
      </div>

      <style>{`
        .btn-toolbar {
          display: flex; align-items: center; gap: 6px; padding: 6px 12px;
          border-radius: 8px; background: rgba(30,41,59,0.5); border: 1px solid rgba(51,65,85,0.5);
          color: #94a3b8; font-size: 11px; font-weight: 600; transition: all 0.2s;
        }
        .btn-toolbar:hover { background: rgba(51,65,85,0.8); color: white; border-color: rgba(71,85,105,0.8); }
        .cropper-view-box, .cropper-face { border-radius: 0; }
        .cropper-container { background-image: linear-gradient(45deg, #1a1a2e 25%, transparent 25%), linear-gradient(-45deg, #1a1a2e 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1a1a2e 75%), linear-gradient(-45deg, transparent 75%, #1a1a2e 75%); background-size: 20px 20px; background-position: 0 0, 0 10px, 10px -10px, -10px 0; }
        .cropper-point { background-color: #6366f1 !important; border-radius: 50% !important; width: 10px !important; height: 10px !important; opacity: 1 !important; }
        .cropper-line { background-color: #6366f1 !important; }
        .cropper-dashed { border-color: rgba(99,102,241,0.5) !important; }
      `}</style>
    </div>
  );
}
