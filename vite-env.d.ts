// src/vite-env.d.ts

/// <reference types="vite/client" />

interface ImportMetaEnv {
  // Bắt buộc: Khai báo biến API Key mà ứng dụng cần
  readonly VITE_API_KEY: string;
  // Khai báo các biến môi trường khác nếu có
  readonly VITE_WP_API_URL?: string; 
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}