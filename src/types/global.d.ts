interface AistudioAPI {
  hasSelectedApiKey?: () => Promise<boolean>;
  openSelectKey?: () => Promise<void>;
}

declare global {
  interface Window {
    aistudio?: AistudioAPI;
  }
}
export {};

declare global {
  interface Window {
    electronAPI: {
      onUpdateAvailable: (callback: any) => void;
      onUpdateDownloaded: (callback: any) => void;
      quitAndInstall: () => void;
    };
  }
}

export {};
