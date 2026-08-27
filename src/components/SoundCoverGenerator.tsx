import React, { useState } from "react";
import {
  Image as ImageIcon,
  Sparkles,
  Download,
  Ratio,
  Maximize2,
  RefreshCw,
  Eye,
} from "lucide-react";
import { ImageGenerationRequest } from "../types";

export const SoundCoverGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState(
    "Futuristic neon holographic sound wave visualizer in a dark cyberpunk city, cinematic lighting, 8k render"
  );
  const [imageSize, setImageSize] = useState<"1K" | "2K" | "4K">("1K");
  const [aspectRatio, setAspectRatio] = useState<"1:1" | "16:9" | "9:16" | "4:3" | "3:4">("1:1");

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const promptSuggestions = [
    "Retro 8-bit arcade synthesizer with pixel explosions and neon grid",
    "Cozy rainy window with steaming coffee mug, vinyl record player, warm lofi anime aesthetic",
    "Epic cinematic deep space nebula with golden soundwave shockwave, 3D volumetric lighting",
    "Cyberpunk neon audio equalizer in a rainy Tokyo street at night, photorealistic",
    "Organic magical forest with glowing fairy mushroom bells and mystical water drops",
  ];

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/gemini/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          imageSize,
          aspectRatio,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate image artwork.");
      }

      if (data.imageUrl) {
        setGeneratedImage(data.imageUrl);
      } else {
        throw new Error("No image was returned from Gemini.");
      }
    } catch (err: any) {
      console.error("Image generation error:", err);
      setErrorMessage(err.message || "Failed to generate visual artwork. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadImage = () => {
    if (!generatedImage) return;
    const a = document.createElement("a");
    a.href = generatedImage;
    a.download = `soundforge_cover_${imageSize.toLowerCase()}_${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="rounded-3xl bg-zinc-950/90 border border-zinc-800 p-6 shadow-2xl backdrop-blur-md space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-800">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-purple-500 to-pink-600 text-white shadow-md shadow-purple-500/20">
            <ImageIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white flex items-center space-x-2">
              <span>Sound Effect Artwork & Cover Art Generator</span>
              <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 text-[10px] font-semibold">
                gemini-3-pro-image-preview
              </span>
            </h2>
            <p className="text-xs text-zinc-400">
              Generate album covers, YouTube/TikTok SFX thumbnails, and game asset visuals
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls Column (7 Cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Prompt Input */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              Artwork Visual Prompt
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe your soundscape or sound effect album visual in detail..."
              className="w-full px-4 py-3 rounded-2xl bg-zinc-900 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 transition-colors resize-none"
            />
          </div>

          {/* Quick Prompt Ideas */}
          <div>
            <span className="text-[11px] font-semibold text-zinc-400 block mb-1.5">
              Creative Visual Themes:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {promptSuggestions.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPrompt(s)}
                  className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] text-zinc-300 hover:text-white transition-colors text-left"
                >
                  {s.slice(0, 45)}...
                </button>
              ))}
            </div>
          </div>

          {/* Affordance: Resolution & Aspect Ratio Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800">
            {/* Image Size Affordance (1K, 2K, 4K) */}
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-2 flex items-center space-x-1.5">
                <Maximize2 className="w-3.5 h-3.5 text-purple-400" />
                <span>Image Resolution</span>
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(["1K", "2K", "4K"] as const).map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setImageSize(size)}
                    className={`py-2 rounded-xl text-xs font-bold transition-all ${
                      imageSize === size
                        ? "bg-purple-500 text-white shadow-md shadow-purple-500/20"
                        : "bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
              <span className="text-[10px] text-zinc-500 block mt-1">
                {imageSize === "1K" ? "Standard (1024px)" : imageSize === "2K" ? "High-Res (2048px)" : "Ultra Ultra-HD (4096px)"}
              </span>
            </div>

            {/* Aspect Ratio */}
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-2 flex items-center space-x-1.5">
                <Ratio className="w-3.5 h-3.5 text-purple-400" />
                <span>Aspect Ratio</span>
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {(["1:1", "16:9", "9:16", "4:3", "3:4"] as const).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setAspectRatio(ratio)}
                    className={`py-2 rounded-xl text-xs font-bold transition-all ${
                      aspectRatio === ratio
                        ? "bg-purple-500 text-white shadow-md shadow-purple-500/20"
                        : "bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
              <span className="text-[10px] text-zinc-500 block mt-1">
                {aspectRatio === "1:1" ? "Square (Pack Art)" : aspectRatio === "16:9" ? "YouTube Thumbnail" : "TikTok / Reels"}
              </span>
            </div>
          </div>

          {/* Error notice if any */}
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
              {errorMessage}
            </div>
          )}

          {/* Generate Button */}
          <button
            type="button"
            onClick={handleGenerate}
            disabled={!prompt.trim() || isGenerating}
            className="w-full flex items-center justify-center space-x-2 py-3.5 rounded-2xl bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-400 hover:to-pink-500 text-white font-bold text-sm shadow-lg shadow-purple-500/25 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
          >
            {isGenerating ? (
              <>
                <div className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                <span>Generating {imageSize} Artwork with Gemini...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate High-Quality Artwork ({imageSize})</span>
              </>
            )}
          </button>
        </div>

        {/* Visual Preview Column (5 Cols) */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 min-h-[340px]">
          {generatedImage ? (
            <div className="w-full space-y-3">
              <div className="relative rounded-2xl overflow-hidden border border-zinc-700/80 group">
                <img
                  src={generatedImage}
                  alt={prompt}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto object-cover max-h-[380px] rounded-xl"
                />
                <div className="absolute top-2 right-2 px-2 py-1 rounded-md bg-black/70 backdrop-blur-md text-[10px] font-mono text-purple-300 border border-purple-500/30">
                  {imageSize} • {aspectRatio}
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownloadImage}
                className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold border border-zinc-700 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download Artwork File (PNG)</span>
              </button>
            </div>
          ) : (
            <div className="text-center p-6 space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mx-auto">
                <ImageIcon className="w-7 h-7" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">No Artwork Generated Yet</h4>
                <p className="text-xs text-zinc-400 mt-1 max-w-xs">
                  Pick resolution (1K, 2K, 4K) & aspect ratio, then click Generate to create visual album art for your sound effect!
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
