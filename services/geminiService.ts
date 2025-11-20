import { GoogleGenAI, Type } from "@google/genai";
import { GeminiAnalysisResult } from "../types";

export const analyzeChangeOrderScope = async (
  imageBase64: string,
  audioBase64: string | null,
  audioMimeType: string = "audio/wav" // Default fallback, but allows dynamic type
): Promise<GeminiAnalysisResult> => {
  
  // USE THE KEY PROVIDED BY USER if env var is missing
  // NOTE: In production, always use environment variables to secure your key.
  const apiKey = process.env.API_KEY || "AIzaSyAw8nXCHvWtkN3BdZCH3HXhYisR6O2IIek";

  if (!apiKey) {
    console.error("MISSING API_KEY");
    return {
        title: "Error: Missing API Key",
        description: "The API_KEY is missing.",
        suggestedPriceRange: "0.00"
    };
  }

  const ai = new GoogleGenAI({ apiKey: apiKey });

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
    // Clean the base64 string if it contains the header
    const cleanAudioData = audioBase64.includes("base64,") 
        ? audioBase64.split("base64,")[1] 
        : audioBase64;

    parts.push({
      inlineData: {
        mimeType: audioMimeType, 
        data: cleanAudioData,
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
    throw new Error("No response text received from Gemini");
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
        title: "New Change Order",
        description: "Could not generate description automatically. Please enter details manually.",
        suggestedPriceRange: "TBD"
    };
  }
};