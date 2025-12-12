
export interface DesignBrief {
  mainTitle: string;        // Tiêu đề chính
  subTitle: string;         // Tiêu đề phụ
  brandName: string;        // Thương hiệu
  industry: string;         // Ngành hàng
  targetAudience: string;   // Khách hàng mục tiêu
  colors: string;           // Màu sắc
  logoData?: string;        // Base64 Data URL of uploaded logo
  referenceImages?: string[]; // Array of Base64 Data URLs for references
  positivePrompt?: string;
  negativePrompt?: string;

}

export interface DesignIdea {
  title: string;
  concept: string;
  colorPalette: string[];
  rationale: string;
  // New fields for detailed execution
  keyElements: string[];    // List of specific assets needed (e.g., "Model smiling", "Product packshot")
  layoutSuggestion: string; // How to arrange elements (e.g., "Center aligned, text on top")
  typography: string;       // Font style suggestions
}

export enum WorkflowStep {
  INPUT = 0,
  ANALYSIS = 1,       // Gemini Strategy
  IDEATION = 2,
  VISUALIZATION = 3,
  OUTPUT = 4
}

export interface GeneratedImage {
  url: string;
  prompt: string;
}

export interface SheetTask {
  id: string;
  date: string;
  rawContent: string;
  status: string;
  isDocLink: boolean;
  brandHint?: string;
}

// Supported Aspect Ratios by Gemini
export type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';

export const ASPECT_RATIOS: { value: AspectRatio; label: string }[] = [
  { value: '1:1', label: 'Square (1:1)' },
  { value: '3:4', label: 'Portrait (3:4)' }, // Close to 2:3
  { value: '9:16', label: 'Social Story (9:16)' },
  { value: '4:3', label: 'Landscape (4:3)' },
  { value: '16:9', label: 'Cinematic (16:9)' },
];

export interface SavedProject {
  id: string;
  name: string;
  timestamp: number;
  step: WorkflowStep;
  brief: DesignBrief;
  analysis: string;
  ideas: DesignIdea[];
  selectedIdea: DesignIdea | null;
  images: string[];
  positivePrompt?: string;
  negativePrompt?: string;
}
