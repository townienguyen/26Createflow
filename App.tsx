import React, { useState, useEffect } from 'react';
import { WorkflowStep, DesignBrief, DesignIdea, AspectRatio, ASPECT_RATIOS } from './types';
import { WorkflowStepper } from './components/WorkflowStepper';
import { SmartInput } from './components/SmartInput';
import { analyzeBriefWithAI, generateDesignIdeas, generateVisualConcepts, checkApiKey, promptApiKey } from './services/geminiService';
import ReactMarkdown from 'react-markdown';
import "./src/i18n";
import { useTranslation } from "react-i18next";

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [manualKey, setManualKey] = useState('');

  const [currentStep, setCurrentStep] = useState<WorkflowStep>(WorkflowStep.INPUT);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  
  // Data State
  const [briefData, setBriefData] = useState<DesignBrief | null>(null);
  const [analysisResult, setAnalysisResult] = useState<string>('');
  const [designIdeas, setDesignIdeas] = useState<DesignIdea[]>([]);
  const [selectedIdea, setSelectedIdea] = useState<DesignIdea | null>(null);
  
  // Visual Generation State
  const [generatedVisuals, setGeneratedVisuals] = useState<string[]>([]);
  const [imageCount, setImageCount] = useState<number>(1);
  const [selectedRatio, setSelectedRatio] = useState<AspectRatio>('1:1');
  
  // Preview State (Lightbox)
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Initial Auth Check
  useEffect(() => {
      if (window.electronAPI) {
    window.electronAPI.onUpdateAvailable(() => {
      alert("Đã có phiên bản mới. Đang tải...");
    });

    window.electronAPI.onUpdateDownloaded(() => {
      if (confirm("Tải xong rồi! Khởi động lại để cập nhật?")) {
        window.electronAPI.quitAndInstall();
      }
    });
  }
    const initAuth = async () => {
      try {
        const hasKey = await checkApiKey();
        setIsAuthenticated(hasKey);
      } catch (e) {
        console.warn("Auth check failed", e);
      } finally {
        setIsAuthChecking(false);
      }
    };
    initAuth();
  }, []);

  const handleLogin = async () => {
    try {
      const success = await promptApiKey();
      if (success) {
        setIsAuthenticated(true);
      }
    } catch (e) {
      console.error("Login failed", e);
      // Fallback for demo/dev env if promptApiKey isn't available
      if (process.env.API_KEY) setIsAuthenticated(true);
    }
  };

  const handleManualLogin = () => {
    if (manualKey.trim().length > 10) {
      localStorage.setItem('gemini_api_key', manualKey.trim());
      setIsAuthenticated(true);
    } else {
      alert("Invalid API Key");
    }
  };
function App() {
  const { t, i18n } = useTranslation();

  return (
    <div style={{ padding: 20 }}>
      <h1>{t("app_title")}</h1>
      <p>{t("welcome")}</p>

      <button>{t("generate")}</button>
      <button>{t("copy")}</button>

      <div style={{ marginTop: 20 }}>
        <h3>{t("select_language")}:</h3>
        <button onClick={() => i18n.changeLanguage("vi")}>🇻🇳 {t("vietnamese")}</button>
        <button onClick={() => i18n.changeLanguage("en")}>🇺🇸 {t("english")}</button>
      </div>
    </div>
  );
}
  // Step 1: Input Complete -> Start Analysis
  const handleInputComplete = async (data: DesignBrief) => {
    setBriefData(data);
    setCurrentStep(WorkflowStep.ANALYSIS);
    setIsLoading(true);
    setLoadingMsg('Analyzing Brief Context & Visual Assets...');

    try {
      // Re-verify auth before call
      if (!isAuthenticated) await handleLogin();
      
      const result = await analyzeBriefWithAI(data);
      setAnalysisResult(result);
      setIsLoading(false);
    } catch (error) {
      console.error(error);
      setIsLoading(false);
      alert('Lỗi phân tích: Vui lòng kiểm tra kết nối mạng hoặc API Key.');
    }
  };

  // Step 2: Analysis Reviewed -> Generate Ideas
  const handleProceedToIdeas = async () => {
    if (!briefData) return;
    setCurrentStep(WorkflowStep.IDEATION);
    setIsLoading(true);
    setLoadingMsg('Architecting Creative Concepts with Gemini 3 Pro...');

    try {
      const ideas = await generateDesignIdeas(briefData, analysisResult);
      setDesignIdeas(ideas);
      setIsLoading(false);
    } catch (error) {
      console.error(error);
      setIsLoading(false);
      alert('Lỗi tạo ý tưởng.');
    }
  };

  // Step 3: Regenerate Ideas
  const handleRegenerateConcepts = async () => {
    if (!briefData) return;
    setIsLoading(true);
    setLoadingMsg('Brainstorming fresh creative concepts...');

    try {
      const ideas = await generateDesignIdeas(briefData, analysisResult);
      setDesignIdeas(ideas);
      setIsLoading(false);
    } catch (error) {
      console.error(error);
      setIsLoading(false);
      alert('Lỗi tạo ý tưởng mới.');
    }
  };

  // Step 3: Select Idea -> Generate Visuals
  const handleSelectIdea = async (idea: DesignIdea) => {
    setSelectedIdea(idea);
    setCurrentStep(WorkflowStep.VISUALIZATION);
    setIsLoading(true);
    setLoadingMsg(`Rendering ${imageCount} High-Fidelity Visuals (${selectedRatio})...`);

    try {
      if (!briefData) throw new Error("Missing brief data");
      const images = await generateVisualConcepts(idea, briefData, imageCount, selectedRatio);
      
      if (images.length === 0) {
        throw new Error("No images generated");
      }

      setGeneratedVisuals(images);
      setIsLoading(false);
      setCurrentStep(WorkflowStep.OUTPUT);
    } catch (error) {
      console.error(error);
      setIsLoading(false);
      alert('Không thể tạo hình ảnh lúc này.');
      setCurrentStep(WorkflowStep.IDEATION); // Go back
    }
  };

  const handleReset = () => {
    if(window.confirm('Restart workflow? Current progress will be lost.')) {
        setCurrentStep(WorkflowStep.INPUT);
        setBriefData(null);
        setAnalysisResult('');
        setDesignIdeas([]);
        setGeneratedVisuals([]);
        setSelectedIdea(null);
        setPreviewImage(null);
    }
  };

  // --- RENDER: LOGIN SCREEN ---
  if (!isAuthenticated && !isAuthChecking) {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
             {/* Note: Background is handled in index.html now */}
            
            <div className="glass-panel p-12 rounded-3xl max-w-md w-full text-center relative z-10 animate-fade-up border border-white/10 shadow-2xl">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-indigo-500 to-pink-500 mx-auto flex items-center justify-center mb-8 shadow-[0_0_30px_rgba(99,102,241,0.4)] transform hover:scale-105 transition-transform duration-500">
                    <span className="text-3xl font-display font-bold text-white">26</span>
                </div>
                <h1 className="text-4xl font-display font-bold text-white mb-2 tracking-tight">26Creatflow</h1>
                <p className="text-slate-400 mb-8 text-xs font-bold uppercase tracking-[0.2em]">Intelligent Design System</p>
                
                <div className="space-y-4">
                    <p className="text-slate-300 text-sm leading-relaxed mb-6">
                        Unlock professional design automation. Authenticate to access <strong>Gemini 3 Pro</strong> engine.
                    </p>
                    
                    {/* Manual Key Input for Desktop Users */}
                    <div className="mb-4">
                       <input 
                         type="password"
                         value={manualKey}
                         onChange={(e) => setManualKey(e.target.value)}
                         placeholder="Paste your Gemini API Key here"
                         className="w-full bg-black/50 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-slate-600 outline-none focus:border-indigo-500 transition-all text-center text-sm"
                       />
                       {manualKey && (
                          <button onClick={handleManualLogin} className="w-full mt-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 rounded-lg text-sm transition-colors shadow-lg">
                             Connect Engine
                          </button>
                       )}
                    </div>
                    
                    <div className="flex items-center gap-2 justify-center text-xs text-slate-500 my-2">
                       <span className="h-px w-10 bg-white/10"></span>
                       <span>OR</span>
                       <span className="h-px w-10 bg-white/10"></span>
                    </div>

                    <button 
                        onClick={handleLogin}
                        className="w-full bg-white text-black font-bold py-4 rounded-xl hover:scale-[1.02] transition-transform shadow-[0_0_20px_rgba(255,255,255,0.2)] flex items-center justify-center gap-3"
                    >
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                        Sign in with Google
                    </button>
                    
                    <p className="text-xs text-slate-500 mt-4">
                        <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="hover:text-indigo-400 transition-colors">Billing Information</a>
                    </p>
                </div>
            </div>
        </div>
    )
  }

  return (
    <div className="min-h-screen text-slate-200 pb-20 font-sans selection:bg-indigo-500 selection:text-white">
      {/* Floating Glass Header */}
      <header className="fixed top-0 left-0 right-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto">
            <div className="glass-panel rounded-full px-6 py-3 flex justify-between items-center shadow-2xl backdrop-blur-xl">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white font-bold text-xs shadow-[0_0_15px_rgba(99,102,241,0.5)]">
                        26
                    </div>
                    <div>
                        <span className="font-display font-bold text-white text-lg tracking-tight">26Creatflow</span>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <span className="hidden md:inline-flex text-[10px] text-emerald-400 font-bold bg-emerald-500/5 px-3 py-1 rounded-full border border-emerald-500/20 uppercase tracking-widest">
                        ● System Ready
                    </span>
                    {currentStep > WorkflowStep.INPUT && (
                        <button onClick={handleReset} className="text-xs font-bold text-slate-400 hover:text-white transition-colors uppercase tracking-wider">
                            New Project
                        </button>
                    )}
                </div>
            </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 mt-28">
        <WorkflowStepper currentStep={currentStep} />

        {/* Loading Overlay */}
        {isLoading && (
          <div className="fixed inset-0 bg-[#020617]/95 backdrop-blur-md z-[100] flex flex-col items-center justify-center transition-all">
             <div className="relative mb-8">
                 <div className="absolute inset-0 bg-indigo-500 blur-2xl opacity-20 animate-pulse rounded-full"></div>
                 <div className="w-20 h-20 border-t-2 border-r-2 border-indigo-500 rounded-full animate-spin"></div>
                 <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xs font-bold text-indigo-500">AI</span>
                 </div>
             </div>
             <p className="text-white text-xl font-display font-light tracking-wide animate-pulse">{loadingMsg}</p>
          </div>
        )}

        {/* Step 1: Input */}
        {currentStep === WorkflowStep.INPUT && (
          <div className="max-w-5xl mx-auto">
             <SmartInput onComplete={handleInputComplete} initialData={briefData || undefined} />
          </div>
        )}

        {/* Step 2: Analysis Dashboard (Bento Grid) */}
        {currentStep === WorkflowStep.ANALYSIS && !isLoading && (
          <div className="animate-fade-up">
             <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
                 <div>
                    <h2 className="text-4xl font-display font-bold text-white mb-2">Strategic Analysis</h2>
                    <p className="text-slate-400">AI-driven insights based on brief and assets.</p>
                 </div>
                 <button onClick={handleProceedToIdeas} className="bg-white text-black hover:bg-indigo-50 px-8 py-3 rounded-xl font-bold shadow-[0_0_20px_rgba(255,255,255,0.2)] transition-all hover:scale-105 flex items-center gap-2">
                    Generate Concepts &rarr;
                 </button>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                {/* Column 1: Asset Overview */}
                <div className="md:col-span-3 space-y-6">
                    <div className="glass-panel rounded-2xl p-6 h-full flex flex-col transition-transform hover:scale-[1.01] duration-500">
                         <div className="mb-6">
                            <label className="text-xs text-indigo-400 font-bold uppercase tracking-wider mb-2 block">Brand Identity</label>
                            <h3 className="text-2xl font-bold text-white">{briefData?.brandName}</h3>
                            <p className="text-slate-500 text-sm mt-1">{briefData?.industry}</p>
                         </div>
                         
                         {briefData?.logoData && (
                            <div className="mt-auto p-4 bg-white/5 rounded-xl border border-white/5 flex items-center justify-center">
                                <img src={briefData.logoData} className="max-h-16 object-contain" alt="logo" />
                            </div>
                         )}
                    </div>
                </div>

                {/* Column 2: Main Analysis Content */}
                <div className="md:col-span-6">
                     <div className="glass-panel rounded-2xl p-8 h-full transition-transform hover:scale-[1.01] duration-500">
                        <div className="prose prose-invert prose-sm max-w-none 
                            prose-headings:font-display prose-headings:font-bold prose-headings:text-indigo-200 
                            prose-p:text-slate-300 prose-p:leading-relaxed
                            prose-li:text-slate-300 prose-strong:text-white prose-strong:font-bold
                            prose-a:text-indigo-400">
                            <ReactMarkdown>{analysisResult}</ReactMarkdown>
                        </div>
                     </div>
                </div>

                {/* Column 3: Mood & Stats */}
                <div className="md:col-span-3 space-y-6">
                     {/* Moodboard Preview */}
                     <div className="glass-panel rounded-2xl p-6 transition-transform hover:scale-[1.01] duration-500">
                        <label className="text-xs text-pink-400 font-bold uppercase tracking-wider mb-4 block">Moodboard</label>
                        <div className="grid grid-cols-2 gap-2">
                            {briefData?.referenceImages && briefData.referenceImages.length > 0 ? (
                                briefData.referenceImages.slice(0, 4).map((img, i) => (
                                    <div key={i} className="aspect-square rounded-lg overflow-hidden border border-white/10">
                                        <img src={img} className="w-full h-full object-cover" alt="ref" />
                                    </div>
                                ))
                            ) : (
                                <div className="col-span-2 py-4 text-center text-xs text-slate-600">No references</div>
                            )}
                        </div>
                     </div>

                     {/* Key Info Cards */}
                     <div className="glass-panel rounded-2xl p-6 bg-gradient-to-br from-indigo-900/20 to-purple-900/20 border-indigo-500/20">
                        <label className="text-xs text-indigo-400 font-bold uppercase tracking-wider mb-2 block">Key Objective</label>
                        <p className="text-sm text-white font-medium italic">"{briefData?.mainTitle}"</p>
                     </div>
                </div>
             </div>
          </div>
        )}

        {/* Step 3: Ideation (Spec Sheets) */}
        {currentStep === WorkflowStep.IDEATION && !isLoading && (
             <div className="animate-fade-up pb-20">
                <div className="text-center mb-10">
                    <h2 className="text-5xl font-display font-bold text-white mb-4 bg-clip-text text-transparent bg-gradient-to-r from-white via-indigo-200 to-slate-400">Creative Concepts</h2>
                    <p className="text-slate-400 max-w-2xl mx-auto mb-6">Select a design direction to proceed with high-fidelity visualization.</p>
                    
                    {/* NEW GENERATE BUTTON */}
                    <button 
                        onClick={handleRegenerateConcepts}
                        className="bg-white/5 hover:bg-white/10 border border-white/10 text-white px-6 py-2.5 rounded-full text-sm font-bold transition-all hover:scale-105 flex items-center gap-2 mx-auto shadow-[0_0_15px_rgba(255,255,255,0.05)] hover:shadow-indigo-500/20"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                        Generate New Concepts
                    </button>
                </div>

                {/* Visual Settings Toolbar */}
                <div className="max-w-5xl mx-auto mb-10 p-4 glass-panel rounded-xl flex flex-wrap items-center justify-center gap-6 border border-indigo-500/20 shadow-lg">
                    <div className="flex items-center gap-3">
                        <label className="text-xs font-bold text-indigo-400 uppercase tracking-wider">Number of Images:</label>
                        <div className="flex gap-1">
                            {[1, 2, 3, 4].map(num => (
                                <button
                                    key={num}
                                    onClick={() => setImageCount(num)}
                                    className={`w-8 h-8 rounded-lg text-sm font-bold transition-all ${imageCount === num ? 'bg-indigo-600 text-white shadow-lg scale-110' : 'bg-white/5 text-slate-500 hover:bg-white/10 hover:text-white'}`}
                                >
                                    {num}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="w-px h-8 bg-white/10"></div>

                    <div className="flex items-center gap-3">
                        <label className="text-xs font-bold text-pink-400 uppercase tracking-wider">Aspect Ratio:</label>
                        <select 
                            value={selectedRatio}
                            onChange={(e) => setSelectedRatio(e.target.value as AspectRatio)}
                            className="bg-black/40 text-white text-sm rounded-lg px-4 py-2 border border-white/10 outline-none focus:border-pink-500 transition-colors cursor-pointer hover:bg-black/60"
                        >
                            {ASPECT_RATIOS.map(ratio => (
                                <option key={ratio.value} value={ratio.value}>{ratio.label}</option>
                            ))}
                        </select>
                    </div>
                </div>
                
                <div className="grid grid-cols-1 gap-8 max-w-5xl mx-auto">
                    {designIdeas.map((idea, idx) => (
                        <div key={idx} className="group relative glass-panel rounded-3xl overflow-hidden transition-all duration-500 hover:border-indigo-500/50 hover:shadow-[0_0_40px_rgba(99,102,241,0.15)]">
                            <div className="grid grid-cols-1 md:grid-cols-3">
                                {/* Visual Concept Column */}
                                <div className="p-8 md:border-r border-white/10 relative overflow-hidden bg-gradient-to-br from-white/5 to-transparent">
                                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-pink-500"></div>
                                    <h3 className="text-5xl font-display font-bold text-white mb-2 opacity-10 group-hover:opacity-100 transition-opacity duration-500">0{idx + 1}</h3>
                                    <h4 className="text-xl font-bold text-indigo-300 mb-6 group-hover:text-white transition-colors">{idea.title}</h4>
                                    
                                    <p className="text-sm text-slate-300 leading-relaxed mb-6">{idea.concept}</p>
                                    
                                    <div className="flex gap-2 mt-auto pt-6 border-t border-white/10">
                                        {idea.colorPalette.map((color, i) => (
                                            <div key={i} className="w-8 h-8 rounded-full border border-white/20 shadow-sm" style={{ backgroundColor: color }} title={color}></div>
                                        ))}
                                    </div>
                                </div>

                                {/* Execution Details Column */}
                                <div className="col-span-2 p-8 bg-black/20 flex flex-col justify-between">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-8">
                                        <div>
                                            <h5 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"></span> Key Elements
                                            </h5>
                                            <ul className="space-y-2">
                                                {idea.keyElements.map((el, i) => (
                                                    <li key={i} className="text-sm text-slate-300 flex items-start gap-2">
                                                        <span className="text-white/20">•</span> {el}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                        <div className="space-y-6">
                                            <div>
                                                <h5 className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.8)]"></span> Layout
                                                </h5>
                                                <p className="text-sm text-slate-400">{idea.layoutSuggestion}</p>
                                            </div>
                                            <div>
                                                <h5 className="text-xs font-bold text-pink-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-pink-400 shadow-[0_0_8px_rgba(244,114,182,0.8)]"></span> Typography
                                                </h5>
                                                <p className="text-sm text-slate-400">{idea.typography}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex justify-end">
                                        <button 
                                            onClick={() => handleSelectIdea(idea)}
                                            className="bg-white text-black px-8 py-3 rounded-xl font-bold hover:bg-indigo-50 transition-all flex items-center gap-2 shadow-[0_0_15px_rgba(255,255,255,0.3)] transform group-hover:translate-x-1"
                                        >
                                            Visualize (x{imageCount}) &rarr;
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
             </div>
        )}

        {/* Step 4: Output / Visualization - Grid Gallery */}
        {currentStep === WorkflowStep.OUTPUT && !isLoading && (
            <div className="animate-fade-up min-h-[80vh] flex flex-col pb-10">
                 <div className="flex-1 glass-panel rounded-3xl overflow-hidden border border-white/10 shadow-2xl relative flex flex-col">
                     <div className="p-8 border-b border-white/10 flex justify-between items-start bg-black/40">
                         <div>
                            <button onClick={() => setCurrentStep(WorkflowStep.IDEATION)} className="text-slate-400 hover:text-white text-sm mb-4 flex items-center gap-2 transition-colors">
                                &larr; Back to Concepts
                            </button>
                            <h1 className="text-3xl font-display font-bold text-white mb-1 leading-tight">{selectedIdea?.title}</h1>
                            <p className="text-sm text-slate-300">{selectedIdea?.concept}</p>
                         </div>
                         <div className="text-right flex flex-col items-end gap-3">
                             {/* REGENERATE BUTTON */}
                             <button 
                                onClick={() => selectedIdea && handleSelectIdea(selectedIdea)} 
                                className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white px-5 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-lg transition-all hover:scale-105"
                             >
                                <svg className="w-4 h-4 animate-spin-slow" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                                Regenerate Visuals
                             </button>
                             <div>
                                <div className="text-xs font-bold text-indigo-400 uppercase tracking-wider">Results</div>
                                <div className="text-2xl font-bold text-white">{generatedVisuals.length} Generated</div>
                             </div>
                         </div>
                     </div>
                     
                     <div className="flex-1 p-8 overflow-y-auto custom-scrollbar bg-black/80">
                         {generatedVisuals.length > 0 ? (
                             <div className={`grid gap-6 ${generatedVisuals.length === 1 ? 'grid-cols-1' : generatedVisuals.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
                                {generatedVisuals.map((imgUrl, idx) => (
                                    <div 
                                        key={idx} 
                                        onClick={() => setPreviewImage(imgUrl)}
                                        className="group relative rounded-xl overflow-hidden border border-white/10 bg-white/5 transition-all duration-500 hover:scale-[1.02] hover:border-indigo-500/50 shadow-lg cursor-zoom-in"
                                    >
                                        <div className={`w-full ${selectedRatio === '16:9' ? 'aspect-video' : selectedRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-square'} relative`}>
                                            <img src={imgUrl} alt={`Generated ${idx}`} className="w-full h-full object-cover" />
                                            {/* Hover Overlay */}
                                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                <div className="bg-white/10 backdrop-blur-md p-3 rounded-full border border-white/20">
                                                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="p-3 bg-black/60 flex justify-between items-center">
                                            <span className="text-xs font-mono text-slate-500">IMG_0{idx+1}</span>
                                            <span className="text-xs text-indigo-400 font-bold">{selectedRatio}</span>
                                        </div>
                                    </div>
                                ))}
                             </div>
                         ) : (
                             <div className="h-full flex flex-col items-center justify-center text-slate-500">
                                 <p>Generation Failed. Please try again.</p>
                             </div>
                         )}
                     </div>
                 </div>
            </div>
        )}

        {/* IMAGE PREVIEW LIGHTBOX */}
        {previewImage && (
            <div className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center animate-fade-in p-8" onClick={() => setPreviewImage(null)}>
                <button onClick={() => setPreviewImage(null)} className="absolute top-6 right-6 text-slate-400 hover:text-white transition-colors">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
                
                <div className="relative max-w-5xl max-h-[85vh] w-full h-full flex items-center justify-center animate-scale-in" onClick={(e) => e.stopPropagation()}>
                    <img src={previewImage} className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" alt="Preview" />
                </div>
                
                <div className="mt-6 flex gap-4" onClick={(e) => e.stopPropagation()}>
                    <a 
                        href={previewImage} 
                        download={`26Creatflow-Design-${Date.now()}.png`}
                        className="bg-white text-black px-8 py-3 rounded-full font-bold hover:scale-105 transition-transform shadow-[0_0_20px_rgba(255,255,255,0.3)] flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                        Download Image
                    </a>
                </div>
            </div>
        )}

      </main>
    </div>
  );
};

export default App;