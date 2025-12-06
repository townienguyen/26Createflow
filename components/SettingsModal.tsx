// src/components/SettingsModal.tsx

import React, { useState } from 'react';
import { Settings, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { updateAiClient } from '@/services/geminiService'; // Import hàm cập nhật

export const SettingsModal: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [apiKey, setApiKey] = useState(localStorage.getItem('user_api_key') || '');
    const [message, setMessage] = useState('');

    const handleSave = () => {
        if (!apiKey) {
            localStorage.removeItem('user_api_key');
            setMessage('Key đã bị xóa. Đang dùng Key mặc định.');
        } else {
            // Lưu key mới vào Local Storage
            localStorage.setItem('user_api_key', apiKey);
            setMessage('Key đã được lưu và cập nhật thành công!');
        }
        
        // Cập nhật client AI ngay lập tức
        updateAiClient(); 
        
        setTimeout(() => setIsOpen(false), 1500);
    };

    return (
        <>
            {/* Nút Mở Settings - Đặt ở một góc cố định (ví dụ: góc dưới trái) */}
            <button 
                className="fixed bottom-4 left-4 z-50 p-3 bg-gray-700 text-white rounded-full shadow-lg hover:bg-gray-600 transition-colors"
                onClick={() => setIsOpen(true)}
                aria-label="Open Settings"
            >
                <Settings className="w-5 h-5" />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                    >
                        <div className="bg-neutral-800 p-8 rounded-xl shadow-2xl max-w-lg w-full relative border border-white/10">
                            <h3 className="text-xl font-bold mb-4 text-white">Cấu hình API Key</h3>
                            <p className="text-sm text-white/60 mb-6">
                                Nhập khóa API Gemini của bạn để ghi đè lên khóa mặc định của hệ thống.
                            </p>

                            <input
                                type="text"
                                value={apiKey}
                                onChange={(e) => { setApiKey(e.target.value); setMessage(''); }}
                                placeholder="Nhập Gemini API Key tại đây..."
                                className="w-full p-3 bg-neutral-900 border border-white/20 rounded-lg text-white mb-4 focus:ring-brand-accent focus:border-brand-accent"
                            />

                            <div className="flex justify-end gap-3">
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="px-4 py-2 text-sm text-white/70 hover:text-white transition-colors"
                                >
                                    <X className="w-4 h-4 mr-1 inline" /> Đóng
                                </button>
                                <button
                                    onClick={handleSave}
                                    className="px-4 py-2 text-sm bg-brand-accent text-white rounded-lg hover:bg-red-600 transition-colors"
                                >
                                    Lưu Key
                                </button>
                            </div>
                            {message && (
                                <p className={`mt-4 text-center text-xs ${message.includes('xóa') ? 'text-yellow-400' : 'text-green-400'}`}>
                                    {message}
                                </p>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};