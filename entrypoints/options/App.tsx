import { useState, useEffect } from 'react';
import { Sparkles, Key, Settings2, BarChart3, Save, Plus, X, CheckCircle, XCircle, Loader2, Eye, EyeOff, Zap } from 'lucide-react';
import { useSettingsStore } from '@/stores/settings.store';
import { ANALYSIS_MODELS, LANGUAGES } from '@/constants/prompts';
import { geminiService } from '@/services/gemini.service';
import { openAiService } from '@/services/openai.service';
import { falService } from '@/services/fal.service';
import type { AnalysisModel } from '@/types';
import { useUsageStore } from '@/stores/usage.store';



type TabId = 'general' | 'api-keys' | 'templates' | 'data';

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'general', label: 'General', icon: <Settings2 className="w-4 h-4" /> },
  { id: 'api-keys', label: 'API Keys', icon: <Key className="w-4 h-4" /> },
  { id: 'templates', label: 'Product Analysis', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'data', label: 'Data', icon: <Save className="w-4 h-4" /> },
];

// ========== General Tab ==========
function GeneralTab() {
  const { settings, updateSettings } = useSettingsStore();

  return (
    <div className="space-y-8">
      {/* Analysis Model */}
      <section className="card">
        <h2 className="section-title">Analysis Model</h2>
        <div className="space-y-4">
          <div>
            <label className="label">Active AI Provider</label>
            <div className="grid grid-cols-3 gap-3 mt-1.5">
              <button 
                onClick={() => updateSettings({ activeProvider: 'google' })}
                className={`flex flex-col items-start gap-1 p-3 rounded-xl border text-left transition-all ${settings.activeProvider === 'google' ? 'bg-primary-500/10 border-primary-500 ring-1 ring-primary-500' : 'bg-dark-900 border-dark-700 hover:border-dark-600'}`}
              >
                <span className={`text-xs font-bold ${settings.activeProvider === 'google' ? 'text-primary-400' : 'text-dark-400'}`}>GOOGLE AI</span>
                <span className="text-[10px] text-dark-500">Gemini 2.5 Pro/Flash</span>
              </button>
              <button 
                onClick={() => updateSettings({ activeProvider: 'openai' })}
                className={`flex flex-col items-start gap-1 p-3 rounded-xl border text-left transition-all ${settings.activeProvider === 'openai' ? 'bg-primary-500/10 border-primary-500 ring-1 ring-primary-500' : 'bg-dark-900 border-dark-700 hover:border-dark-600'}`}
              >
                <span className={`text-xs font-bold ${settings.activeProvider === 'openai' ? 'text-primary-400' : 'text-dark-400'}`}>OPENAI</span>
                <span className="text-[10px] text-dark-500">GPT-4o Vision & DALL-E</span>
              </button>
              <button 
                onClick={() => updateSettings({ activeProvider: 'fal' })}
                className={`flex flex-col items-start gap-1 p-3 rounded-xl border text-left transition-all ${settings.activeProvider === 'fal' ? 'bg-primary-500/10 border-primary-500 ring-1 ring-primary-500' : 'bg-dark-900 border-dark-700 hover:border-dark-600'}`}
              >
                <span className={`text-xs font-bold ${settings.activeProvider === 'fal' ? 'text-primary-400' : 'text-dark-400'}`}>FAL.AI</span>
                <span className="text-[10px] text-dark-500">FLUX.1 & Kling Video</span>
              </button>
            </div>
          </div>

          <div>
            <label className="label">Image Analysis Model</label>
            <select
              value={settings.activeProvider === 'openai' ? settings.openaiModel : (settings.activeProvider === 'fal' ? settings.falModel : settings.analysisModel)}
              onChange={(e) => {
                const val = e.target.value;
                if (settings.activeProvider === 'openai') {
                   updateSettings({ openaiModel: val as any });
                } else if (settings.activeProvider === 'fal') {
                   updateSettings({ falModel: val as any });
                } else {
                   updateSettings({ analysisModel: val as any });
                }
              }}
              className="input-field"
            >
              {settings.activeProvider === 'openai' ? (
                <>
                  <option value="gpt-4o">GPT-4o (Vision)</option>
                  <option value="gpt-4o-mini">GPT-4o Mini (Fast)</option>
                </>
              ) : settings.activeProvider === 'fal' ? (
                <>
                  <option value="flux.1">FLUX.1 (Hyper-Realistic)</option>
                  <option value="flux-inpaint">FLUX Inpaint (Editing)</option>
                  <option value="kling-2.5">Kling 2.5 (Video)</option>
                </>
              ) : (
                <>
                  <option value="gemini-2.5-flash">Gemini 2.5 Flash (Fastest)</option>
                  <option value="gemini-2.5-pro">Gemini 2.5 Pro (Powerful)</option>
                </>
              )}
            </select>
            <p className="text-xs text-dark-500 mt-1.5">
              The model used for visual understanding and attribute extraction.
            </p>
          </div>


          <div>
            <label className="label">Reasoning Effort</label>
            <select
              value={settings.reasoningEffort}
              onChange={(e) => updateSettings({ reasoningEffort: e.target.value as 'low' | 'medium' | 'high' })}
              className="input-field"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <p className="text-xs text-dark-500 mt-1.5">
              Controls how much reasoning the model performs. Higher levels provide more thoughtful analysis but take longer and cost more.
            </p>
          </div>

          <div>
            <label className="label">Product Analysis Language</label>
            <select
              value={settings.analysisLanguage}
              onChange={(e) => updateSettings({ analysisLanguage: e.target.value })}
              className="input-field"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>{lang}</option>
              ))}
            </select>
            <p className="text-xs text-dark-500 mt-1.5">
              Choose the language for product analysis only. Image generation prompts and outputs will always be in English.
            </p>
          </div>
        </div>
      </section>

      {/* Extension Behavior */}
      <section className="card">
        <h2 className="section-title">Extension Behavior</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-dark-200">Enable extension on all websites by default</p>
            <p className="text-xs text-dark-500 mt-0.5">
              When enabled, the extension will work on all websites unless you specifically disable it.
            </p>
          </div>
          <button
            onClick={() => updateSettings({ enableOnAllSites: !settings.enableOnAllSites })}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.enableOnAllSites ? 'bg-primary-600' : 'bg-dark-600'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                settings.enableOnAllSites ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Download Settings */}
      <section className="card">
        <h2 className="section-title">Download Settings</h2>
        <div className="space-y-4">
          <div>
            <label className="label">Download Folder Name</label>
            <input
              type="text"
              value={settings.downloadFolder}
              onChange={(e) => updateSettings({ downloadFolder: e.target.value })}
              className="input-field"
              placeholder="AIProductAnalyzer"
            />
            <p className="text-xs text-dark-500 mt-1.5">
              Generated images will be saved to Downloads/{settings.downloadFolder}/
            </p>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-dark-200">Automatically download generated images</p>
              <p className="text-xs text-dark-500 mt-0.5">
                When disabled, you'll need to manually save the generated images.
              </p>
            </div>
            <button
              onClick={() => updateSettings({ autoDownload: !settings.autoDownload })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.autoDownload ? 'bg-primary-600' : 'bg-dark-600'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings.autoDownload ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

// ========== API Keys Tab ==========
function ApiKeysTab() {
  const { settings, updateSettings, addGoogleKey, removeGoogleKey, addOpenaiKey, removeOpenaiKey } = useSettingsStore();
  const [newKey, setNewKey] = useState('');
  const [newOpenaiKey, setNewOpenaiKey] = useState('');
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [testMessage, setTestMessage] = useState('');
  const [showKeys, setShowKeys] = useState(false);

  const handleAddKey = () => {
    if (!newKey.trim()) return;
    addGoogleKey(newKey.trim());
    setNewKey('');
  };

  const handleTestConnection = async () => {
    const hasGoogle = settings.apiKeys.googleAiKeys.length > 0;
    const hasOpenAi = (settings.apiKeys.openaiKeys?.length || 0) > 0;
    const hasFal = !!settings.apiKeys.falAiKey;

    if (!hasGoogle && !hasOpenAi && !hasFal) {
      setTestStatus('error');
      setTestMessage('No API keys configured for any provider');
      return;
    }

    setTestStatus('testing');
    
    let googleOk = true;
    let openAiOk = true;
    let falOk = true;
    
    if (hasGoogle) {
      geminiService.initialize(settings.apiKeys.googleAiKeys);
      const res = await geminiService.testConnection();
      googleOk = res.success;
    }
    
    if (hasOpenAi) {
      openAiService.initialize(settings.apiKeys.openaiKeys);
      const res = await openAiService.testConnection();
      openAiOk = res.success;
    }

    if (hasFal) {
      try {
        falService.initialize(settings.apiKeys.falAiKey!);
        falOk = await falService.testConnection();
      } catch {
        falOk = false;
      }
    }

    if (googleOk && openAiOk && falOk) {
      setTestStatus('success');
      setTestMessage('All configured connections are active');
    } else {
      setTestStatus('error');
      setTestMessage(`Connection failed: ${!googleOk ? 'Google ' : ''}${!openAiOk ? 'OpenAI ' : ''}${!falOk ? 'Fal.ai' : ''}`);
    }
  };

  return (


    <div className="space-y-8">
      <section className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-primary-500/10 flex items-center justify-center">
            <Key className="w-5 h-5 text-primary-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">API Configuration</h2>
            <p className="text-xs text-dark-400">Configure your own keys for unlimited privacy</p>
          </div>
        </div>

        <div className="space-y-8">
          {/* Fal.ai Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-6 bg-purple-500 rounded-full" />
              <h3 className="text-sm font-bold text-white tracking-widest uppercase">Fal.ai Engine</h3>
            </div>
            
            <div>
              <label className="label">API Key</label>
              <div className="flex gap-2">
                <input
                  type={showKeys ? 'text' : 'password'}
                  value={settings.apiKeys.falAiKey || ''}
                  onChange={(e) => updateSettings({ apiKeys: { ...settings.apiKeys, falAiKey: e.target.value } })}
                  placeholder="key-...."
                  className="input-field flex-1"
                />
                <button onClick={() => setShowKeys(!showKeys)} className="px-3 rounded-xl bg-dark-900 border border-dark-700 text-dark-400 hover:text-white transition-all">
                  {showKeys ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[10px] text-dark-500 mt-2">
                Required for FLUX Generation & Kling Video processing.{' '}
                <a href="https://fal.ai/dashboard/keys" target="_blank" rel="noopener" className="text-purple-400 hover:underline">Get key</a>
              </p>
            </div>
          </div>

          <div className="h-px bg-dark-800" />

          {/* OpenAI Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-6 bg-primary-500 rounded-full" />
              <h3 className="text-sm font-bold text-white tracking-widest uppercase">OpenAI Engine</h3>
            </div>
            
            <div>
              <label className="label">Add New Key</label>
              <div className="flex gap-2">
                <input
                  type={showKeys ? 'text' : 'password'}
                  value={newOpenaiKey}
                  onChange={(e) => setNewOpenaiKey(e.target.value)}
                  placeholder="sk-...."
                  className="input-field flex-1"
                  onKeyDown={(e) => e.key === 'Enter' && newOpenaiKey.trim() && (addOpenaiKey(newOpenaiKey.trim()), setNewOpenaiKey(''))}
                />
                <button onClick={() => { if (newOpenaiKey.trim()) { addOpenaiKey(newOpenaiKey.trim()); setNewOpenaiKey(''); } }} className="btn-primary px-4 flex items-center gap-2">
                  <Plus className="w-4 h-4" /> Add
                </button>
              </div>

              {(settings.apiKeys.openaiKeys?.length || 0) > 0 && (
                <div className="mt-3 grid gap-2">
                  {settings.apiKeys.openaiKeys.map((key, i) => (
                    <div key={i} className="flex items-center gap-3 p-2.5 bg-dark-900/50 rounded-xl border border-dark-800 group">
                      <div className="w-6 h-6 rounded-lg bg-primary-500/10 flex items-center justify-center text-[10px] font-bold text-primary-400">
                        {i + 1}
                      </div>
                      <span className="text-xs text-dark-400 font-mono flex-1 truncate">
                        {showKeys ? key : `${key.substring(0, 8)}${'•'.repeat(20)}${key.substring(key.length - 4)}`}
                      </span>
                      <button onClick={() => removeOpenaiKey(i)} className="text-dark-500 hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-all">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              
              <p className="text-[10px] text-dark-500 mt-2">
                GPT-4o Vision analysis & DALL-E 3 generation. Multi-key rotation enabled.{' '}
                <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener" className="text-primary-400 hover:underline">Get key</a>
              </p>
            </div>
          </div>

          <div className="h-px bg-dark-800" />

          {/* Google Section */}
          <div className="space-y-4">
             <div className="flex items-center gap-2">
              <div className="w-1.5 h-6 bg-emerald-500 rounded-full" />
              <h3 className="text-sm font-bold text-white tracking-widest uppercase">Google AI Engine</h3>
            </div>

            <div>
              <label className="label">Add New Key</label>
              <div className="flex gap-2">
                <input
                  type={showKeys ? 'text' : 'password'}
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value)}
                  placeholder="AIza..."
                  className="input-field flex-1"
                  onKeyDown={(e) => e.key === 'Enter' && handleAddKey()}
                />
                <button onClick={handleAddKey} className="btn-primary px-4 flex items-center gap-2">
                  <Plus className="w-4 h-4" /> Add
                </button>
              </div>

              {settings.apiKeys.googleAiKeys.length > 0 && (
                <div className="mt-3 grid gap-2">
                  {settings.apiKeys.googleAiKeys.map((key, i) => (
                    <div key={i} className="flex items-center gap-3 p-2.5 bg-dark-900/50 rounded-xl border border-dark-800 group">
                      <div className="w-6 h-6 rounded-lg bg-emerald-500/10 flex items-center justify-center text-[10px] font-bold text-emerald-400">
                        {i + 1}
                      </div>
                      <span className="text-xs text-dark-400 font-mono flex-1 truncate">
                        {showKeys ? key : `${key.substring(0, 8)}${'•'.repeat(20)}${key.substring(key.length - 4)}`}
                      </span>
                      <button onClick={() => removeGoogleKey(i)} className="text-dark-500 hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-all">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              
              <p className="text-[10px] text-dark-500 mt-2">
                Gemini 1.5/2.5 models support. Multi-key rotation enabled.{' '}
                <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" className="text-emerald-400 hover:underline">Get key</a>
              </p>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-dark-800">
            <button
              onClick={handleTestConnection}
              disabled={testStatus === 'testing'}
              className="w-full py-3 rounded-xl bg-dark-800 border border-dark-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition-all hover:bg-dark-700"
            >
              {testStatus === 'testing' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : testStatus === 'success' ? (
                <CheckCircle className="w-4 h-4 text-emerald-400" />
              ) : testStatus === 'error' ? (
                <XCircle className="w-4 h-4 text-red-400" />
              ) : <Zap className="w-4 h-4 text-amber-400" />}
              {testStatus === 'testing' ? 'Testing Engines...' : 'Validate Key Connections'}
            </button>

            {testStatus !== 'idle' && testStatus !== 'testing' && (
              <div className={`mt-3 p-3 rounded-xl border text-xs text-center ${testStatus === 'success' ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400' : 'bg-red-500/5 border-red-500/20 text-red-400'}`}>
                {testMessage}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>

  );
}

// ========== Templates Tab ==========
function TemplatesTab() {
  return (
    <div className="space-y-8">
      <section className="card">
        <h2 className="section-title">Product Analysis Templates</h2>
        <p className="text-sm text-dark-400 mb-4">
          Create and manage custom templates for product marketing analysis. These templates work with Gemini models.
        </p>

        <div className="p-4 bg-dark-900 rounded-xl border border-dark-700">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">Default Marketing Analysis</span>
                <span className="badge-info">Default</span>
                <span className="badge-success">Active</span>
              </div>
              <p className="text-xs text-dark-400 mt-1">
                You are a **Senior Sales-Intelligence Strategist**. Your task is to perf...
              </p>
            </div>
            <button className="btn-secondary text-xs py-1.5 px-3">Edit</button>
          </div>
        </div>

        <div className="mt-4 p-3 bg-primary-500/5 rounded-lg border border-primary-500/20">
          <p className="text-xs text-primary-400">
            💡 <strong>Product Analysis Template Tips:</strong>
          </p>
          <ul className="text-xs text-dark-400 mt-1.5 space-y-1 ml-5 list-disc">
            <li>Templates can be customized for different analysis styles (technical, marketing, SEO-focused)</li>
            <li>Product information is automatically included in the analysis</li>
            <li>Create separate templates for different product categories or industries</li>
            <li>The default template provides comprehensive marketing analysis with 14 sections</li>
          </ul>
        </div>

        <button className="btn-primary mt-4 flex items-center gap-2">
          <Plus className="w-4 h-4" /> New Template
        </button>
      </section>
    </div>
  );
}

// ========== Data Tab ==========
function DataTab() {
  const handleClearHistory = async () => {
    if (confirm('Are you sure you want to delete all analysis history? This cannot be undone.')) {
      const { StorageService } = await import('@/services/storage.service');
      await StorageService.clearAllAnalyses();
      alert('History cleared successfully.');
    }
  };

  return (
    <div className="space-y-8">
      <section className="card">
        <h2 className="section-title">Data Management</h2>
        <p className="text-sm text-dark-400 mb-4">
          All your data is stored locally on your device. No data is sent to any server other than the AI providers you configure.
        </p>

        <div className="space-y-3">
          <button onClick={handleClearHistory} className="btn-secondary text-sm w-full flex items-center justify-center gap-2 text-red-400 border-red-500/30 hover:bg-red-500/10">
            Clear All Analysis History
          </button>
        </div>

        <div className="mt-4 p-3 bg-dark-900 rounded-lg border border-dark-700">
          <p className="text-xs text-dark-400">
            <strong className="text-dark-200">Privacy Notice:</strong> Your API keys and analysis data are stored exclusively in your browser's local storage (IndexedDB & chrome.storage.local). They are never transmitted to our servers.
          </p>
        </div>
      </section>
    </div>
  );
}

// ========== Main Settings App ==========
export default function App() {
  const { loadSettings } = useSettingsStore();
  const [activeTab, setActiveTab] = useState<TabId>('general');

  useEffect(() => {
    loadSettings();
  }, []);

  const renderTab = () => {
    switch (activeTab) {
      case 'general': return <GeneralTab />;
      case 'api-keys': return <ApiKeysTab />;
      case 'templates': return <TemplatesTab />;
      case 'data': return <DataTab />;
    }
  };

  return (
    <div className="min-h-screen bg-dark-950">
      {/* Header */}
      <header className="bg-dark-900/80 backdrop-blur-xl border-b border-dark-800/50">
        <div className="max-w-3xl mx-auto px-6 py-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-xl shadow-primary-500/30">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">AI Image Studio Settings</h1>
              <p className="text-sm text-dark-400 font-medium">Configure your professional creative workspace</p>
            </div>
          </div>

        </div>

        {/* Tab bar */}
        <div className="max-w-3xl mx-auto px-6">
          <nav className="flex gap-1 -mb-px">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'text-primary-400 border-primary-500'
                    : 'text-dark-400 border-transparent hover:text-dark-200 hover:border-dark-600'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-3xl mx-auto px-6 py-8">
        {renderTab()}
      </main>
    </div>
  );
}
