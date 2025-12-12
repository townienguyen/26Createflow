import React from "react";

interface SettingsModalProps {
  onClose: () => void;
  positivePrompt: string;
  negativePrompt: string;
  setPositivePrompt: (v: string) => void;
  setNegativePrompt: (v: string) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({
  onClose,
  positivePrompt,
  negativePrompt,
  setPositivePrompt,
  setNegativePrompt,
}) => {
  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="glass-panel w-full max-w-lg rounded-2xl p-6 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">AI Prompt Settings</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-xl"
          >
            &times;
          </button>
        </div>

        {/* POSITIVE PROMPT */}
        <div className="mb-6">
          <label className="block text-xs font-bold uppercase text-indigo-400 mb-2">
            Positive Prompt (Những gì bạn MUỐN AI tạo ra)
          </label>
          <textarea
            className="glass-input w-full rounded-xl p-3 text-white min-h-[110px] outline-none"
            placeholder="Ví dụ: High detail, cinematic lighting, ultra sharp, professional advertising photo..."
            value={positivePrompt}
            onChange={(e) => setPositivePrompt(e.target.value)}
          />
        </div>

        {/* NEGATIVE PROMPT */}
        <div className="mb-8">
          <label className="block text-xs font-bold uppercase text-pink-400 mb-2">
            Negative Prompt (Những gì bạn MUỐN AI TRÁNH)
          </label>
          <textarea
            className="glass-input w-full rounded-xl p-3 text-white min-h-[110px] outline-none"
            placeholder="Ví dụ: blurry, distorted face, poorly lit, low quality, oversaturated..."
            value={negativePrompt}
            onChange={(e) => setNegativePrompt(e.target.value)}
          />
        </div>

        {/* FOOTER */}
        <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-sm font-medium"
          >
            Close
          </button>

          <button
            onClick={onClose}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-lg font-bold text-sm shadow-lg shadow-indigo-500/30 transition-all"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
