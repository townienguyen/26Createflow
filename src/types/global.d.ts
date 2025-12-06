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
