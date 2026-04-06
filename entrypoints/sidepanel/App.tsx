import { useState, useEffect, useCallback, useMemo } from 'react';
import { Settings, History, Sparkles, Trash2, ExternalLink, ChevronDown, ChevronUp, RefreshCw, Download, FileText, LayoutDashboard, Globe, Zap, CheckCircle2, ShieldAlert, MousePointer2 } from 'lucide-react';
import type { ExtensionMessage, ProductAnalysis } from '@/types';
import { useSettingsStore } from '@/stores/settings.store';
import { useUsageStore } from '@/stores/usage.store';
import { useHistoryStore } from '@/stores/history.store';
import ImageEditor from '@/components/ImageEditor';
import html2pdf from 'html2pdf.js';


// ========== Components ==========

function AnalysisSkeleton() {
  return (
    <div className="p-4 space-y-4 fade-in">
      <div className="flex items-center gap-3">
        <div className="skeleton w-16 h-16 rounded-lg" />
        <div className="space-y-2 flex-1">
          <div className="skeleton h-4 w-3/4 rounded" />
          <div className="skeleton h-3 w-1/2 rounded" />
        </div>
      </div>
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="skeleton h-4 w-2/3 rounded" />
            <div className="skeleton h-3 w-full rounded" />
            <div className="skeleton h-3 w-5/6 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

function Dashboard({ onShowHistory }: { onShowHistory: () => void }) {
  const { settings, updateSettings } = useSettingsStore();
  const { stats, loadUsage } = useUsageStore();
  const [currentHost, setCurrentHost] = useState('');

  useEffect(() => {
    loadUsage();
    browser.tabs.query({ active: true, currentWindow: true }).then(tabs => {
      if (tabs[0]?.url) {
        try {
          setCurrentHost(new URL(tabs[0].url).hostname);
        } catch {
          setCurrentHost('');
        }
      }
    });
  }, []);

  // Unlimited - chỉ đếm số lượt dùng, không giới hạn

  return (
    <div className="space-y-4 fade-in">
      {/* Site Status Card */}
      <div className="card-glass border-emerald-500/20 bg-emerald-500/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
              <Globe className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Site Enabled</p>
              <p className="text-sm font-medium text-white truncate max-w-[140px]">{currentHost || 'Detecting...'}</p>
            </div>
          </div>
          <button className="px-4 py-1.5 rounded-lg bg-red-500/20 text-red-400 text-xs font-bold border border-red-500/30 hover:bg-red-500/30 transition-colors">
            Disable
          </button>
        </div>
      </div>

      {/* AI Configuration Card */}
      <div className="card bg-dark-900/50 border-dark-800">
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs font-bold text-dark-400 uppercase tracking-widest">AI Configured</p>
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-bold text-emerald-400">Ready</span>
          </div>
        </div>
        
        <div className="space-y-3">
          <div className="flex justify-between items-center text-sm">
            <span className="text-dark-400 text-xs">Primary Engine</span>
            <span className="text-white font-medium">{settings.activeProvider === 'openai' ? 'GPT-4.0' : 'Gemini 2.5'}</span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-dark-400 text-xs">Analysis Model</span>
            <span className="text-white font-medium">{settings.activeProvider === 'openai' ? 'GPT-4o Vision' : 'Gemini 2.5 Flash'}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-4">
          <button 
            onClick={() => updateSettings({ activeProvider: 'openai' })}
            className={`flex items-center justify-center gap-2 py-2 rounded-xl border transition-all ${settings.activeProvider === 'openai' ? 'bg-primary-500/20 border-primary-500 text-white shadow-lg shadow-primary-500/10' : 'bg-dark-800/50 border-dark-700 text-dark-400 hover:border-dark-600'}`}
          >
            <div className={`w-3 h-3 rounded-full border-2 ${settings.activeProvider === 'openai' ? 'bg-white border-primary-400' : 'border-dark-600'}`} />
            <span className="text-xs font-bold">OpenAI</span>
          </button>
          <button 
            onClick={() => updateSettings({ activeProvider: 'google' })}
            className={`flex items-center justify-center gap-2 py-2 rounded-xl border transition-all ${settings.activeProvider === 'google' ? 'bg-primary-500/20 border-primary-500 text-white shadow-lg shadow-primary-500/10' : 'bg-dark-800/50 border-dark-700 text-dark-400 hover:border-dark-600'}`}
          >
            <div className={`w-3 h-3 rounded-full border-2 ${settings.activeProvider === 'google' ? 'bg-white border-primary-400' : 'border-dark-600'}`} />
            <span className="text-xs font-bold">Google AI</span>
          </button>
        </div>
      </div>

      {/* Usage Stats Card */}
      <div className="card bg-dark-900/50 border-dark-800">
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs font-bold text-dark-400 uppercase tracking-widest">Today's Usage</p>
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            <span className="text-[10px] font-bold text-emerald-400">Unlimited</span>
          </div>
        </div>
        
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs font-medium text-dark-200">Product Analyses</span>
            <span className="text-xs font-bold text-white">{stats.analyses} today</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs font-medium text-dark-200">Image Generations</span>
            <span className="text-xs font-bold text-white">{stats.generations} today</span>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <button 
          onClick={() => browser.runtime.openOptionsPage()}
          className="flex-1 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-xs font-bold hover:bg-dark-700 transition-all"
        >
          Settings
        </button>
        <button 
          onClick={onShowHistory}
          className="flex-1 py-2.5 rounded-xl bg-dark-800 border border-dark-700 text-white text-xs font-bold hover:bg-dark-700 transition-all"
        >
          History
        </button>
      </div>
    </div>
  );
}


function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center fade-in">
      <div className="w-16 h-16 rounded-2xl bg-dark-800 flex items-center justify-center mb-4">
        <Sparkles className="w-8 h-8 text-dark-500" />
      </div>
      <h3 className="text-sm font-semibold text-white mb-1">No History Yet</h3>
      <p className="text-xs text-dark-500 max-w-[200px]">Perform an analysis to see your results here.</p>
    </div>
  );
}

interface SectionCardProps {

  emoji: string;
  title: string;
  content: string;
  index: number;
}

function SectionCard({ emoji, title, content, index }: SectionCardProps) {
  const [isExpanded, setIsExpanded] = useState(index < 3);

  return (
    <div className="card slide-up" style={{ animationDelay: `${index * 50}ms` }}>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center justify-between w-full text-left group"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-base shrink-0">{emoji}</span>
          <h3 className="text-sm font-semibold text-white group-hover:text-primary-400 transition-colors truncate">
            {title}
          </h3>
        </div>
        <div className="shrink-0 ml-2">
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-dark-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-dark-400" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div className="mt-3 text-sm text-dark-300 leading-relaxed max-w-none fade-in">
          {content.split('\n').map((line, i) => {
            if (!line.trim()) return null;

            // Bold evidence tags
            const formattedLine = line
              .replace(/\*\*DATA\*\*/g, '<span class="badge-info" style="display:inline-flex;align-items:center;padding:1px 6px;font-size:10px;border-radius:9999px;background:rgba(59,130,246,0.15);color:#60a5fa;border:1px solid rgba(59,130,246,0.2)">DATA</span>')
              .replace(/\*\*INFERRED\*\*/g, '<span style="display:inline-flex;align-items:center;padding:1px 6px;font-size:10px;border-radius:9999px;background:rgba(245,158,11,0.15);color:#fbbf24;border:1px solid rgba(245,158,11,0.2)">INFERRED</span>')
              .replace(/\*\*SPECULATIVE\*\*/g, '<span style="display:inline-flex;align-items:center;padding:1px 6px;font-size:10px;border-radius:9999px;background:rgba(239,68,68,0.15);color:#f87171;border:1px solid rgba(239,68,68,0.2)">SPECULATIVE</span>')
              .replace(/\*\*(.+?)\*\*/g, '<strong style="color:#e2e8f0">$1</strong>');

            // Bullet points
            if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
              return (
                <div
                  key={i}
                  className="flex gap-2 ml-1 mb-1.5"
                  dangerouslySetInnerHTML={{
                    __html: `<span style="color:#60a5fa;margin-top:2px">•</span><span>${formattedLine.replace(/^[\s\-\*]+/, '')}</span>`,
                  }}
                />
              );
            }

            // H3 subsections
            if (line.trim().startsWith('### ')) {
              return (
                <h4 key={i} className="text-xs font-semibold text-primary-400 uppercase tracking-wider mt-3 mb-1.5">
                  {line.replace('### ', '')}
                </h4>
              );
            }

            // Numbered lists
            if (/^\s*\d+\.\s/.test(line)) {
              return (
                <div key={i} className="ml-1 mb-1.5" dangerouslySetInnerHTML={{ __html: formattedLine }} />
              );
            }

            return <p key={i} className="mb-1.5" dangerouslySetInnerHTML={{ __html: formattedLine }} />;
          })}
        </div>
      )}
    </div>
  );
}

interface AnalysisViewProps {
  analysis: ProductAnalysis;
  onDelete: (id: string) => void;
}

function AnalysisView({ analysis, onDelete }: AnalysisViewProps) {
  const timeStr = new Date(analysis.timestamp).toLocaleString();
  const fallbackImg = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="#1e293b" width="100" height="100"/><text fill="#64748b" x="50" y="55" text-anchor="middle" font-size="28">📷</text></svg>');

  const handleExportMarkdown = () => {
    let markdown = `# ${analysis.productTitle || 'Product Analysis'}\n\n`;
    markdown += `**Source URL**: [${analysis.sourceDomain}](${analysis.sourceUrl})\n`;
    markdown += `**Date**: ${new Date(analysis.timestamp).toLocaleString()}\n\n`;
    markdown += `---\n\n`;
    
    analysis.sections.forEach((section) => {
      markdown += `## ${section.emoji} ${section.title}\n\n`;
      markdown += `${section.content}\n\n`;
    });
    
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `analysis-${Date.now()}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    const element = document.getElementById(`analysis-report-${analysis.id}`);
    if (!element) return;
    
    const opt = {
      margin:       10,
      filename:     `analysis-${Date.now()}.pdf`,
      image:        { type: 'jpeg' as const, quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true, backgroundColor: '#0f172a' }, // dark theme background
      jsPDF:        { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const }
    };

    html2pdf().set(opt).from(element).save();
  };

  const handleDownloadImage = () => {
    const imgSrc = analysis.imageBase64
      ? `data:image/jpeg;base64,${analysis.imageBase64}`
      : analysis.imageUrl;
    if (!imgSrc) return;
    const link = document.createElement('a');
    link.download = `${(analysis.productTitle || 'image').replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.jpg`;
    link.href = imgSrc;
    link.click();
  };

  return (
    <div id={`analysis-report-${analysis.id}`} className="space-y-3 fade-in relative">
      {/* Header with image preview */}
      <div className="card">
        <div className="flex gap-3">
          <img
            src={analysis.imageBase64 ? `data:image/jpeg;base64,${analysis.imageBase64}` : analysis.imageUrl}
            crossOrigin={!analysis.imageBase64 ? "anonymous" : undefined}
            alt="Product"
            className="w-20 h-20 rounded-lg object-cover border border-dark-700 shrink-0"
            onError={(e) => { (e.target as HTMLImageElement).src = fallbackImg; }}
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">
              {analysis.productTitle || 'Product Analysis'}
            </p>
            <p className="text-xs text-dark-400 mt-0.5">{analysis.sourceDomain}</p>
            <p className="text-xs text-dark-500 mt-0.5">{timeStr}</p>
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
              <span className="badge-info">{analysis.model}</span>
              {analysis.status === 'done' && <span className="badge-success">✓ Done</span>}
              {analysis.status === 'analyzing' && <span className="badge-warning">⏳ Analyzing...</span>}
              {analysis.status === 'error' && (
                <span style={{ display: 'inline-flex', alignItems: 'center', padding: '1px 8px', fontSize: '12px', borderRadius: '9999px', background: 'rgba(239,68,68,0.15)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>✗ Error</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-dark-700/50">
          <a
            href={analysis.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost text-xs flex items-center gap-1 py-1.5 px-2.5"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Source
          </a>
          {analysis.status === 'done' && (
            <>
              <button
                onClick={handleDownloadImage}
                className="btn-ghost text-xs flex items-center gap-1 py-1.5 px-2 hover:text-emerald-400"
              >
                <Download className="w-3.5 h-3.5" /> IMG
              </button>
              <button
                onClick={handleExportMarkdown}
                className="btn-ghost text-xs flex items-center gap-1 py-1.5 px-2 hover:text-primary-400"
              >
                <Download className="w-3.5 h-3.5" /> MD
              </button>
              <button
                onClick={handleExportPdf}
                className="btn-ghost text-xs flex items-center gap-1 py-1.5 px-2 hover:text-rose-400"
              >
                <FileText className="w-3.5 h-3.5" /> PDF
              </button>
            </>
          )}
          <button
            onClick={() => onDelete(analysis.id)}
            className="btn-ghost text-xs flex items-center gap-1 py-1.5 px-2.5 hover:!bg-red-500/10"
            style={{ color: '#f87171' }}
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>
      </div>

      {/* Error message */}
      {analysis.status === 'error' && (
        <div className="card" style={{ borderColor: 'rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.05)' }}>
          <p className="text-sm" style={{ color: '#f87171' }}>❌ {analysis.error}</p>
        </div>
      )}

      {/* Loading skeleton */}
      {analysis.status === 'analyzing' && <AnalysisSkeleton />}

      {/* Section count */}
      {analysis.status === 'done' && analysis.sections.length > 0 && (
        <p className="text-xs text-dark-500 px-1">
          {analysis.sections.length} sections analyzed
        </p>
      )}

      {/* Analysis Sections */}
      {analysis.sections.map((section, i) => (
        <SectionCard
          key={`${section.title}-${i}`}
          emoji={section.emoji}
          title={section.title}
          content={section.content}
          index={i}
        />
      ))}
    </div>
  );
}

// ========== History List ==========

interface HistoryListProps {
  analyses: ProductAnalysis[];
  onSelect: (a: ProductAnalysis) => void;
  selectedId?: string;
}

function HistoryList({ analyses, onSelect, selectedId }: HistoryListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const filteredAnalyses = analyses.filter(a => {
    const matchesSearch = 
      !searchTerm || 
      (a.productTitle && a.productTitle.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (a.sourceDomain && a.sourceDomain.toLowerCase().includes(searchTerm.toLowerCase()));
      
    const matchesDate = 
      !dateFilter || 
      new Date(a.timestamp).toISOString().split('T')[0] === dateFilter;

    return matchesSearch && matchesDate;
  });

  if (analyses.length === 0) return <EmptyState />;

  const fallbackImg = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="#1e293b" width="100" height="100"/><text fill="#64748b" x="50" y="55" text-anchor="middle" font-size="28">📷</text></svg>');

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex gap-2 fade-in">
        <input 
          type="text"
          placeholder="Search product..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input-field py-1.5 px-3 text-xs flex-1 bg-dark-900/50"
        />
        <input 
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="input-field py-1.5 px-2 text-xs w-auto bg-dark-900/50 [color-scheme:dark]"
        />
      </div>

      {filteredAnalyses.length === 0 ? (
        <div className="text-center py-8 text-sm text-dark-500 fade-in">
          No analysis found matching criteria.
        </div>
      ) : (
        <div className="space-y-2 fade-in">
          {filteredAnalyses.map((a) => (
        <button
          key={a.id}
          onClick={() => onSelect(a)}
          className={`w-full text-left p-3 rounded-xl transition-all duration-200 border ${
            selectedId === a.id
              ? 'bg-primary-500/10 border-primary-500/30'
              : 'bg-dark-800/50 border-dark-700/30 hover:bg-dark-800 hover:border-dark-600/50'
          }`}
        >
          <div className="flex items-center gap-3">
            <img
              src={a.imageBase64 ? `data:image/jpeg;base64,${a.imageBase64}` : a.imageUrl}
              crossOrigin={!a.imageBase64 ? "anonymous" : undefined}
              alt=""
              className="w-12 h-12 rounded-lg object-cover border border-dark-700 shrink-0"
              onError={(e) => { (e.target as HTMLImageElement).src = fallbackImg; }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-dark-200 truncate">
                {a.productTitle || 'Analysis'}
              </p>
              <p className="text-xs text-dark-500 mt-0.5">
                {a.sourceDomain} • {new Date(a.timestamp).toLocaleDateString()}
              </p>
            </div>
            {a.status === 'done' && <span className="text-emerald-400 text-xs shrink-0">✓</span>}
            {a.status === 'error' && <span style={{ color: '#f87171' }} className="text-xs shrink-0">✗</span>}
            {a.status === 'analyzing' && (
              <div className="w-3 h-3 rounded-full shrink-0 pulse-glow" style={{ backgroundColor: '#fbbf24' }} />
            )}
          </div>
        </button>
      ))}
        </div>
      )}
    </div>
  );
}

// ========== Main App ==========

type View = 'dashboard' | 'history' | 'detail' | 'editor';

export default function App() {
  const { settings, loadSettings } = useSettingsStore();
  const { stats, loadUsage } = useUsageStore();
  const { analyses, currentAnalysis, loadHistory, addAnalysis, updateAnalysis, setCurrentAnalysis, deleteAnalysis } = useHistoryStore();
  const [view, setView] = useState<View>('dashboard');
  const [editorData, setEditorData] = useState<{imageUrl: string; pageUrl: string; pageTitle?: string; action?: 'analysis' | 'transform' | 'save'} | null>(null);

  // Load settings & history on mount
  useEffect(() => {
    loadSettings();
    loadHistory();
    loadUsage();
  }, []);


  // Lắng nghe message từ background (khi context menu hoặc content script trigger)
  const handleMessage = useCallback(
    (message: ExtensionMessage) => {
      if (message.type === 'ANALYSIS_STARTED') {
        // Background đã bắt đầu phân tích
        const data = (message as any).payload as ProductAnalysis;
        addAnalysis(data);
        setView('detail');
      }

      if (message.type === 'ANALYSIS_COMPLETE') {
        const result = message.payload as ProductAnalysis;
        updateAnalysis(result);
      }

      if (message.type === 'ANALYSIS_ERROR') {
        const { id, error } = message.payload;
        const existing = analyses.find(a => a.id === id);
        if (existing) {
          updateAnalysis({ ...existing, status: 'error', error });
        }
      }
    },
    [analyses, addAnalysis, updateAnalysis],
  );

  useEffect(() => {
    browser.runtime.onMessage.addListener(handleMessage);
    return () => browser.runtime.onMessage.removeListener(handleMessage);
  }, [handleMessage]);

  // Lắng nghe ANALYZE_IMAGE message yêu cầu hiển thị ImageEditor
  const handleAnalyzeFromSidePanel = useCallback(
    (imageUrl: string, pageUrl: string, pageTitle?: string, action: 'analysis' | 'transform' | 'save' = 'analysis') => {
      const activeProvider = settings.activeProvider || 'google';
      const hasGoogleKey = settings.apiKeys.googleAiKeys.length > 0;
      const hasOpenAiKey = (settings.apiKeys.openaiKeys?.length || 0) > 0;

      if (activeProvider === 'google' && !hasGoogleKey) {
        alert('Please add a Google AI API Key in Settings first.');
        browser.runtime.openOptionsPage();
        return;
      }

      if (activeProvider === 'openai' && !hasOpenAiKey) {
        alert('Please add an OpenAI API Key in Settings first.');
        browser.runtime.openOptionsPage();
        return;
      }

      if (action === 'analysis') {
         // Chạy phân tích trực tiếp luôn, không qua ImageEditor
         handleRunAnalysis(undefined, undefined, false, '', { imageUrl, pageUrl, pageTitle });
      } else if (action === 'save') {
        // Tải ảnh trực tiếp qua background, không mở editor
        browser.runtime.sendMessage({
          type: 'DOWNLOAD_IMAGE',
          payload: { imageUrl }
        }).then(resp => {
           if (!resp.ok) alert(`Download failed: ${resp.error}`);
        });
      } else {
         // Transform & các action khác: pre-fetch ảnh thành data URL (bypass CORS) rồi mở ImageEditor
         (async () => {
           let editorUrl = imageUrl;
           try {
             const resp: any = await browser.runtime.sendMessage({
               type: 'FETCH_IMAGE_BASE64',
               payload: { imageUrl },
             });
             if (resp?.ok && resp.data) {
               editorUrl = `data:${resp.data.mimeType || 'image/jpeg'};base64,${resp.data.base64}`;
             }
           } catch {
             // Fallback: dùng URL gốc, ImageEditor sẽ tự retry
           }
           setEditorData({ imageUrl: editorUrl, pageUrl, pageTitle, action });
           setView('editor');
         })();
      }
    },
    [settings]
  );

  
  // Thực hiện phân tích (hoặc transform) sau khi đã xử lý ở ImageEditor
  const handleRunAnalysis = async (base64?: string, mimeType?: string, isTransform: boolean = false, instructions: string = '', overrideData?: {imageUrl: string, pageUrl: string, pageTitle?: string}, transformOptions?: any) => {
    const dataToUse = overrideData || editorData;
    if (!dataToUse) return;
    const { imageUrl, pageUrl, pageTitle } = dataToUse;

    const placeholder: ProductAnalysis = {
      id: `analysis_${Date.now()}`,
      timestamp: Date.now(),
      imageUrl,
      imageBase64: base64,
      sourceUrl: pageUrl,
      sourceDomain: (() => { try { return new URL(pageUrl).hostname; } catch { return 'unknown'; } })(),
      productTitle: pageTitle,
      model: settings.activeProvider === 'fal' ? settings.falModel : (settings.activeProvider === 'openai' ? settings.openaiModel : settings.analysisModel),
      sections: [],
      status: 'analyzing',
    };

    addAnalysis(placeholder);
    setView('detail');

    try {
      // Gửi request phân tích/transform tới background script
      const response: any = await browser.runtime.sendMessage({
        type: 'EXECUTE_ANALYSIS',
        payload: { imageUrl, pageUrl, pageTitle, base64, mimeType, isTransform, instructions, transformOptions },
      });

      if (response?.ok && response.data) {
        updateAnalysis({ ...response.data, id: placeholder.id });
      } else {
        updateAnalysis({
          ...placeholder,
          status: 'error',
          error: response?.error || 'Unknown error',
        });
      }
    } catch (error) {
      updateAnalysis({
        ...placeholder,
        status: 'error',
        error: (error as Error).message,
      });
    }
  };

  // Lắng nghe REQUEST_UI_EDITOR message (từ content script qua background)
  useEffect(() => {
    const listener = (message: ExtensionMessage) => {
      if (message.type === 'REQUEST_UI_EDITOR') {
        const { imageUrl, pageUrl, pageTitle, action } = message.payload;
        handleAnalyzeFromSidePanel(imageUrl, pageUrl, pageTitle, action);
      }
    };
    browser.runtime.onMessage.addListener(listener);
    return () => browser.runtime.onMessage.removeListener(listener);
  }, [handleAnalyzeFromSidePanel]);


  const handleDelete = async (id: string) => {
    await deleteAnalysis(id);
    if (currentAnalysis?.id === id) {
      setView('history');
    }
  };

  const handleSelectAnalysis = (analysis: ProductAnalysis) => {
    setCurrentAnalysis(analysis);
    setView('detail');
  };


  return (
    <div className="min-h-screen bg-dark-950">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-dark-950/80 backdrop-blur-xl border-b border-dark-800/50">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            {(view === 'detail' || view === 'history' || view === 'editor') && (
              <button
                onClick={() => setView('dashboard')}
                className="btn-ghost py-1 px-2 text-sm"
              >
                ←
              </button>
            )}
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shadow-primary-500/20">
                <LayoutDashboard className="w-4 h-4 text-white" />
              </div>
              <h1 className="text-sm font-bold text-white tracking-tight">
                {view === 'detail' ? 'Analysis' : view === 'history' ? 'History' : view === 'editor' ? 'Editor' : 'AI Image Studio'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {view !== 'history' && (
              <button
                onClick={() => { loadHistory(); setView('history'); }}
                className="btn-ghost py-1.5 px-2 text-dark-300 hover:text-white"
                title="History"
              >
                <History className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => browser.runtime.openOptionsPage()}
              className="btn-ghost py-1.5 px-2 text-dark-300 hover:text-white"
              title="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>


      {/* Content */}
      <main className="p-3">
        {view === 'dashboard' && (
          <Dashboard onShowHistory={() => setView('history')} />
        )}

        {view === 'history' && (
          <HistoryList
            analyses={analyses}
            onSelect={handleSelectAnalysis}
            selectedId={currentAnalysis?.id}
          />
        )}

        {view === 'detail' && currentAnalysis && (
          <AnalysisView analysis={currentAnalysis} onDelete={handleDelete} />
        )}

        {view === 'editor' && editorData && (
          <ImageEditor 
            imageUrl={editorData.imageUrl} 
            action={editorData.action}
            onSave={(b64, mime, transform, inst, opts) => handleRunAnalysis(b64, mime, transform, inst, undefined, opts)} 
            onCancel={() => setView('dashboard')} 
          />
        )}

        {view === 'detail' && !currentAnalysis && (
          <div className="flex flex-col items-center justify-center py-20 text-dark-500">
            <ShieldAlert className="w-12 h-12 mb-4 opacity-20" />
            <p className="text-sm">Analysis not found</p>
            <button onClick={() => setView('dashboard')} className="mt-4 text-primary-400 text-xs font-bold">Back to Dashboard</button>
          </div>
        )}
      </main>

    </div>
  );
}
