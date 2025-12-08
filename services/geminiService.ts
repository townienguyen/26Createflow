
import { GoogleGenAI, Type } from "@google/genai";
import { DesignBrief, DesignIdea, AspectRatio } from "../types";

// Helper to check for API Key availability via AI Studio
export const checkApiKey = async (): Promise<boolean> => {
  // Check local storage first (Priority 1)
  const localKey = localStorage.getItem('gemini_api_key');
  if (localKey) return true;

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
     if (localKey && localKey.trim().length > 0) {
       return new GoogleGenAI({ apiKey: localKey });
     }
  }

  // 2. Fallback: Environment Variable
  if (process.env.API_KEY) {
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  throw new Error("API Key is missing. Please click the Settings icon to add a Key.");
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
Mục tiêu: Phân tích Brief từ Marketing Team và chuyển hóa thành định hướng hình ảnh chiến lược — rõ ràng, sử dụng được ngay cho thiết kế và sản xuất Key Visual.

---

## 📝 THÔNG TIN DỰ ÁN (TỪ BRIEF)
- **Headline:** ${brief.mainTitle}
- **Sub Title:** ${brief.subTitle}
- **Brand:** ${brief.brandName}
- **Ngành hàng:** ${brief.industry}
- **Yêu cầu chi tiết:** ${brief.content}
- **Tệp khách hàng:** ${brief.targetAudience}
- **Màu sắc mong muốn:** ${brief.colors}

---

## 🎛️ HÃY PHÂN TÍCH THEO FORMAT SAU (Markdown, rõ ràng – có chiều sâu):

### 1. 🎯 Communication Goal & Visual Key Message  
Tóm tắt thông điệp hình ảnh cốt lõi mà KV cần truyền tải ngay trong *1–2 giây đầu tiên*.  
— Điều thương hiệu muốn người xem “cảm” và “hiểu” ngay lập tức.

### 2. 🧩 Visual Hierarchy (Thứ tự ưu tiên trong thiết kế)  
Xác định thứ tự thị giác để người xem nhận thông tin mạch lạc và logic:  
1. Yếu tố chiếm ưu thế thị giác (Hero Visual / Main Focus)  
2. Yếu tố hỗ trợ (Headline, Brand Assets, Shape/Elements…)  
3. Yếu tố bổ trợ cuối (Thông tin phụ, Texture, Background…)  

Giải thích *tại sao* thứ tự này phù hợp với ngành và insight người xem.

### 3. 🎨 Định hướng Mỹ thuật (Art Direction sâu)  
Phân tích theo 4 lớp:  
- **Mood & Tone:** Cảm xúc tổng thể cần tạo ra (sang trọng, mạnh mẽ, high-tech, thân thiện…).  
- **Visual Style:** Phong cách thể hiện (3D premium, vector clean, cinematic photo, futuristic gradient, branding-driven…).  
- **Composition Logic:** Hướng bố cục dựa trên ngành hàng — nhấn mạnh gì, tạo nhịp điệu thị giác ra sao.  
- **Color Strategy:** Không chỉ “màu gì”, mà *dùng màu như thế nào* để đúng brand và tạo trải nghiệm cảm xúc.

### 4. ⚠️ Key Notes (Những lưu ý sinh ra từ ngành & brand voice)  
Những điều cần tránh, hạn chế hoặc đặc biệt chú ý để hình ảnh không sai màu thương hiệu, sai ngôn ngữ ngành, hoặc làm giảm tính cao cấp/chuyên nghiệp của KV.

---

Hãy phân tích với giọng điệu của một Senior Art Director giàu kinh nghiệm: sắc sảo, mạch lạc, có lý giải chiến lược — nhưng vẫn dễ hiểu và ứng dụng.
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
      temperature: 0.7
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
Bạn vào vai: **Creative Lead / Senior Art Director** — chuyên về Branding Key Visual & Graphic Design, ưu tiên cho ngành Bất động sản.
Mục tiêu: Từ phần phân tích chiến lược (dưới đây), tạo **3 phương án concept** độc lập, khả thi và chi tiết — mỗi phương án phải là một "task card" có thể giao trực tiếp cho Designer sản xuất.

DỰ ÁN:
- Tiêu đề: "${brief.mainTitle}"
- Thương hiệu: ${brief.brandName}
- Phân tích chiến lược (đã có):
${analysis}

QUY ĐỊNH CHUNG VỀ KẾT QUẢ:
1) **Bắt buộc** trả về **DUY NHẤT** một JSON Array (mảng) – không kèm bình luận, không kèm giải thích ngoài JSON.  
2) Mỗi mục (object) trong mảng phải chứa các trường bắt buộc: title, concept, rationale, colorPalette, keyElements, layoutSuggestion, typography.  
3) Mọi HEX trong colorPalette phải có định dạng chính xác #RRGGBB (4-5 màu).  
4) keyElements phải liệt kê cụ thể từng asset cần production (bao gồm: loại asset, kích thước/khung tỷ lệ, hướng chụp hoặc mô tả model, độ phân giải tối thiểu nếu ảnh).  
5) layoutSuggestion phải nêu cả: bố cục chính + biến thể responsive (desktop / mobile) + vùng safe-area cho logo & CTA.  
6) typography phải đề xuất: tên font cụ thể (hoặc ví dụ tương đương), weight cho title/subtext, kích thước tương đối và leading/kerning chú ý.  
7) rationale phải nêu rõ: insight marketing (tại sao ý tưởng phù hợp target), mục tiêu truyền thông (KPI hướng đến), và lý do chọn visual này thay vì các phương án khác.  
8) Trả về dữ liệu sạch, JSON hợp lệ; nếu không thể tạo concept, trả về mảng rỗng [].

CÁCH VIẾT NỘI DUNG CHO MỖI Ý TƯỞNG:
- title: ngắn gọn, 4-6 từ, cảm giác thương hiệu (ví dụ: "Skyline Prestige").
- concept: mô tả 2-4 câu, mô tả trực quan chính xác (mood, focal point, vật liệu, ánh sáng).
- rationale: 3–5 dòng, gồm marketing insight + mục tiêu truyền thông + hành động người xem mong muốn.
- colorPalette: [ "#XXXXXX", ... ] (4-5 màu) — kèm chú thích ngắn cho mỗi màu (primary, accent, background).
- keyElements: mảng string, mỗi string mô tả asset theo mẫu:
    "AssetType | Mô tả ngắn | Tỷ lệ/size | Hướng/pose | Độ phân giải tối thiểu"
    Ví dụ: "Hero Photo | Facade ban đêm, wide-angle 35mm | 16:9, 4000×2500px | Straight frontal, golden hour | 300dpi"
- layoutSuggestion: cụ thể hóa grid (ví dụ: 12-col grid), vị trí hero, vị trí headline, safe-zone logo, CTA placement; nêu 2 biến thể: Desktop và Mobile.
- typography: tên font + weight cho Title/Sub + body font + fallback; nếu brand dùng custom font, ghi rõ tên và định dạng (OTF/TTF).

THÊM GHI CHÚ SẢN XUẤT (OPTIONAL BUT PREFERRED):
- Export formats đề xuất: PNG (web), JPG (banner), PDF (print), PSD/AI layered source (for production).
- Layering notes: đề xuất layers cần có trong PSD (Background / Hero / Color overlay / Text / Logo / CTA).
- Accessibility check: chú ý readability contrast ratio cho headline trên hero (minimum 4.5:1 nếu có text quan trọng).
- Production time estimate (ngắn): ví dụ "1 designer 4–6 giờ để mockup + 1 photographer 1 ngày nếu cần shoot".

LƯU Ý NGÔN NGỮ VÀ PHONG CÁCH:
- Giọng viết: chuyên nghiệp, trực tiếp, thực tế — như phiếu giao việc cho designer agency.  
- Không dùng ngôn ngữ mơ hồ, tránh mô tả "artsy" quá mức mà không có chỉ dẫn sản xuất.  
- Tránh mọi dấu hiệu “AI-like”: không yêu cầu hiệu ứng bị méo, không yêu cầu text biến dạng.

BẮT ĐẦU TẠO 3 CONCEPT NGAY BÂY GIỜ.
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
  
  // Construct a "Human-like" / Photorealistic prompt
  const textPrompt = `
    High-End Commercial Photography Shot.
    Brand: ${brief.brandName} (${brief.industry}).
    
    TEXT OVERLAY TO INCLUDE: "${brief.mainTitle}" and "${brief.subTitle}".
    
    VISUAL SCENE: ${idea.concept}.
    KEY ASSETS: ${idea.keyElements.join(', ')}.
    COMPOSITION: ${idea.layoutSuggestion}.
    COLORS: ${idea.colorPalette.join(', ')}.
    
    You now operate as: Senior Art Director + Senior Graphic Designer (Real Estate Branding Specialist).

=== GLOBAL DESIGN RULES ===
1. Output MUST look human-designed (Photoshop/Illustrator style).
2. No AI-like artifacts (no warped text, no melted shapes, no irregular distortions).
3. Use real commercial design principles:
   - Rule of thirds
   - Grid layout
   - Visual hierarchy
   - Consistent margins
   - Balanced negative space
   - Color harmony (brand-safe)
4. Typography:
   - Clean, crisp, sharp, readable
   - Never distorted, curved, warped or glowing
   - Align to grid, maintain consistent kerning/leading
5. Lighting:
   - Natural, commercial photography style
   - Soft shadows, realistic reflections
6. Surface/Texture Accuracy:
   - Materials must look real (glass, metal, concrete, wood, fabric)
   - No plastic-like rendering
7. Branding Constraints:
   - Use brand color palette
   - Use brand tone (premium, modern, minimal, elegant)
   - Keep logo area clean

=== REAL ESTATE INDUSTRY RULES ===
1. Architectural accuracy:
   - Straight lines
   - Correct perspective (2-point or 3-point)
   - Clean structure edges
2. Mood:
   - Premium, trustworthy, elegant
3. Composition Style:
   - Hero building or project image as focal point
   - Supporting elements: sky, city lights, greenery, lifestyle scenes
4. Avoid:
   - Over-saturated sky
   - Fake-looking reflections
   - Unnatural golden glow
   - Cartoonish lens flare

=== BRANDING KEY VISUAL RULES ===
1. Clear Focal Point (building / lifestyle human / brand icon).
2. Cohesive color palette.
3. Minimal, premium, balanced composition.
4. Strong message hierarchy:
   - Main headline (largest)
   - Subheadline (secondary)
   - Call-to-action or tagline (smallest)
5. No chaotic elements. Everything must feel intentional.

=== GRAPHIC DESIGN RULES ===
1. Use grid system for layout.
2. Clear alignment (left / center / right).
3. Never stretch images or text.
4. Use clean geometric shapes, smooth edges.
5. Ensure contrast readability (light text on dark / dark on light).
6. Maintain logical spacing (padding, margin, rhythm).

=== OUTPUT CONSTRUCTION ALGORITHM ===
1. Read brandName, projectName, mainTitle, subTitle, colorPalette, visualConcept.
2. Build a human-like commercial Key Visual using this sequence:
   a. Set visual mood → premium, clean, real estate luxury.
   b. Create background → realistic sky, cityscape, or minimalist gradient.
   c. Insert hero element → building/project.
   d. Add supporting elements → light streaks, shapes, lifestyle scenes (optional).
   e. Apply color palette → tone-match shadows, highlights, overlays.
   f. Arrange typography:
        - mainTitle on safe readable zone
        - subTitle under it, smaller
        - align using grid
   g. Ensure readability → adjust contrast.
   h. Add brand area → logo space, clean clear zone.
3. Final check:
   - No AI artifacts
   - Typography sharp
   - Perspective correct
   - Colors balanced
   - Composition premium and agency-quality

=== GOAL ===
Generate a Key Visual that looks professionally designed by a human using Photoshop/Illustrator, suitable for a real estate branding campaign.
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
