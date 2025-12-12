import { GoogleGenAI, Type } from "@google/genai";
import { ThumbnailResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to get base64 from file
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = error => reject(error);
  });
};

// Helper to extract frames from video file
export const extractVideoFrames = async (videoFile: File, numFrames: number = 3): Promise<string[]> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    const frames: string[] = [];
    const url = URL.createObjectURL(videoFile);

    video.src = url;
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = "anonymous";

    video.onloadedmetadata = async () => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const duration = video.duration;
      const interval = duration / (numFrames + 1);

      try {
        for (let i = 1; i <= numFrames; i++) {
          video.currentTime = interval * i;
          await new Promise<void>((r) => {
            const seeked = () => {
              video.removeEventListener('seeked', seeked);
              r();
            };
            video.addEventListener('seeked', seeked);
          });
          
          if (context) {
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
            frames.push(dataUrl.split(',')[1]);
          }
        }
        URL.revokeObjectURL(url);
        resolve(frames);
      } catch (e) {
        URL.revokeObjectURL(url);
        reject(e);
      }
    };

    video.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
  });
};

/**
 * Step 1: Analyze video frames to understand context.
 */
async function analyzeVideoFrames(frames: string[]): Promise<string> {
  try {
    const parts: any[] = frames.map(frame => ({
      inlineData: { mimeType: 'image/jpeg', data: frame }
    }));
    
    parts.push({
      text: "Analyze these frames from a video. Describe the visual content, the action, the mood, and the main subject. Be specific about what is happening."
    });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts },
    });
    
    return response.text || "A generic video";
  } catch (e) {
    console.error("Frame analysis failed", e);
    return "";
  }
}

/**
 * Generates metadata (Title and CTR).
 */
async function generateMetadata(contextDescription: string): Promise<{ title: string; ctr: string }> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Based on this video description: "${contextDescription}", generate a catchy, viral YouTube title (under 60 chars) and a high predicted Viral Potential Score (between 80% and 99%). Return JSON. The 'ctr' field should be a string like "94%".`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            ctr: { type: Type.STRING }
          }
        }
      }
    });
    
    const text = response.text;
    if (text) return JSON.parse(text);
    return { title: "Viral Video Concept", ctr: "89%" };
  } catch (e) {
    return { title: "Amazing Video Content", ctr: "85%" };
  }
}

/**
 * Generates a single thumbnail image using the analyzed context.
 */
async function generateSingleImage(videoDescription: string, referenceImageBase64?: string, variation?: number): Promise<string | null> {
  try {
    const parts: any[] = [];
    
    if (referenceImageBase64) {
      parts.push({
        inlineData: { mimeType: 'image/jpeg', data: referenceImageBase64 }
      });
      parts.push({
        text: "Use this reference face/image as the main subject."
      });
    }

    // List of high-performing YouTube emotions
    const reactions = [
      "SHOCKED face (mouth open, eyes wide, hands on cheeks)",
      "HYPER EXCITED (pointing at camera, huge smile, high energy)",
      "SKEPTICAL/CONFUSED (raised eyebrow, hand on chin, thinking)",
      "ANGRY/URGENT (shouting, intense stare, warning gesture)",
      "SAD/DISAPPOINTED (looking down, dramatic lighting, rain)",
      "TRIUMPHANT (holding trophy/money, fist pump, winning)"
    ];

    const selectedReaction = reactions[(variation || 1) % reactions.length];

    parts.push({
      text: `Create a VIRAL CLICKBAIT YouTube thumbnail.
      CONTEXT: ${videoDescription}
      
      CRITICAL REQUIREMENT:
      1. EMOTION: The main subject MUST have a ${selectedReaction}.
      2. TEXT OVERLAY: You MUST include bold, short text in the image.
         - The text MUST be specific to the video content found in the analysis.
         - Do NOT use generic text like "WOW" or "OMG" or "INSANE".
         - Instead use specific keywords like 'IPHONE 15', 'SPEED RUN', 'MARKETING TIPS', 'EPIC FAIL', 'VEGAN DIET'.
         - Max 2-4 words.
         - The text must be huge, bold, legible, and contrasting colors (Yellow/White with stroke).
      
      COMPOSITION:
      - Subject: Close up, highly expressive face, taking up 40% of the screen.
      - Background: Blurred, high contrast, vibrant colors (Neon Red, Bright Yellow, or Electric Blue).
      - Style: Hyper-realistic, 4k, trending YouTuber style.
      - Make it look POP. No boring flat images.`
    });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts },
    });

    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return part.inlineData.data;
        }
      }
    }
    return null;
  } catch (error) {
    console.error("Image generation error:", error);
    return null;
  }
}

/**
 * Orchestrates the generation.
 * Accepts either raw video frames (for deep analysis) or a text context (fallback).
 */
export const generateThumbnails = async (
  input: { 
    videoFrames?: string[], 
    textContext?: string, 
    refImage?: string
  }
): Promise<ThumbnailResult[]> => {
  
  let description = input.textContext || "";

  // Step 1: Real Analysis (only if description is empty, otherwise reuse)
  if (!description && input.videoFrames && input.videoFrames.length > 0) {
    const analysis = await analyzeVideoFrames(input.videoFrames);
    if (analysis) {
      description = analysis;
    }
  }

  // Step 2: Parallel Generation
  const promises = [1, 2, 3].map(async (i) => {
    // Generate distinct seed-like variations
    const [imageBase64, metadata] = await Promise.all([
      generateSingleImage(description, input.refImage, i),
      generateMetadata(description)
    ]);

    if (!imageBase64) return null;

    return {
      id: `thumb-${Date.now()}-${i}`,
      imageBase64: `data:image/jpeg;base64,${imageBase64}`,
      title: metadata.title,
      ctr: metadata.ctr
    };
  });

  const results = await Promise.all(promises);
  return results.filter((r): r is ThumbnailResult => r !== null);
};