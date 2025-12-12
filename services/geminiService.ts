
import { GoogleGenAI, Type } from "@google/genai";
import { DesignBrief, DesignIdea, AspectRatio } from "../types";

// Helper to sanitize API Key to avoid 'non ISO-8859-1' header errors
export const cleanApiKey = (key: string): string => {
  if (!key) return '';
  // Remove invisible characters, zero-width spaces, and non-ascii chars that break HTTP headers
  return key.replace(/[\x00-\x1F\x7F-\x9F]/g, "").trim();
};

// Helper to check for API Key availability via AI Studio
export const checkApiKey = async (): Promise<boolean> => {
  // Check local storage first (Priority 1)
  const localKey = localStorage.getItem('gemini_api_key');
  if (localKey && cleanApiKey(localKey)) return true;

  if (window.aistudio && window.aistudio.hasSelectedApiKey) {
    return await window.aistudio.hasSelectedApiKey();
  }
  return !!process.env.API_KEY;
};

// Helper to open key selection dialog
export const promptApiKey = async (): Promise<boolean> => {
  // If we have a local key, we are good
  if (localStorage.getItem('gemini_api_key')) return true;

  if (window.aistudio && window.aistudio.openSelectKey) {
    // openSelectKey returns void (Promise<void>), so we await it and return true assuming success
    await window.aistudio.openSelectKey();
    return true;
  }
  return false;
};

// Initialize Gemini Client
const getAiClient = () => {
  // 1. Priority: LocalStorage (User Settings Override)
  // This ensures that if the baked-in process.env.API_KEY is expired, the user can provide a new one via Settings.
  if (typeof window !== 'undefined') {
     const localKey = localStorage.getItem('gemini_api_key');
     if (localKey && cleanApiKey(localKey).length > 0) {
       return new GoogleGenAI({ apiKey: cleanApiKey(localKey) });
     }
  }

  // 2. Fallback: Environment Variable
  if (process.env.API_KEY) {
    return new GoogleGenAI({ apiKey: cleanApiKey(process.env.API_KEY) });
  }

  throw new Error("API Key is missing. Please click the Settings icon to add a Key.");
};

// Helper to convert data URL to Part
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
    QUY TẮC CỐT LÕI: TRẢ LỜI HOÀN TOÀN BẰNG TIẾNG VIỆT (VIETNAMESE).
    
    Vai trò: Senior Art Director tại the26creative.
    Nhiệm vụ: Phân tích Brief thiết kế từ Marketing Team để đưa ra định hướng chiến lược hình ảnh (Visual Strategy).

    THÔNG TIN DỰ ÁN (BRIEF GỐC):
    - Tiêu đề chính (Headline): ${brief.mainTitle}
    - Tiêu đề phụ: ${brief.subTitle}
    - Thương hiệu: ${brief.brandName}
    - Ngành hàng: ${brief.industry}
    - Yêu cầu chi tiết: ${brief.positivePrompt},${brief.negativePrompt}
    - Target Audience: ${brief.targetAudience}
    - Màu sắc mong muốn: ${brief.colors}
    
    HÃY PHÂN TÍCH THEO CẤU TRÚC SAU (Dùng Markdown, ngôn ngữ TIẾNG VIỆT):

    ### 1. 🎯 Mục tiêu Truyền thông & Visual Key Message
    Dựa trên Brief, hãy chốt lại: Hình ảnh phải nói lên điều gì trong 1 giây đầu tiên?

    ### 2. 👁️ Phân cấp thông tin (Visual Hierarchy)
    Sắp xếp thứ tự ưu tiên các yếu tố trên thiết kế:
    1. [Yếu tố 1]
    2. [Yếu tố 2]
    3. [Yếu tố 3]

    ### 3. 🎨 Định hướng Mỹ thuật (Art Direction)
    - **Mood & Tone**: Mô tả không khí của thiết kế (Sang trọng, Vui nhộn, Tối giản, Cyberpunk...?).
    - **Visual Style**: Cụ thể hóa các gợi ý biểu tượng (nếu có) thành phong cách đồ họa (3D, Vector, Photo Manipulation, Typography-driven...).
    - **Color Usage**: Cách phối màu dựa trên yêu cầu brand và mood.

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
      systemInstruction: "Bạn là chuyên gia thiết kế người Việt Nam. Luôn luôn trả lời bằng Tiếng Việt chuẩn, văn phong chuyên nghiệp Agency."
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
    QUY TẮC CỐT LÕI: TRẢ LỜI HOÀN TOÀN BẰNG TIẾNG VIỆT.
    
    Dựa trên phân tích chiến lược đã có, hãy đóng vai Creative Lead và đưa ra 3 phương án thiết kế (Visual Concepts) cụ thể, khả thi.
    
    THÔNG TIN DỰ ÁN: "${brief.mainTitle}" - ${brief.brandName}.
    PHÂN TÍCH CHIẾN LƯỢC:
    ${analysis}

    YÊU CẦU:
    Trả về JSON Array. Mỗi ý tưởng phải cực kỳ chi tiết như một "phiếu giao việc" cho Designer.
    
    Các trường cần có trong JSON (NỘI DUNG PHẢI LÀ TIẾNG VIỆT):
    - title: Tên Concept (Ngắn gọn, ấn tượng, tiếng Việt).
    - concept: Mô tả tổng quan về ý tưởng (tiếng Việt).
    - rationale: Tại sao chọn ý tưởng này? (Marketing rationale, tiếng Việt).
    - colorPalette: Mảng chứa 4-5 mã màu HEX.
    - keyElements: Mảng các chuỗi (string, tiếng Việt), liệt kê CỤ THỂ những thành phần/asset cần có trong hình (Ví dụ: "Ảnh model nữ cầm sản phẩm", "Background lụa đỏ", "Họa tiết hoa mai vàng", "Nút CTA bo tròn").
    - layoutSuggestion: Hướng dẫn bố cục (tiếng Việt). Ví dụ: "Bố cục chia đôi 50/50, ảnh trái text phải" hoặc "Sản phẩm đặt trung tâm (Hero shot), tiêu đề đè lên trên".
    - typography: Gợi ý font chữ (tiếng Việt). Ví dụ: "Tiêu đề dùng Font Serif dày (như Playfair Display), nội dung dùng Sans-serif hiện đại".

  `;

  // Use Gemini 3 Pro for creative ideation
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      systemInstruction: "Bạn là Creative Lead người Việt Nam. Tất cả nội dung trong JSON output phải là Tiếng Việt.",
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
              description: "List of specific visual assets required in the scene (in Vietnamese)"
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
  aspectRatio: AspectRatio = "1:1",
  positivePrompt: string = "",
  negativePrompt: string = ""
): Promise<string[]> => {

  const ai = getAiClient();
  const hasReferences = brief.referenceImages && brief.referenceImages.length > 0;

  // Combine positive & negative into one block
  const finalPrompt = `
    ${positivePrompt}

    NEGATIVE PROMPT:
    ${negativePrompt}
  `;

  // Your original prompt
  let textPrompt = `
    Professional Advertising Photography.
    Brand: ${brief.brandName} (${brief.industry}).
    Subject: ${idea.concept}.
    Key Elements: ${idea.keyElements.join(', ')}.
    Colors: ${idea.colorPalette.join(', ')},
    
    ADDITIONAL DIRECTIVES:
    ${finalPrompt}
  `;

  if (hasReferences) {
    textPrompt += `
      CRITICAL INSTRUCTION: MIMIC THE VISUAL STYLE OF THE REFERENCE IMAGES BELOW.
      - Match the Reference Lighting
      - Match the Reference Color Grading
      - Match the Reference Composition Style
    `;
  } else {
    textPrompt += `
      ART DIRECTION:
      - High-end commercial look
      - Cinematic lighting, realistic texture
      - Avoid plastic/artificial CGI look
    `;
  }

  // Build content parts
  const parts: any[] = [{ text: textPrompt }];

  if (hasReferences && brief.referenceImages) {
    const refs = brief.referenceImages.slice(0, 3);

    refs.forEach((img, i) => {
      const refPart = dataUrlToPart(img);
      if (refPart) {
        parts.push({ text: `Reference Image ${i+1}:` });
        parts.push(refPart);
      }
    });
  }

  // Generate images in parallel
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
      console.error("Image generation failed", err);
      return null;
    });
  });

  const results = await Promise.all(promises);

  const images: string[] = [];

  for (const response of results) {
    if (!response) continue;
    const candidate = response.candidates?.[0]?.content?.parts;
    if (!candidate) continue;

    for (const part of candidate) {
      if (part.inlineData) {
        images.push(`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`);
      }
    }
  }

  return images;
};