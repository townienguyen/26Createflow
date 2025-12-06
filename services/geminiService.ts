import { GoogleGenAI, Type } from "@google/genai";
import { DesignBrief, DesignIdea, AspectRatio } from "../types";

// Helper to check for API Key availability via AI Studio

export const checkApiKey = async (): Promise<boolean> => {
  // Check local storage first (for Desktop App)
  const localKey = localStorage.getItem('gemini_api_key');
  if (localKey) return true;

  // Safe-check using optional chaining
  if (window?.aistudio?.hasSelectedApiKey) {
    return await window.aistudio.hasSelectedApiKey();
  }

  return !!process.env.API_KEY;
};

// Helper to open key selection dialog
export const promptApiKey = async (): Promise<boolean> => {
  if (localStorage.getItem('gemini_api_key')) return true;

  if (window?.aistudio?.openSelectKey) {
    await window.aistudio.openSelectKey();
    return true;
  }
  return false;
};
export const updateAiClient = () => {
    // 1. Lấy client (để kiểm tra xem key mới đã hoạt động chưa)
    const newClient = getAiClient(); 
    
    // 2. Kiểm tra (Đây là cách để xác nhận việc lưu key vào localStorage có hiệu quả)
    if (newClient) {
        console.log("AI Client updated with new key from localStorage.");
    } else {
        console.warn("API Key is still missing or invalid after update.");
    }
}

// Initialize Gemini Client
const getAiClient = (): GoogleGenAI | null => {
  let apiKey: string | undefined | null = localStorage.getItem('gemini_api_key'); 

  // Nếu không có key local, fallback về key mặc định được build vào
  if (!apiKey) {
    apiKey = import.meta.env.VITE_API_KEY; 
  }

  // KHÔNG NÉM LỖI (THROW ERROR) KHI LOAD MODULE
  if (!apiKey) {
    return null; // Trả về null nếu key thiếu
  }
  
  return new GoogleGenAI({ apiKey });
};

// Helper to convert data URL to GenAI Part
const dataUrlToPart = (dataUrl: string) => {
  const match = dataUrl.match(/^data:(.+);base64,(.+)$/);
  if (!match) return null;
  return {
    inlineData: {
      mimeType: match[1],
      data: match[2]
    }
  };
};

/**
 * Analyzes the brief using Gemini 3 Pro (High reasoning capability)
 */
export const analyzeBriefWithAI = async (brief: DesignBrief): Promise<string> => {
  const ai = getAiClient();
  
  const textPrompt = `
    Vai trò: Senior Art Director tại the26creative.
    Nhiệm vụ: Phân tích Brief thiết kế để đưa ra định hướng chiến lược hình ảnh.

    THÔNG TIN DỰ ÁN:
    - Tiêu đề chính (Headline): ${brief.mainTitle}
    - Tiêu đề phụ: ${brief.subTitle}
    - Thương hiệu: ${brief.brandName}
    - Ngành hàng: ${brief.industry}
    - Yêu cầu chi tiết: ${brief.content}
    - Target Audience: ${brief.targetAudience}
    - Màu sắc mong muốn: ${brief.colors}
    
    HÃY PHÂN TÍCH THEO CẤU TRÚC SAU (Dùng Markdown):

    ### 1. 🎯 Mục tiêu Truyền thông (Key Message)
    Thông điệp cốt lõi cần truyền tải trong 1 câu là gì? Cảm xúc chính mà người xem cần nhận được?

    ### 2. 👁️ Phân cấp thông tin (Visual Hierarchy)
    Sắp xếp thứ tự ưu tiên các yếu tố trên thiết kế (Cái gì to nhất? Cái gì nhì? Cái gì ba?):
    1. [Yếu tố 1]
    2. [Yếu tố 2]
    3. [Yếu tố 3]

    ### 3. 🎨 Định hướng Mỹ thuật (Art Direction)
    - **Mood & Tone**: Mô tả không khí của thiết kế (Sang trọng, Vui nhộn, Tối giản, Cyberpunk...?).
    - **Keywords**: 3-5 từ khóa định hình phong cách.
    - **Gợi ý Style**: Nên dùng Photography (ảnh chụp) hay Illustration (minh họa) hay 3D?

    ### 4. 💡 Lưu ý quan trọng
    Những điều cần tránh hoặc đặc biệt chú ý để phù hợp với Brand Voice.
  `;

  const parts: any[] = [{ text: textPrompt }];

  // Add Logo if available
  if (brief.logoData) {
    const logoPart = dataUrlToPart(brief.logoData);
    if (logoPart) {
      parts.push({ text: "Đây là Logo của thương hiệu (hãy phân tích phong cách logo để thiết kế đồng bộ):" });
      parts.push(logoPart);
    }
  }

  // Add Reference Images if available
  if (brief.referenceImages && brief.referenceImages.length > 0) {
    parts.push({ text: "Đây là các hình ảnh moodboard tham khảo:" });
    brief.referenceImages.forEach(img => {
      const part = dataUrlToPart(img);
      if (part) parts.push(part);
    });
  }

  // Use Gemini 3 Pro for deeper analysis
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: { parts },
    config: {
      temperature: 0.7,
      thinkingConfig: { thinkingBudget: 1024 } // Enable thinking for better strategy
    }
  });

  return response.text || "Không thể phân tích dữ liệu.";
};

/**
 * Generates structured design ideas
 */
export const generateDesignIdeas = async (brief: DesignBrief, analysis: string): Promise<DesignIdea[]> => {
  const ai = getAiClient();
  
  const prompt = `
    Dựa trên phân tích chiến lược đã có, hãy đóng vai Creative Lead và đưa ra 3 phương án thiết kế (Visual Concepts) cụ thể, khả thi.
    
    THÔNG TIN DỰ ÁN: "${brief.mainTitle}" - ${brief.brandName}.
    PHÂN TÍCH CHIẾN LƯỢC:
    ${analysis}

    YÊU CẦU:
    Trả về JSON Array. Mỗi ý tưởng phải cực kỳ chi tiết như một "phiếu giao việc" cho Designer.
    
    Các trường cần có trong JSON:
    - title: Tên Concept (Ngắn gọn, ấn tượng).
    - concept: Mô tả tổng quan về ý tưởng.
    - rationale: Tại sao chọn ý tưởng này? (Marketing rationale).
    - colorPalette: Mảng chứa 4-5 mã màu HEX.
    - keyElements: Mảng các chuỗi (string), liệt kê CỤ THỂ những thành phần/asset cần có trong hình (Ví dụ: "Ảnh model nữ cầm sản phẩm", "Background lụa đỏ", "Họa tiết hoa mai vàng", "Nút CTA bo tròn").
    - layoutSuggestion: Hướng dẫn bố cục (Ví dụ: "Bố cục chia đôi 50/50, ảnh trái text phải" hoặc "Sản phẩm đặt trung tâm (Hero shot), tiêu đề đè lên trên").
    - typography: Gợi ý font chữ (Ví dụ: "Tiêu đề dùng Font Serif dày (như Playfair Display), nội dung dùng Sans-serif hiện đại").

  `;

  // Use Gemini 3 Pro for creative ideation
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            concept: { type: Type.STRING },
            rationale: { type: Type.STRING },
            colorPalette: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            keyElements: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of specific visual assets required in the scene"
            },
            layoutSuggestion: { type: Type.STRING },
            typography: { type: Type.STRING }
          },
          required: ["title", "concept", "colorPalette", "rationale", "keyElements", "layoutSuggestion", "typography"]
        }
      }
    }
  });

  try {
    const text = response.text || "[]";
    return JSON.parse(text) as DesignIdea[];
  } catch (e) {
    console.error("Error parsing JSON ideas", e);
    return [];
  }
};

/**
 * Generates visual concepts using Gemini 3 Pro Image
 * Supports batch generation and aspect ratio
 */

export const generateVisualConcepts = async (
  idea: DesignIdea, 
  brief: DesignBrief,
  count: number = 1,
  aspectRatio: AspectRatio = "1:1"
): Promise<string[]> => {
  const ai = getAiClient();
  
  // Construct a much more detailed prompt based on the new fields
  const textPrompt = `
    Professional Advertising Poster Design.
    Brand: ${brief.brandName}.
    Industry: ${brief.industry}.
    
    Text Overlay (Must include): "${brief.mainTitle}" and "${brief.subTitle}".
    
    Visual Style: ${idea.concept}.
    Key Elements to include: ${idea.keyElements.join(', ')}.
    Composition/Layout: ${idea.layoutSuggestion}.
    Color Palette: ${idea.colorPalette.join(', ')}.
    
    Quality: High resolution, professional commercial photography or top-tier 3D render, trending on Behance.
    Ensure text is legible and follows the hierarchy.
  `;

  const parts: any[] = [{ text: textPrompt }];

  if (brief.referenceImages && brief.referenceImages.length > 0) {
      parts.push({ text: "Style Reference:"});
      const refPart = dataUrlToPart(brief.referenceImages[0]);
      if (refPart) parts.push(refPart);
  }

  // Generate 'count' number of requests in parallel
  const promises = Array.from({ length: count }).map(() => {
    return ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: { parts },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio, 
          imageSize: "2K"
        }
      }
    }).catch(err => {
      console.error("Single image generation failed", err);
      return null;
    });
  });

  const results = await Promise.all(promises);
  const images: string[] = [];

  for (const response of results) {
    if (response && response.candidates && response.candidates[0].content.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          images.push(`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`);
        }
      }
    }
  }

  return images;
};
