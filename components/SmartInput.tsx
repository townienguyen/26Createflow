import React, { useState, useEffect, useRef, useCallback } from 'react';
// BỎ COMMENT DÒNG DƯỚI VÀ XÓA CÁC INTERFACE CỤC BỘ
import { DesignBrief, SheetTask } from '../types'; 

// --- COLOR UTILITIES ---
const hsvToRgb = (h: number, s: number, v: number) => {
  let r = 0, g = 0, b = 0;
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  switch (i % 6) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    case 5: r = v; g = p; b = q; break;
  }
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255)
  };
};

const rgbToHex = (r: number, g: number, b: number) => {
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
};

const hexToRgb = (hex: string) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
};

const rgbToHsv = (r: number, g: number, b: number) => {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s, v = max;
    const d = max - min;
    s = max === 0 ? 0 : d / max;
    if (max === min) h = 0;
    else {
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }
    return { h, s, v };
};

// --- ADVANCED COLOR PICKER COMPONENT ---
interface ColorPickerProps {
    onSelect: (hex: string) => void;
    onClose: () => void;
}

const AdvancedColorPicker: React.FC<ColorPickerProps> = ({ onSelect, onClose }) => {
    const [hue, setHue] = useState(0); 
    const [sat, setSat] = useState(1); 
    const [val, setVal] = useState(1); 
    const [rgb, setRgb] = useState({ r: 255, g: 0, b: 0 });
    const [hex, setHex] = useState("#FF0000");
    const areaRef = useRef<HTMLDivElement>(null);
    const sliderRef = useRef<HTMLDivElement>(null);
    const isDraggingArea = useRef(false);
    const isDraggingSlider = useRef(false);

    useEffect(() => {
        const newRgb = hsvToRgb(hue, sat, val);
        setRgb(newRgb);
        setHex(rgbToHex(newRgb.r, newRgb.g, newRgb.b));
    }, [hue, sat, val]);

    const handleRgbChange = (key: 'r' | 'g' | 'b', value: string) => {
        let num = parseInt(value);
        if (isNaN(num)) num = 0;
        if (num > 255) num = 255;
        if (num < 0) num = 0;
        const newRgb = { ...rgb, [key]: num };
        setRgb(newRgb);
        setHex(rgbToHex(newRgb.r, newRgb.g, newRgb.b));
        const hsv = rgbToHsv(newRgb.r, newRgb.g, newRgb.b);
        setHue(hsv.h);
        setSat(hsv.s);
        setVal(hsv.v);
    };

    const handleHexChange = (value: string) => {
        setHex(value);
        const newRgb = hexToRgb(value);
        if (newRgb) {
            setRgb(newRgb);
            const hsv = rgbToHsv(newRgb.r, newRgb.g, newRgb.b);
            setHue(hsv.h);
            setSat(hsv.s);
            setVal(hsv.v);
        }
    };

    const handleAreaMove = useCallback((e: MouseEvent | React.MouseEvent) => {
        if (!areaRef.current) return;
        const rect = areaRef.current.getBoundingClientRect();
        let x = e.clientX - rect.left;
        let y = e.clientY - rect.top;
        if (x < 0) x = 0; if (x > rect.width) x = rect.width;
        if (y < 0) y = 0; if (y > rect.height) y = rect.height;
        setSat(x / rect.width);
        setVal(1 - (y / rect.height));
    }, []);

    const handleAreaMouseDown = (e: React.MouseEvent) => { isDraggingArea.current = true; handleAreaMove(e); };
    const handleSliderMove = useCallback((e: MouseEvent | React.MouseEvent) => {
        if (!sliderRef.current) return;
        const rect = sliderRef.current.getBoundingClientRect();
        let y = e.clientY - rect.top;
        if (y < 0) y = 0; if (y > rect.height) y = rect.height;
        setHue(y / rect.height);
    }, []);
    const handleSliderMouseDown = (e: React.MouseEvent) => { isDraggingSlider.current = true; handleSliderMove(e); };

    useEffect(() => {
        const handleUp = () => { isDraggingArea.current = false; isDraggingSlider.current = false; };
        const handleMove = (e: MouseEvent) => {
            if (isDraggingArea.current) handleAreaMove(e);
            if (isDraggingSlider.current) handleSliderMove(e);
        };
        window.addEventListener('mouseup', handleUp);
        window.addEventListener('mousemove', handleMove);
        return () => { window.removeEventListener('mouseup', handleUp); window.removeEventListener('mousemove', handleMove); }
    }, [handleAreaMove, handleSliderMove]);

    const hueColor = `hsl(${Math.floor(hue * 360)}, 100%, 50%)`;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
            <div className="bg-[#1e293b] border border-slate-600 rounded-xl shadow-2xl p-4 w-[400px] select-none" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-white text-sm font-bold uppercase tracking-wider">Color Picker</h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-white">&times;</button>
                </div>
                <div className="flex gap-4 h-[250px]">
                    <div ref={areaRef} className="flex-1 relative cursor-crosshair rounded-md overflow-hidden border border-slate-600" style={{ backgroundColor: hueColor }} onMouseDown={handleAreaMouseDown}>
                        <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent"></div>
                        <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent"></div>
                        <div className="absolute w-4 h-4 rounded-full border-2 border-white shadow-sm -translate-x-1/2 -translate-y-1/2 pointer-events-none" style={{ left: `${sat * 100}%`, top: `${(1 - val) * 100}%` }}></div>
                    </div>
                    <div ref={sliderRef} className="w-8 relative cursor-ns-resize rounded-md border border-slate-600" style={{ background: 'linear-gradient(to bottom, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)' }} onMouseDown={handleSliderMouseDown}>
                        <div className="absolute left-0 w-full h-2 bg-white/50 border border-white -translate-y-1/2 pointer-events-none box-border" style={{ top: `${hue * 100}%` }}></div>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-4 mt-5">
                    <div className="space-y-3">
                        <div className="flex items-center gap-3">
                            <div className="text-xs text-slate-400 font-bold uppercase w-8">New</div>
                            <div className="w-16 h-8 rounded border border-slate-600" style={{ backgroundColor: hex }}></div>
                        </div>
                        <div className="flex items-center gap-2">
                             <label className="text-xs text-slate-400 font-bold w-6">#</label>
                             <input value={hex} onChange={(e) => handleHexChange(e.target.value)} className="w-full bg-black/40 border border-slate-600 rounded px-2 py-1 text-xs text-white uppercase font-mono outline-none focus:border-indigo-500"/>
                        </div>
                    </div>
                    <div className="space-y-2">
                        {['r', 'g', 'b'].map((k) => (
                            <div key={k} className="flex items-center gap-2">
                                <label className="text-xs text-slate-400 font-bold uppercase w-4">{k}</label>
                                <input type="number" value={rgb[k as keyof typeof rgb]} onChange={(e) => handleRgbChange(k as 'r'|'g'|'b', e.target.value)} className="w-full bg-black/40 border border-slate-600 rounded px-2 py-1 text-xs text-white font-mono outline-none focus:border-indigo-500"/>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-700 flex justify-end">
                    <button onClick={() => onSelect(hex)} className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-6 py-2 rounded-lg transition-colors shadow-lg">ADD COLOR</button>
                </div>
            </div>
        </div>
    );
};

// --- MAIN COMPONENT ---

interface Props {
  onComplete: (data: DesignBrief) => void;
  initialData?: DesignBrief;
}

export const SmartInput: React.FC<Props> = ({ onComplete, initialData }) => {
  const [mode, setMode] = useState<'single' | 'queue'>('single');
  const [tasks, setTasks] = useState<SheetTask[]>([]);
  
  const [formData, setFormData] = useState<DesignBrief>(() => {
    if (initialData) return initialData;
    
    const savedPositive = typeof window !== 'undefined' ? localStorage.getItem("positive_prompt") : "";
    const savedNegative = typeof window !== 'undefined' ? localStorage.getItem("negative_prompt") : "";

    return {
        mainTitle: '',
        subTitle: '',
        brandName: '',
        industry: '',
        positivePrompt: savedPositive || '', 
        negativePrompt: savedNegative || '', 
        targetAudience: '',
        colors: '',
        logoData: '',
        referenceImages: []
    };
  });

  useEffect(() => {
    if (formData.positivePrompt) localStorage.setItem("positive_prompt", formData.positivePrompt);
    if (formData.negativePrompt) localStorage.setItem("negative_prompt", formData.negativePrompt);
  }, [formData.positivePrompt, formData.negativePrompt]);

  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [pasteData, setPasteData] = useState('');
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pendingDocTask, setPendingDocTask] = useState<SheetTask | null>(null);
  const [docContentInput, setDocContentInput] = useState('');

  const logoInputRef = useRef<HTMLInputElement>(null);
  const refInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialData) {
        setFormData(initialData);
        if (initialData.colors) {
            const cols = initialData.colors.split(',').map(c => c.trim()).filter(c => c.startsWith('#'));
            if (cols.length > 0) setSelectedColors(cols);
        }
    }
  }, [initialData]);

  useEffect(() => {
    if (selectedColors.length > 0) {
        setFormData(prev => ({ ...prev, colors: selectedColors.join(', ') }));
    }
  }, [selectedColors]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const readFileAsBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const base64 = await readFileAsBase64(file);
        setFormData(prev => ({ ...prev, logoData: base64 }));
      } catch (err) { console.error("Error reading logo", err); }
    }
  };

  const handleRefUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files) as File[];
      const newImages: string[] = [];
      for (const file of files) {
        try {
          const base64 = await readFileAsBase64(file);
          newImages.push(base64);
        } catch (err) { console.error(err); }
      }
      setFormData(prev => ({
        ...prev,
        referenceImages: [...(prev.referenceImages || []), ...newImages]
      }));
    }
  };

  const removeRefImage = (index: number) => {
    setFormData(prev => ({ ...prev, referenceImages: prev.referenceImages?.filter((_, i) => i !== index) }));
  };

  const handleAddColor = (hex: string) => {
      if (!selectedColors.includes(hex)) setSelectedColors([...selectedColors, hex]);
      setShowColorPicker(false);
  };

  const removeColor = (hexToRemove: string) => {
      const newCols = selectedColors.filter(c => c !== hexToRemove);
      setSelectedColors(newCols);
      if (newCols.length === 0) setFormData(prev => ({...prev, colors: ''}));
  };

  // --- SHEET IMPORT LOGIC ---
  const parseSheetData = () => {
    if (!pasteData.trim()) return;
    const rows = pasteData.trim().split('\n');
    const newTasks: SheetTask[] = [];
    rows.forEach((row, index) => {
      const cols = row.split('\t');
      const content = cols[2]?.trim();
      const date = cols[0]?.trim();
      const id = cols[1]?.trim() || `T-${index}`;
      if (!content) return;
      const isLink = content.startsWith('http') || content.includes('docs.google.com') || content.includes('drive.google.com');
      newTasks.push({
        id: `${id}-${Date.now()}-${index}`,
        date: date || 'N/A',
        rawContent: content,
        brandHint: '', 
        status: 'Pending',
        isDocLink: isLink
      });
    });
    setTasks(newTasks);
    setMode('queue');
    setShowPasteModal(false);
    setPasteData('');
  };

  const handleProcessTask = (task: SheetTask) => {
    if (task.isDocLink) {
      setPendingDocTask(task);
      setDocContentInput('');
    } else {
      fillFormFromText(task.rawContent, task.brandHint);
    }
  };

  const handleDocContentSubmit = () => {
    if (!pendingDocTask) return;
    fillFormFromText(docContentInput, pendingDocTask.brandHint);
    setPendingDocTask(null);
  };

  const fillFormFromText = (text: string, brandHint?: string) => {
    const brandMatch = text.match(/(?:brand|thương hiệu)[:\s]+(.*?)(?:\n|$)/i);
    const titleMatch = text.match(/(?:title|tiêu đề|tên bài)[:\s]+(.*?)(?:\n|$)/i);
    setFormData(prev => ({
      ...prev,
      mainTitle: titleMatch ? titleMatch[1].trim() : (prev.mainTitle || ''),
      brandName: brandMatch ? brandMatch[1].trim() : (brandHint || prev.brandName),
      positivePrompt: text, 
      negativePrompt: prev.negativePrompt || '',
    }));
    setMode('single');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete(formData);
  };

  // --- RENDER ---
  if (mode === 'queue' && !pendingDocTask) {
    return (
      <div className="glass-panel rounded-2xl p-8 animate-fade-up">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-display font-bold text-white mb-1">Task Queue</h2>
            <p className="text-slate-400 text-sm">Quản lý và xử lý danh sách công việc từ Sheet.</p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setShowPasteModal(true)} className="flex items-center gap-2 text-sm bg-white/10 hover:bg-white/20 border border-white/10 px-4 py-2 rounded-lg text-white transition-all">Import Data</button>
            <button onClick={() => setMode('single')} className="text-sm bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-90 px-5 py-2 rounded-lg text-white font-medium shadow-lg shadow-indigo-500/20 transition-all">Nhập Thủ Công &rarr;</button>
          </div>
        </div>

        {tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 border-2 border-dashed border-white/10 rounded-xl bg-black/20">
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4"><span className="text-2xl">📊</span></div>
            <p className="text-slate-400 font-medium">Chưa có dữ liệu task.</p>
            <button onClick={() => setShowPasteModal(true)} className="mt-2 text-indigo-400 hover:text-indigo-300 text-sm font-semibold">Paste dữ liệu từ Google Sheet</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {tasks.map((task) => (
              <div key={task.id} className="group relative bg-black/40 hover:bg-white/5 border border-white/5 hover:border-indigo-500/30 rounded-xl p-5 transition-all duration-300">
                <div className="flex justify-between items-start gap-4">
                    <div className="flex gap-4">
                        <div className="flex flex-col items-center justify-center w-14 h-14 rounded-lg bg-white/5 border border-white/10 group-hover:border-indigo-500/30 transition-colors">
                            <span className="text-xs text-slate-500 font-mono">{task.date.split('/')[0]}</span>
                            <span className="text-sm font-bold text-white">Th{task.date.split('/')[1]}</span>
                        </div>
                        <div className="flex-1 min-w-0 pt-1">
                            {task.isDocLink ? <div className="text-blue-400 text-xs font-bold uppercase tracking-wider mb-1">Google Doc Link</div> : <div className="text-emerald-400 text-xs font-bold uppercase tracking-wider mb-1">Text Content</div>}
                            <div className="text-slate-300 text-sm line-clamp-1 font-medium group-hover:text-white transition-colors">{task.rawContent}</div>
                        </div>
                    </div>
                    <button onClick={() => handleProcessTask(task)} className="bg-white/5 hover:bg-indigo-600 text-slate-300 hover:text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-all border border-white/10 hover:border-indigo-500 shadow-lg">Process &rarr;</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {showPasteModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
            <div className="glass-panel w-full max-w-2xl rounded-2xl p-6 shadow-2xl relative">
              <button onClick={() => setShowPasteModal(false)} className="absolute top-4 right-4 text-slate-500 hover:text-white">&times;</button>
              <h3 className="text-xl font-bold text-white mb-2 font-display">Paste Data</h3>
              <textarea className="w-full h-48 glass-input rounded-xl p-4 text-xs font-mono text-slate-300 outline-none resize-none" placeholder="Paste content..." value={pasteData} onChange={(e) => setPasteData(e.target.value)} />
              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setShowPasteModal(false)} className="px-4 py-2 text-sm text-slate-400 hover:text-white transition-colors">Cancel</button>
                <button onClick={parseSheetData} className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-90 text-white px-6 py-2 rounded-lg font-bold text-sm shadow-lg shadow-emerald-500/20">Analyze Sheet</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (pendingDocTask) {
    return (
      <div className="glass-panel rounded-2xl p-8 animate-fade-up max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-6 text-amber-400">
           <div className="p-3 bg-amber-500/10 rounded-full"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg></div>
           <div><h2 className="text-xl font-bold font-display text-white">Private Content Detected</h2></div>
        </div>
        
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* PROMPTS DISPLAY */}
                <div>
                    <label className="block text-xs font-bold text-emerald-400 mb-2 uppercase tracking-wider">POSITIVE PROMPT</label>
                    <textarea required name="positivePrompt" value={formData.positivePrompt} onChange={handleChange} rows={4} className="glass-input w-full rounded-xl p-4 text-white placeholder-slate-600 outline-none" placeholder="Context..." />
                </div>
                <div>
                    <label className="block text-xs font-bold text-pink-400 mb-2 uppercase tracking-wider">NEGATIVE PROMPT</label>
                    <textarea name="negativePrompt" value={formData.negativePrompt} onChange={handleChange} rows={4} className="glass-input w-full rounded-xl p-4 text-white placeholder-slate-600 outline-none" placeholder="Avoid..." />
                </div>
            </div>
            
            <div>
                <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Target Audience</label>
                <input required name="targetAudience" value={formData.targetAudience} onChange={handleChange} className="glass-input w-full rounded-xl p-3 text-white placeholder-slate-600 outline-none" />
            </div>

            <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Paste Brief Content</label>
                <textarea value={docContentInput} onChange={(e) => setDocContentInput(e.target.value)} className="w-full h-64 glass-input rounded-xl p-4 text-white placeholder-slate-600 outline-none" placeholder="Paste text here..." />
            </div>

            <div className="flex justify-between pt-4 border-t border-white/10">
                <button onClick={() => setPendingDocTask(null)} className="text-slate-400 hover:text-white text-sm font-medium">Cancel</button>
                <button disabled={!docContentInput.trim()} onClick={handleDocContentSubmit} className="bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-3 rounded-xl font-bold shadow-lg transition-all">Analyze Brief &rarr;</button>
            </div>
        </div>
      </div>
    )
  }

  return (
    <div className="glass-panel rounded-2xl p-8 animate-fade-up">
      <div className="flex justify-between items-end mb-8 border-b border-white/10 pb-6">
        <div><h2 className="text-3xl font-display font-bold text-white mb-2">Design Brief</h2></div>
        <div className="flex gap-3">
             <button onClick={() => setMode('queue')} className="text-sm text-slate-400 hover:text-white px-4 py-2 rounded-lg transition-colors border border-transparent hover:border-white/10">Back to Queue</button>
             <button onClick={() => { setShowPasteModal(true); setMode('queue'); }} className="text-sm bg-white/5 hover:bg-white/10 text-emerald-400 px-5 py-2 rounded-lg transition-colors flex items-center gap-2 border border-emerald-500/20">Paste Data</button>
        </div>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="col-span-1 space-y-6">
                 <div><label className="block text-xs font-bold text-indigo-400 mb-2 uppercase tracking-wider">Campaign Title</label><input required name="mainTitle" value={formData.mainTitle} onChange={handleChange} className="glass-input w-full rounded-xl p-4 text-white text-lg font-bold placeholder-slate-600 outline-none" /></div>
                 <div><label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Sub Headline</label><input name="subTitle" value={formData.subTitle} onChange={handleChange} className="glass-input w-full rounded-xl p-3 text-white placeholder-slate-600 outline-none" /></div>
            </div>
            <div className="col-span-1 space-y-6">
                 <div className="grid grid-cols-2 gap-4">
                    <div><label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Brand Name</label><input required name="brandName" value={formData.brandName} onChange={handleChange} className="glass-input w-full rounded-xl p-3 text-white placeholder-slate-600 outline-none" /></div>
                    <div><label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Industry</label><input required name="industry" value={formData.industry} onChange={handleChange} className="glass-input w-full rounded-xl p-3 text-white placeholder-slate-600 outline-none" /></div>
                 </div>
                 <div>
                     <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Brand Colors</label>
                     <div className="glass-input w-full rounded-xl p-3 min-h-[52px] flex flex-wrap gap-2 items-center">
                        {selectedColors.map((col, idx) => (
                            <div key={idx} className="flex items-center gap-2 bg-white/10 pl-2 pr-1 py-1 rounded-md border border-white/10 group">
                                <div className="w-4 h-4 rounded-full shadow-sm" style={{ backgroundColor: col }}></div>
                                <span className="text-xs font-mono text-slate-300">{col}</span>
                                <button type="button" onClick={() => removeColor(col)} className="w-5 h-5 flex items-center justify-center text-slate-500 hover:text-white rounded-full hover:bg-white/10 transition-colors">&times;</button>
                            </div>
                        ))}
                        <button type="button" onClick={() => setShowColorPicker(true)} className="w-8 h-8 rounded-lg border border-dashed border-slate-500 flex items-center justify-center text-slate-500 hover:text-white hover:border-indigo-500 hover:bg-indigo-500/20 transition-all">+</button>
                     </div>
                 </div>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-4">
                 <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Brand Assets</label>
                 <div onClick={() => logoInputRef.current?.click()} className={`h-40 rounded-xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center gap-3 relative overflow-hidden group ${formData.logoData ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-white/10 hover:border-indigo-500/50 bg-white/5'}`}>
                    {formData.logoData ? <img src={formData.logoData} alt="Logo" className="h-20 object-contain relative z-10" /> : <span className="text-xs text-slate-400 font-medium">Upload Logo (PNG)</span>}
                    <input type="file" ref={logoInputRef} onChange={handleLogoUpload} accept="image/*" className="hidden" />
                 </div>
            </div>
            <div className="md:col-span-8">
                 <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider flex justify-between"><span>Moodboard</span><span className="text-slate-600">{formData.referenceImages?.length || 0} files</span></label>
                 <div className="h-40 glass-input rounded-xl p-3 flex gap-3 overflow-x-auto">
                    <div onClick={() => refInputRef.current?.click()} className="flex-shrink-0 w-32 h-full rounded-lg border-2 border-dashed border-white/10 hover:border-indigo-500/50 hover:bg-white/5 cursor-pointer flex flex-col items-center justify-center gap-2 transition-all">
                        <span className="text-2xl text-slate-500">+</span><input type="file" ref={refInputRef} onChange={handleRefUpload} accept="image/*" multiple className="hidden" />
                    </div>
                     {formData.referenceImages && formData.referenceImages.map((img, idx) => (
                         <div key={idx} className="relative flex-shrink-0 h-full aspect-square rounded-lg overflow-hidden group">
                             <img src={img} alt="Ref" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                             <button type="button" onClick={(e) => { e.stopPropagation(); removeRefImage(idx); }} className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-all hover:bg-red-600 shadow-lg">&times;</button>
                         </div>
                     ))}
                 </div>
            </div>
        </div>

        {/* --- SECTION 3: PROMPTS SECTION --- */}
        <div className="space-y-6 pt-4 border-t border-white/5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6"> 
                {/* 1. POSITIVE PROMPT */}
                <div className="bg-emerald-500/5 p-4 rounded-xl border border-emerald-500/10">
                    <label className="block text-xs font-bold text-emerald-400 mb-2 uppercase tracking-wider">POSITIVE PROMPT (Main Idea) 💡</label>
                    <textarea required name="positivePrompt" value={formData.positivePrompt} onChange={handleChange} rows={6} className="glass-input w-full rounded-xl p-4 text-white placeholder-slate-600 outline-none leading-relaxed bg-black/40" placeholder="Describe context, style, key elements..." />
                </div>

                {/* 2. NEGATIVE PROMPT */}
                <div className="bg-pink-500/5 p-4 rounded-xl border border-pink-500/10">
                    <label className="block text-xs font-bold text-pink-400 mb-2 uppercase tracking-wider">NEGATIVE PROMPT (To Avoid) ❌</label>
                    <textarea name="negativePrompt" value={formData.negativePrompt} onChange={handleChange} rows={6} className="glass-input w-full rounded-xl p-4 text-white placeholder-slate-600 outline-none leading-relaxed bg-black/40" placeholder="Low quality, blurry, text, logo..." />
                </div>
            </div>
            
            {/* Target Audience */}
            <div>
                <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Target Audience</label>
                <input required name="targetAudience" value={formData.targetAudience} onChange={handleChange} className="glass-input w-full rounded-xl p-3 text-white placeholder-slate-600 outline-none" />
            </div>
        </div>

        <div className="pt-6 flex justify-end">
          <button type="submit" className="group relative bg-white text-black font-bold py-4 px-12 rounded-xl overflow-hidden transition-transform transform hover:-translate-y-1 shadow-[0_0_20px_rgba(255,255,255,0.3)]">
            <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <span className="relative z-10 flex items-center gap-2 group-hover:text-white transition-colors">INITIALIZE AI ANALYSIS <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg></span>
          </button>
        </div>
      </form>

      {showColorPicker && <AdvancedColorPicker onSelect={handleAddColor} onClose={() => setShowColorPicker(false)} />}
    </div>
  );
};