import React, { useState, useEffect, useCallback } from 'react';
import { WorkflowStep, DesignBrief, DesignIdea, AspectRatio, ASPECT_RATIOS, SavedProject } from './types';
import { WorkflowStepper } from './components/WorkflowStepper';
import { SmartInput } from './components/SmartInput';
import { analyzeBriefWithAI, generateDesignIdeas, generateVisualConcepts, checkApiKey } from './services/geminiService';
import ReactMarkdown from 'react-markdown';
import icon from "./src/assets/icon.ico";

/**

* Full App.tsx
* * SettingsModal now accepts positive/negative prompt via props
* * App composes finalPrompt and sends it to generateVisualConcepts (cast as any to avoid type mismatch)
* * Saves prompts in localStorage and in project history
    */

// --- SETTINGS MODAL COMPONENT ---
interface SettingsModalProps {
onClose: () => void;
positivePrompt: string;
negativePrompt: string;
setPositivePrompt: (v: string) => void;
setNegativePrompt: (v: string) => void;
onSaveKey?: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({
onClose,
positivePrompt,
negativePrompt,
setPositivePrompt,
setNegativePrompt,
onSaveKey
}) => {
const [geminiKey, setGeminiKey] = useState('');

useEffect(() => {
setGeminiKey(localStorage.getItem('gemini_api_key') || '');
}, []);

// optional local edits before commit
const [localPos, setLocalPos] = useState(positivePrompt || '');
const [localNeg, setLocalNeg] = useState(negativePrompt || '');

useEffect(() => { setLocalPos(positivePrompt); }, [positivePrompt]);
useEffect(() => { setLocalNeg(negativePrompt); }, [negativePrompt]);

const handleSave = () => {
// save gemini key
if (geminiKey.trim()) localStorage.setItem('gemini_api_key', geminiKey.trim());
else localStorage.removeItem('gemini_api_key');

// save prompts
if (localPos.trim()) localStorage.setItem('positive_prompt', localPos.trim());
else localStorage.removeItem('positive_prompt');

if (localNeg.trim()) localStorage.setItem('negative_prompt', localNeg.trim());
else localStorage.removeItem('negative_prompt');

// propagate to App state
setPositivePrompt(localPos);
setNegativePrompt(localNeg);

// If parent wants to re-check API key, call
if (onSaveKey) onSaveKey();

// Reload to apply changes and re-check auth (keeps previous behavior)
window.location.reload();

};

return ( <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in"> <div className="glass-panel w-full max-w-xl rounded-2xl p-6 shadow-2xl animate-scale-in relative"> <button onClick={onClose} className="absolute top-4 right-4 text-slate-500 hover:text-white">×</button>
    <h3 className="text-xl font-display font-bold text-white mb-4 flex items-center gap-2">
      <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
      System Settings
    </h3>

    <div className="space-y-5">
      <div>
        <label className="block text-xs font-bold text-indigo-400 mb-2 uppercase tracking-wider">Gemini API Key (Optional)</label>
        <input
          type="password"
          value={geminiKey}
          onChange={(e) => setGeminiKey(e.target.value)}
          className="glass-input w-full rounded-xl p-3 text-white text-sm font-mono placeholder-slate-600 outline-none"
          placeholder="Enter Gemini / Google API Key"
        />
        <p className="text-[10px] text-slate-500 mt-1">Key used for analysis & image generation (can be set later).</p>
      </div>

      {/* Positive & Negative Prompt */}
      <div>
        <label className="block text-xs font-bold text-indigo-400 mb-2 uppercase tracking-wider">Default Positive Prompt</label>
        <textarea
          rows={3}
          value={localPos}
          onChange={(e) => setLocalPos(e.target.value)}
          className="w-full glass-input rounded-xl p-3 text-white text-sm font-mono outline-none"
          placeholder="Describe what you want the image to contain, style, mood..."
        />
        <p className="text-[10px] text-slate-500 mt-1">Will be used as default positive prompt in visualization.</p>
      </div>

      <div>
        <label className="block text-xs font-bold text-indigo-400 mb-2 uppercase tracking-wider">Default Negative Prompt</label>
        <textarea
          rows={3}
          value={localNeg}
          onChange={(e) => setLocalNeg(e.target.value)}
          className="w-full glass-input rounded-xl p-3 text-white text-sm font-mono outline-none"
          placeholder="Things to avoid: blurry, low-res, deformed anatomy, watermark..."
        />
        <p className="text-[10px] text-slate-500 mt-1">Used to instruct the image model what to avoid.</p>
      </div>
    </div>

    <div className="mt-6 flex justify-end gap-3">
      <button onClick={onClose} className="px-4 py-2 text-sm text-slate-400 hover:text-white transition-colors">Cancel</button>
      <button onClick={handleSave} className="bg-white text-black hover:bg-slate-200 px-6 py-2 rounded-lg font-bold text-sm shadow-lg transition-all">
        Save & Restart
      </button>
    </div>
  </div>
</div>


);
};

// --- HISTORY MODAL COMPONENT ---
interface HistoryModalProps {
onClose: () => void;
onLoad: (project: SavedProject) => void;
}

const HistoryModal: React.FC<HistoryModalProps> = ({ onClose, onLoad }) => {
const [projects, setProjects] = useState<SavedProject[]>([]);

useEffect(() => {
try {
const stored = localStorage.getItem('project_history');
if (stored) {
setProjects(JSON.parse(stored));
}
} catch (e) {
console.error("Failed to load history", e);
}
}, []);

const formatDate = (ts: number) => {
return new Date(ts).toLocaleString('vi-VN', {
month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
});
};

const getStepLabel = (step: WorkflowStep) => {
switch (step) {
case WorkflowStep.INPUT: return 'Brief Input';
case WorkflowStep.ANALYSIS: return 'Strategy';
case WorkflowStep.IDEATION: return 'Concept';
case WorkflowStep.VISUALIZATION: return 'Visualizing';
case WorkflowStep.OUTPUT: return 'Completed';
default: return 'Draft';
}
};

return ( <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in"> <div className="glass-panel w-full max-w-4xl h-[600px] rounded-2xl p-8 shadow-2xl animate-scale-in relative flex flex-col"> <button onClick={onClose} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors">×</button>

    <h3 className="text-2xl font-display font-bold text-white mb-2 flex items-center gap-3">
      <svg className="w-6 h-6 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
      Recent Projects
    </h3>
    <p className="text-slate-400 text-sm mb-6">Continue where you left off. (Last 4 projects)</p>

    <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
       {projects.length === 0 ? (
         <div className="h-full flex flex-col items-center justify-center text-slate-500 border-2 border-dashed border-white/5 rounded-xl">
           <p>No recent projects found.</p>
         </div>
       ) : (
         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
           {projects.map((proj) => (
             <div
              key={proj.id}
              onClick={() => onLoad(proj)}
              className="bg-white/5 hover:bg-white/10 border border-white/10 hover:border-indigo-500/50 rounded-xl p-4 cursor-pointer transition-all group flex gap-4 h-32 overflow-hidden"
             >
               <div className="w-24 h-full flex-shrink-0 bg-black/40 rounded-lg overflow-hidden border border-white/5">
                  {proj.images && proj.images.length > 0 ? (
                    <img src={proj.images[0]} alt="Thumbnail" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-600">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    </div>
                  )}
               </div>

               <div className="flex-1 flex flex-col justify-between py-1">
                  <div>
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="text-white font-bold font-display truncate max-w-[200px]" title={proj.brief.mainTitle}>{proj.brief.mainTitle || "Untitled Project"}</h4>
                      <span className="text-[10px] text-slate-500 font-mono bg-black/30 px-2 py-0.5 rounded">{formatDate(proj.timestamp)}</span>
                    </div>
                    <p className="text-xs text-slate-400 truncate">{proj.brief.brandName} • {proj.brief.industry}</p>
                  </div>

                  <div className="flex justify-between items-center mt-2">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md
                      ${proj.step === WorkflowStep.OUTPUT ? 'bg-emerald-500/20 text-emerald-400' : 'bg-indigo-500/20 text-indigo-400'}
                    `}>
                      {getStepLabel(proj.step)}
                    </span>
                    <span className="text-xs text-slate-500 group-hover:text-white transition-colors">Open &rarr;</span>
                  </div>
               </div>
             </div>
           ))}
         </div>
       )}
    </div>
  </div>
</div>

);
};

// --- MAIN APP COMPONENT ---
const App: React.FC = () => {
const [isAuthenticated, setIsAuthenticated] = useState(false);
const [isAuthChecking, setIsAuthChecking] = useState(true);
const [manualKey, setManualKey] = useState('');

// Project ID to track current session
const [projectId, setProjectId] = useState<string>(() => Date.now().toString());

// Settings & History UI State
const [showSettings, setShowSettings] = useState(false);
const [showHistory, setShowHistory] = useState(false);

const [currentStep, setCurrentStep] = useState<WorkflowStep>(WorkflowStep.INPUT);
const [isLoading, setIsLoading] = useState(false);
const [loadingMsg, setLoadingMsg] = useState('');

// Prompt states (persisted to localStorage)
const [positivePrompt, setPositivePrompt] = useState<string>(() => localStorage.getItem('positive_prompt') || '');
const [negativePrompt, setNegativePrompt] = useState<string>(() => localStorage.getItem('negative_prompt') || '');

// Data State
const [briefData, setBriefData] = useState<DesignBrief | null>(null);
const [analysisResult, setAnalysisResult] = useState<string>('');
const [designIdeas, setDesignIdeas] = useState<DesignIdea[]>([]);
const [selectedIdea, setSelectedIdea] = useState<DesignIdea | null>(null);

// Visual Generation State
const [generatedImages, setGeneratedImages] = useState<string[]>([]);
const [imageCount, setImageCount] = useState(1);
const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');

// Lightbox State
const [lightboxImage, setLightboxImage] = useState<string | null>(null);

useEffect(() => {
checkAuth();
}, []);

const checkAuth = async () => {
setIsAuthChecking(true);
const hasKey = await checkApiKey();
setIsAuthenticated(hasKey);
setIsAuthChecking(false);
};

const handleManualLogin = () => {
if (manualKey.trim().length > 10) {
localStorage.setItem('gemini_api_key', manualKey.trim());
setIsAuthenticated(true);
} else {
alert("API Key không hợp lệ.");
}
};

// --- SAVE HISTORY LOGIC ---
const saveProjectToHistory = useCallback(() => {
if (!briefData) return;

try {
  // use any to allow prompt fields that SavedProject type may not declare
  const currentProject: any = {
    id: projectId,
    name: briefData.mainTitle,
    timestamp: Date.now(),
    step: currentStep,
    brief: briefData,
    analysis: analysisResult,
    ideas: designIdeas,
    selectedIdea: selectedIdea,
    images: generatedImages,
    // extra fields
    positivePrompt,
    negativePrompt
  };

  const stored = localStorage.getItem('project_history');
  let history: any[] = stored ? JSON.parse(stored) : [];

  // Remove current project if exists (to update it)
  history = history.filter(p => p.id !== projectId);

  // Add to top
  history.unshift(currentProject);

  // Keep only last 4
  if (history.length > 4) history = history.slice(0, 4);

  localStorage.setItem('project_history', JSON.stringify(history));
} catch (e) {
  console.warn("Could not save project history (likely quota exceeded)", e);
}

}, [projectId, currentStep, briefData, analysisResult, designIdeas, selectedIdea, generatedImages, positivePrompt, negativePrompt]);

// Load a project from history
const loadProject = (project: SavedProject | any) => {
setProjectId(project.id);
setBriefData(project.brief);
setAnalysisResult(project.analysis);
setDesignIdeas(project.ideas || []);
setSelectedIdea(project.selectedIdea || null);
setGeneratedImages(project.images || []);
setCurrentStep(project.step || WorkflowStep.INPUT);

// restore prompts if present
if (project.positivePrompt) {
  setPositivePrompt(project.positivePrompt);
  localStorage.setItem('positive_prompt', project.positivePrompt);
}
if (project.negativePrompt) {
  setNegativePrompt(project.negativePrompt);
  localStorage.setItem('negative_prompt', project.negativePrompt);
}

setShowHistory(false);

};

// Auto-save when state changes significantly
useEffect(() => {
if (briefData && currentStep > WorkflowStep.INPUT) {
saveProjectToHistory();
}
}, [currentStep, briefData, analysisResult, designIdeas, generatedImages, saveProjectToHistory]);

// --- HANDLERS ---
const handleAnalyzeBrief = async (data: DesignBrief) => {
setIsLoading(true);
setLoadingMsg("Hệ thống đang phân tích dữ liệu...");
try {
const result = await analyzeBriefWithAI(data);
setAnalysisResult(result);
setCurrentStep(WorkflowStep.ANALYSIS);
} catch (error: any) {
console.error(error);
const errMsg = error.message || '';

  if (errMsg.includes("API key expired") || errMsg.includes("API_KEY_INVALID")) {
    alert("API Key hiện tại đã hết hạn. Vui lòng nhập Key mới trong cửa sổ Cài đặt.");
    setShowSettings(true);
  } else {
    alert(`Lỗi phân tích: ${errMsg || "Vui lòng kiểm tra kết nối mạng."}`);
    setCurrentStep(WorkflowStep.ANALYSIS);
  }
} finally {
  setIsLoading(false);
}

};

const handleBriefSubmit = (data: DesignBrief) => {
setBriefData(data);
handleAnalyzeBrief(data);
};

const handleProceedToStrategy = async () => {
if (!briefData || !analysisResult) return;
setIsLoading(true);
setLoadingMsg("Đang triển khai concept...");
try {
const ideas = await generateDesignIdeas(briefData, analysisResult);
setDesignIdeas(ideas);
setCurrentStep(WorkflowStep.IDEATION);
} catch (error: any) {
console.error(error);
const errMsg = error.message || '';
if (errMsg.includes("API key expired") || errMsg.includes("API_KEY_INVALID")) {
alert("API Key hiện tại đã hết hạn. Vui lòng nhập Key mới trong cửa sổ Cài đặt.");
setShowSettings(true);
} else {
alert(`Lỗi tạo ý tưởng: ${errMsg || "Vui lòng thử lại."}`);
}
} finally {
setIsLoading(false);
}
};

const handleRegenerateConcepts = () => {
handleProceedToStrategy();
};

const handleVisualize = async () => {
if (!selectedIdea || !briefData) return;
setIsLoading(true);
setLoadingMsg(`Rendering ${imageCount} Phương án - tỉ lệ (${aspectRatio})...`);

// Build final prompt (merge positive + negative + context)
const finalPrompt = [
  positivePrompt ? `POSITIVE PROMPT:\n${positivePrompt}\n` : '',
  negativePrompt ? `NEGATIVE PROMPT:\n${negativePrompt}\n` : '',
  `STRATEGY CONTEXT:\n${analysisResult || selectedIdea?.concept || ''}\n`,
  `SELECTED IDEA:\n${selectedIdea?.title}\n${selectedIdea?.concept || ''}\n`,
  `BRAND:\n${briefData?.brandName || ''} • ${briefData?.industry || ''}\n`,
  `REQUIREMENTS:\n- Aspect Ratio: ${aspectRatio}\n- Render Count: ${imageCount}\n- High fidelity, no watermark\n`
].join('\n');

try {
  // Cast to any to allow an extra argument (finalPrompt) without changing service signature.
  // If you prefer, update ./services/geminiService.ts to accept finalPrompt as explicit parameter.
  const images = await (generateVisualConcepts as any)(
    selectedIdea,
    briefData,
    imageCount,
    aspectRatio,
    finalPrompt // passed as last arg to the service (service can ignore or use it)
  );

  // Expect images array
  setGeneratedImages(Array.isArray(images) ? images : []);
  setCurrentStep(WorkflowStep.OUTPUT);
} catch (error: any) {
  console.error(error);
  const errMsg = error.message || '';
  if (errMsg.includes("API key expired") || errMsg.includes("API_KEY_INVALID")) {
    alert("API Key hiện tại đã hết hạn. Vui lòng nhập Key mới trong cửa sổ Cài đặt.");
    setShowSettings(true);
  } else {
    alert("Lỗi tạo hình ảnh. Vui lòng thử lại.");
  }
} finally {
  setIsLoading(false);
}

};

const handleRegenerateVisuals = () => {
handleVisualize();
};

const handleReset = () => {
if (window.confirm("Bạn có chắc muốn tạo dự án mới? Dữ liệu hiện tại sẽ được lưu vào History.")) {
saveProjectToHistory();
window.location.reload();
}
};

// --- RENDERERS ---
if (isAuthChecking) {
return <div className="min-h-screen bg-black flex items-center justify-center text-slate-500">Initializing Core Systems...</div>;
}

if (!isAuthenticated) {
return ( <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden"> <div className="glass-panel p-10 rounded-3xl max-w-md w-full text-center relative z-10 animate-fade-up"> <div className="w-20 h-20 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-2xl mx-auto mb-6 flex items-center justify-center shadow-[0_0_30px_rgba(99,102,241,0.5)]"> <span className="text-3xl font-bold text-white">26</span> </div> <h1 className="text-3xl font-display font-bold text-white mb-2">Welcome Back</h1> <p className="text-slate-400 mb-8">Enter your Gemini API Key to access the neural design engine.</p>

```
      <div className="space-y-4">
        <input
          type="password"
          placeholder="Paste Gemini API Key here..."
          value={manualKey}
          onChange={(e) => setManualKey(e.target.value)}
          className="w-full glass-input rounded-xl px-4 py-3 text-white text-center font-mono outline-none focus:ring-2 ring-indigo-500/50"
        />
        <button
          onClick={handleManualLogin}
          className="w-full bg-white text-black font-bold py-3 rounded-xl hover:bg-indigo-50 transition-colors shadow-lg"
        >
          Connect System
        </button>
        <div className="text-xs text-slate-500 mt-4">
          <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="hover:text-indigo-400 underline decoration-indigo-500/30">Get API Key from Google AI Studio</a>
        </div>
      </div>
    </div>
  </div>
);

}

return ( <div className="min-h-screen pb-20">
{/* HEADER */} <div className="fixed top-0 left-0 w-full z-50 glass-panel border-b border-white/5 bg-black/20 backdrop-blur-xl"> <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between"> <div className="flex items-center gap-3"> <img src={icon} alt="Logo" className="w-8 h-8 rounded-lg" /> <span className="font-display font-bold text-lg tracking-wide text-white">26Creatflow</span> </div>

      <div className="flex items-center gap-4">
        <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
          <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Multi-Model Active</span>
        </div>

        <button onClick={() => setShowHistory(true)} className="flex items-center gap-2 text-slate-400 hover:text-white px-3 py-2 rounded-lg hover:bg-white/5 transition-colors text-sm font-medium">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          <span className="hidden sm:inline">History</span>
        </button>

        <button onClick={() => setShowSettings(true)} className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors" title="Settings">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
        </button>

        <button onClick={handleReset} className="bg-white/5 hover:bg-white/10 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors border border-white/10">
          NEW PROJECT
        </button>
      </div>
    </div>
  </div>

  <div className="pt-24 max-w-5xl mx-auto px-4">
    <WorkflowStepper currentStep={currentStep} />

    {/* LOADING STATE */}
    {isLoading && (
      <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-md flex flex-col items-center justify-center animate-fade-in">
        <div className="relative w-24 h-24 mb-6">
          <div className="absolute inset-0 rounded-full border-t-2 border-r-2 border-indigo-500 animate-spin"></div>
          <div className="absolute inset-2 rounded-full border-t-2 border-l-2 border-purple-500 animate-spin reverse" style={{ animationDuration: '1.5s' }}></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl">✨</span>
          </div>
        </div>
        <p className="text-white text-lg font-display font-medium tracking-wide animate-pulse">{loadingMsg}</p>
      </div>
    )}

    {/* STEP 1: INPUT */}
    {currentStep === WorkflowStep.INPUT && (
      <SmartInput onComplete={handleBriefSubmit} initialData={briefData || undefined} />
    )}

    {/* STEP 2: ANALYSIS */}
    {currentStep === WorkflowStep.ANALYSIS && (
      <div className="glass-panel rounded-2xl p-8 animate-fade-up">
        <h2 className="text-3xl font-display font-bold text-white mb-6">Strategic Visual Analysis</h2>

        {!analysisResult ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white/5 rounded-xl border border-white/10 border-dashed">
            <p className="text-slate-400 mb-4 font-medium">Analysis Data Missing or Pending...</p>
            <button
              onClick={() => briefData && handleAnalyzeBrief(briefData)}
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-lg font-bold shadow-lg"
            >
              Run AI Analysis
            </button>
          </div>
        ) : (
          <>
            <div className="bg-white/5 rounded-xl p-8 border border-white/10 shadow-inner min-h-[400px]">
              <div className="prose prose-invert max-w-none prose-headings:font-display prose-headings:text-indigo-300 prose-p:text-slate-300 prose-li:text-slate-300 prose-strong:text-white">
                <ReactMarkdown>{analysisResult}</ReactMarkdown>
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <button
                onClick={handleProceedToStrategy}
                disabled={!analysisResult}
                className={`group relative bg-white text-black font-bold py-3 px-8 rounded-xl overflow-hidden shadow-lg transition-all hover:-translate-y-1 ${!analysisResult ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-400 to-purple-400 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <span className="relative z-10 group-hover:text-white transition-colors">PROCEED TO CONCEPTS &rarr;</span>
              </button>
            </div>
          </>
        )}
      </div>
    )}

    {/* STEP 3: IDEATION */}
    {currentStep === WorkflowStep.IDEATION && (
      <div className="animate-fade-up">
        <div className="text-center mb-10">
          <h2 className="text-4xl font-display font-bold text-white mb-2">Creative Concepts</h2>
          <p className="text-slate-400 max-w-2xl mx-auto">Select a design direction to proceed with high-fidelity visualization.</p>

          <button
            onClick={handleRegenerateConcepts}
            className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-indigo-400 hover:text-white border border-indigo-500/30 hover:bg-indigo-500/20 px-4 py-2 rounded-full transition-all"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            Generate New Concepts
          </button>
        </div>

        {/* VISUAL SETTINGS TOOLBAR */}
        <div className="glass-panel p-4 rounded-xl mb-8 flex flex-wrap justify-center items-center gap-6 border border-indigo-500/30 bg-indigo-900/10">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider">Number of Images:</span>
            <div className="flex bg-black/40 rounded-lg p-1 border border-white/10">
              {[1, 2, 3, 4].map(num => (
                <button
                  key={num}
                  onClick={() => setImageCount(num)}
                  className={`w-8 h-8 rounded text-xs font-bold transition-all ${imageCount === num ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          <div className="w-px h-8 bg-white/10"></div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-pink-300 uppercase tracking-wider">Aspect Ratio:</span>
            <select
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
              className="bg-black/40 text-white text-xs font-bold px-4 py-2 rounded-lg border border-white/10 outline-none focus:border-pink-500 transition-colors"
            >
              {ASPECT_RATIOS.map(ratio => (
                <option key={ratio.value} value={ratio.value}>{ratio.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {designIdeas.map((idea, idx) => (
            <div
              key={idx}
              onClick={() => setSelectedIdea(idea)}
              className={`glass-panel p-6 rounded-2xl cursor-pointer transition-all duration-300 group hover:-translate-y-2
                ${selectedIdea === idea ? 'border-indigo-500 bg-indigo-500/10 shadow-[0_0_30px_rgba(99,102,241,0.2)]' : 'border-white/5 hover:border-white/20'}
              `}
            >
              <div className="text-6xl font-display font-bold text-white/10 mb-4 group-hover:text-indigo-500/20 transition-colors">0{idx + 1}</div>
              <h3 className="text-xl font-bold text-white mb-2 line-clamp-2 min-h-[3.5rem]">{idea.title}</h3>
              <div className="flex gap-2 mb-4">
                {idea.colorPalette.map((col, cIdx) => (
                  <div key={cIdx} className="w-6 h-6 rounded-full border border-white/20 shadow-sm" style={{ backgroundColor: col }}></div>
                ))}
              </div>
              <p className="text-sm text-slate-400 leading-relaxed mb-4 line-clamp-4">{idea.concept}</p>

              {selectedIdea === idea && (
                <div className="mt-4 pt-4 border-t border-white/10 animate-fade-in">
                  <div className="space-y-3 mb-4">
                    <div>
                      <span className="text-[10px] font-bold text-emerald-400 uppercase">Key Elements</span>
                      <ul className="text-xs text-slate-300 list-disc list-inside mt-1 space-y-1">
                        {idea.keyElements.slice(0, 3).map((el, i) => <li key={i}>{el}</li>)}
                      </ul>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-blue-400 uppercase">Layout</span>
                      <p className="text-xs text-slate-300 mt-1">{idea.layoutSuggestion}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-pink-400 uppercase">Typography</span>
                      <p className="text-xs text-slate-300 mt-1">{idea.typography}</p>
                    </div>
                  </div>
                  <button onClick={handleVisualize} className="w-full bg-white text-black font-bold py-3 rounded-xl hover:bg-slate-200 transition-colors shadow-lg flex items-center justify-center gap-2">
                    Visualize (x{imageCount}) &rarr;
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    )}

    {/* STEP 4: OUTPUT */}
    {currentStep === WorkflowStep.OUTPUT && (
      <div className="animate-fade-up pb-10">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-4xl font-display font-bold text-white mb-2">Final Visuals</h2>
            <p className="text-slate-400">High-fidelity renders based on selected concept.</p>
          </div>
          <button
            onClick={handleRegenerateVisuals}
            className="bg-white/5 hover:bg-white/10 border border-white/10 text-white px-5 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            Regenerate Visuals
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {generatedImages.map((imgUrl, idx) => (
            <div key={idx} className="group relative rounded-2xl overflow-hidden border border-white/10 bg-black/50 aspect-video md:aspect-auto">
              <img
                src={imgUrl}
                alt={`Generated ${idx}`}
                className="w-full h-full object-cover cursor-zoom-in transition-transform duration-700 group-hover:scale-105"
                onClick={() => setLightboxImage(imgUrl)}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-6 pointer-events-none">
                <div className="flex gap-3 pointer-events-auto">
                  <a href={imgUrl} download={`designflow-render-${idx}.png`} className="bg-white text-black px-4 py-2 rounded-lg text-sm font-bold hover:bg-slate-200 transition-colors shadow-lg">
                    Download HD
                  </a>
                  <button onClick={() => setLightboxImage(imgUrl)} className="bg-white/20 backdrop-blur-md text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-white/30 transition-colors">
                    Preview
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 p-8 rounded-2xl border border-dashed border-white/10 text-center">
          <h3 className="text-white font-bold mb-2">Not satisfied?</h3>
          <p className="text-sm text-slate-400 mb-4">You can refine the brief or try a different concept.</p>
          <div className="flex justify-center gap-4">
            <button onClick={() => setCurrentStep(WorkflowStep.IDEATION)} className="text-indigo-400 hover:text-white text-sm font-medium">Back to Concepts</button>
            <button onClick={() => setCurrentStep(WorkflowStep.INPUT)} className="text-slate-500 hover:text-white text-sm font-medium">Edit Brief</button>
          </div>
        </div>
      </div>
    )}
  </div>

  {/* LIGHTBOX MODAL */}
  {lightboxImage && (
    <div
      className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-in"
      onClick={() => setLightboxImage(null)}
    >
      <button className="absolute top-6 right-6 text-white/50 hover:text-white transition-colors">
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
      </button>
      <img
        src={lightboxImage}
        alt="Full Preview"
        className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      />
      <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex gap-4" onClick={(e) => e.stopPropagation()}>
        <a href={lightboxImage} download="designflow-render-full.png" className="bg-white text-black px-6 py-3 rounded-full font-bold shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:scale-105 transition-transform">
          Download Original
        </a>
      </div>
    </div>
  )}

  {/* MODALS */}
{showSettings && (
<SettingsModal
onClose={() => setShowSettings(false)}
positivePrompt={positivePrompt}
negativePrompt={negativePrompt}
setPositivePrompt={(v) => {
setPositivePrompt(v);
localStorage.setItem("positive_prompt", v);
}}
setNegativePrompt={(v) => {
setNegativePrompt(v);
localStorage.setItem("negative_prompt", v);
}}
/>
)}

  {showHistory && <HistoryModal onClose={() => setShowHistory(false)} onLoad={loadProject} />}
</div>

);
};

export default App;
