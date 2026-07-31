import { GoogleGenAI } from '@google/genai';
import { CupConfig } from '../types';

const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey && apiKey !== 'MY_GEMINI_API_KEY' ? new GoogleGenAI({ apiKey }) : null;

const schema = {
  type: "object",
  properties: {
    height: { type: "number", description: "Height of the cup in mm (50-200, default ~100)" },
    topRadius: { type: "number", description: "Radius of the top rim in mm (20-80, default ~40)" },
    bottomRadius: { type: "number", description: "Radius of the bottom base in mm (20-80, default ~35)" },
    color: { type: "string", description: "Hex color code for the cup entirely in lowercase, e.g. #ff0000" },
    material: { type: "string", enum: ["ceramic", "glass", "metal", "matte_plastic"] },
    hasHandle: { type: "boolean", description: "Whether the generated cup should have a side handle, usually true for mugs and false for tumblers or bottles." },
    bodyStyle: { type: "string", enum: ["tapered", "straight", "rounded", "hourglass", "bowl", "vase"], description: "The main 3D silhouette generated from the user's requested shape." },
    rimStyle: { type: "string", enum: ["plain", "rolled", "flared"], description: "The visible top rim shape." },
    footStyle: { type: "string", enum: ["flat", "raised"], description: "The visible base or foot ring shape." },
    handleStyle: { type: "string", enum: ["side", "tail", "heart"], description: "Use tail for tail-shaped handles, heart for heart-shaped handles, otherwise side." },
    hasLid: { type: "boolean", description: "Whether the model should include a visible cup lid." },
    lidStyle: { type: "string", enum: ["flat", "domed"], description: "The shape of the lid." },
    hasCatEars: { type: "boolean", description: "Whether the lid should include two cat-ear-like decorative ears." },
    earStyle: { type: "string", enum: ["none", "cat", "rabbit", "bear"], description: "Animal ear style on top of the lid." },
    hasStraw: { type: "boolean", description: "Whether the model should include a visible straw through the lid." },
    knobStyle: { type: "string", enum: ["none", "round"], description: "Optional knob on top of the lid." },
  },
  required: ["height", "topRadius", "bottomRadius", "color", "material", "hasHandle", "bodyStyle", "rimStyle", "footStyle", "handleStyle", "hasLid", "lidStyle", "hasCatEars", "earStyle", "hasStraw", "knobStyle"],
};

export async function generateCupConfig(prompt: string, imageBase64?: string, mimeType?: string): Promise<Partial<CupConfig> | null> {
  if (!ai) return null;

  try {
    const contents: any[] = [
      { text: `You are an expert 3D cup designer. The user wants to design a custom cup. 
      Analyze their description and the provided image (if any) to determine the best valid parameters for a real-time Three.js cup model.
      Focus on generating a custom 3D shape, not applying an image as a texture.
      If an image is provided, infer the shape, proportions, material, color, rim, base, and handle presence from the reference.
      Use hasHandle=true for mugs or cups with handles. Use hasHandle=false for tumblers, bowls, bottles, or handle-free cups.
      Use bodyStyle to match the requested silhouette: straight for tumblers, rounded for mugs, bowl for shallow wide cups, hourglass for narrow-waist cups, and vase for vase-like forms.
      If the user asks for a lid, animal ears, a tail-shaped handle, a heart-shaped handle, a straw, or a lid knob, reflect those as actual 3D structural parts through hasLid, earStyle, handleStyle, hasStraw, and knobStyle.
      
      User Request: ${prompt || "Design a standard, nice looking cup."}` }
    ];

    if (imageBase64 && mimeType) {
      contents.push({
        inlineData: {
          mimeType,
          data: imageBase64,
        }
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema as any,
        temperature: 0.7,
      }
    });

    const text = response.text;
    if (text) {
      return JSON.parse(text) as Partial<CupConfig>;
    }
    return null;
  } catch (error) {
    console.error("Error generating cup config with Gemini:", error);
    return null;
  }
}
