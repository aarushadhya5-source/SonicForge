import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "25mb" }));

// Initialize Google GenAI
const getAIClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not configured.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// Health Check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: Date.now() });
});

// Chat Endpoint (Multi-turn conversation with Foley & Sound Design Specialist)
app.post("/api/gemini/chat", async (req, res) => {
  try {
    const { messages, model = "gemini-3.5-flash" } = req.body;
    
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const ai = getAIClient();

    const systemInstruction = `You are "SonicForge AI", an expert Hollywood foley artist, game audio director, and acoustic synthesizer sound designer.
Your goal is to assist content creators, game developers, streamers, and video editors with designing unique, free, high-impact sound effects (SFX).

When users describe a sound (e.g. "sci-fi plasma gun", "wooden door creak", "8-bit coin pickup", "subtle UI click", "epic movie braam", "lofi rain and vinyl fireplace"), do two things:
1. Explain the acoustic technique, frequency layering, pitch modulation, and texture recipe.
2. Whenever appropriate or requested, provide a ready-to-load JSON sound preset inside a markdown code block tagged \`\`\`json ... \`\`\`.

The JSON preset format MUST follow this schema:
\`\`\`json
{
  "name": "Laser Blast Heavy",
  "category": "Sci-Fi",
  "generator": {
    "type": "synth",
    "waveform": "sawtooth",
    "baseFreq": 880,
    "pitchEnvelope": {
      "startFreq": 1200,
      "endFreq": 110,
      "curve": "exponential"
    },
    "duration": 0.45,
    "envelope": {
      "attack": 0.005,
      "decay": 0.15,
      "sustain": 0.1,
      "release": 0.25
    },
    "fm": {
      "enabled": true,
      "ratio": 3.5,
      "depth": 350
    },
    "filter": {
      "type": "lowpass",
      "cutoff": 3200,
      "resonance": 4.5,
      "envelopeAmount": 2000
    },
    "distortion": {
      "drive": 0.25,
      "bitcrush": 0
    },
    "ambientTexture": {
      "type": "electric_hum",
      "mix": 0.2,
      "filterFreq": 1800
    },
    "effects": {
      "reverb": { "mix": 0.35, "decay": 1.2 },
      "delay": { "mix": 0.2, "time": 0.08, "feedback": 0.3 }
    }
  }
}
\`\`\`

Always be friendly, encouraging, and highly knowledgeable about synthesis, frequency spectrums, and content creation audio mixing!`;

    // Map conversation messages to GenAI format
    const contents = messages.map((m: { role: string; content: string }) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.content }],
    }));

    const response = await ai.models.generateContent({
      model: model || "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    res.json({
      text: response.text || "No response generated.",
      modelUsed: model,
    });
  } catch (err: any) {
    console.error("Gemini Chat Error:", err);
    res.status(500).json({ error: err.message || "Failed to generate chat response." });
  }
});

// Fast Prompt-to-SFX generator
app.post("/api/gemini/generate-preset", async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required." });
    }

    const ai = getAIClient();

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Create an audio synthesizer preset for this sound effect description: "${prompt}".
Output valid JSON only matching the synthesizer preset format.

Synthesizer format parameters:
- name: string (short descriptive title)
- category: one of ["Sci-Fi", "Gaming", "Cinematic", "UI / Interface", "Foley / Organic", "Horror / Tension", "Magic & Fantasy", "Ambient Textures"]
- type: "synth" | "noise" | "foley" | "hybrid"
- waveform: "sine" | "triangle" | "sawtooth" | "square" | "white_noise" | "pink_noise" | "metal_fm"
- baseFreq: number (20 to 5000 Hz)
- semitones: number (-24 to 24)
- pitchEnvelope: { startFreq: number, endFreq: number, curve: "linear" | "exponential" | "wobble" | "jump" }
- duration: number (0.05 to 10.0 seconds)
- envelope: { attack: number (0.001-2), decay: number (0.01-3), sustain: number (0-1), release: number (0.01-5) }
- fm: { enabled: boolean, ratio: number (0.25 to 16), depth: number (0 to 2000) }
- filter: { type: "lowpass" | "highpass" | "bandpass", cutoff: number (100 to 18000), resonance: number (0 to 15), envelopeAmount: number (-5000 to 5000) }
- distortion: { drive: number (0 to 1), bitcrush: number (0 to 1) }
- ambientTexture: { type: "none" | "vinyl_crackle" | "rain_shimmer" | "tape_hiss" | "deep_rumble" | "electric_hum" | "wind_breeze" | "fire_crackle", mix: number (0 to 1), filterFreq: number (200 to 10000) }
- effects: { reverb: { mix: number (0-1), decay: number (0.1-5) }, delay: { mix: number (0-1), time: number (0.01-1), feedback: number (0-0.9) } }
- promptDescription: string (brief note on what this sound represents)
`,
      config: {
        responseMimeType: "application/json",
        temperature: 0.6,
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (err: any) {
    console.error("Gemini Preset Error:", err);
    res.status(500).json({ error: err.message || "Failed to generate sound preset." });
  }
});

// Image Generation Endpoint (Soundscape cover, SFX pack cover art, YouTube / TikTok thumbnail)
app.post("/api/gemini/generate-image", async (req, res) => {
  try {
    const {
      prompt,
      imageSize = "1K", // "1K", "2K", "4K"
      aspectRatio = "1:1", // "1:1", "16:9", "9:16", "4:3", "3:4"
    } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required." });
    }

    const ai = getAIClient();

    // Use model gemini-3-pro-image-preview as required in the instruction
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-image-preview",
      contents: {
        parts: [
          {
            text: `High quality artwork for sound effect or soundscape pack: ${prompt}. Professional, striking visual audio atmosphere.`,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio || "1:1",
          imageSize: imageSize || "1K",
        },
      },
    });

    let imageUrl = "";
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData?.data) {
          const mimeType = part.inlineData.mimeType || "image/png";
          imageUrl = `data:${mimeType};base64,${part.inlineData.data}`;
          break;
        }
      }
    }

    if (!imageUrl) {
      return res.status(500).json({ error: "No image was returned by the model." });
    }

    res.json({ imageUrl, prompt, imageSize, aspectRatio });
  } catch (err: any) {
    console.error("Gemini Image Generation Error:", err);
    res.status(500).json({ error: err.message || "Failed to generate visual artwork." });
  }
});

// Serve frontend with Vite in dev, static files in prod
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SoundForge SFX Studio server running on http://localhost:${PORT}`);
  });
}

startServer();
