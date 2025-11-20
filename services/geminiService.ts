import { GoogleGenAI, Type } from "@google/genai";
import { GeminiAnalysisResult } from "../types";

export const analyzeChangeOrderScope = async (
  imageBase64: string,
  audioBase64: string | null
): Promise<GeminiAnalysisResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const parts: any[] = [
    {
      inlineData: {
        mimeType: "image/jpeg",
        data: imageBase64.split(",")[1], // Remove data:image/jpeg;base64, prefix
      },
    },
    {
      text: "Analyze this image and the accompanying audio (if provided) to create a formal construction change order request. Identify the work marked in the image. If audio is provided, use it to refine the description. Suggest a short 3-5 word title, a professional description of the scope of work, and a very rough estimated price range (e.g. '$200 - $400') based on typical US handy-work or construction costs if identifiable. If price is unknown, say 'TBD'.",
    },
  ];

  if (audioBase64) {
    parts.push({
      inlineData: {
        mimeType: "audio/wav", // Assuming WAV for simplicity from MediaRecorder
        data: audioBase64.split(",")[1],
      },
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "A short title for the change order" },
            description: { type: Type.STRING, description: "A professional description of the scope of work" },
            suggestedPriceRange: { type: Type.STRING, description: "A rough price estimate range or TBD" },
          },
          required: ["title", "description", "suggestedPriceRange"],
        },
      },
    });

    if (response.text) {
        return JSON.parse(response.text) as GeminiAnalysisResult;
    }
    throw new Error("No response text");
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
        title: "New Change Order",
        description: "Could not generate description. Please enter manually.",
        suggestedPriceRange: "TBD"
    };
  }
};