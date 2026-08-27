import React, { useState } from "react";
import {
  Package,
  Play,
  Square,
  Trash2,
  Download,
  FolderArchive,
  Sparkles,
  Music,
  Check,
} from "lucide-react";
import { SavedSoundItem, SoundPreset } from "../types";
import { playPreset } from "../lib/audioEngine";
import { createSoundPackZip, triggerBrowserDownload } from "../lib/exportAudio";

interface SoundPackManagerProps {
  savedSounds: SavedSoundItem[];
  onLoadPreset: (preset: SoundPreset) => void;
  onDeleteSound: (id: string) => void;
  onClearAll: () => void;
}

export const SoundPackManager: React.FC<SoundPackManagerProps> = ({
  savedSounds,
  onLoadPreset,
  onDeleteSound,
  onClearAll,
}) => {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [currentPlayback, setCurrentPlayback] = useState<{ stop: () => void } | null>(null);
  const [isZipping, setIsZipping] = useState(false);
  const [packName, setPackName] = useState("My_Creator_SFX_Pack");

  const handlePlaySound = (item: SavedSoundItem) => {
    if (playingId === item.id && currentPlayback) {
      currentPlayback.stop();
      setPlayingId(null);
      setCurrentPlayback(null);
      return;
    }

    if (currentPlayback) {
      currentPlayback.stop();
    }

    const pb = playPreset(item.preset);
    setCurrentPlayback(pb);
    setPlayingId(item.id);

    setTimeout(() => {
      setPlayingId((curr) => (curr === item.id ? null : curr));
    }, (item.preset.duration + 0.3) * 1000);
  };

  const handleExportZip = async () => {
    if (savedSounds.length === 0 || isZipping) return;
    try {
      setIsZipping(true);
      const presets = savedSounds.map((s) => s.preset);
      const zipBlob = await createSoundPackZip(presets, packName);
      triggerBrowserDownload(zipBlob, `${packName}.zip`);
    } catch (err) {
      console.error("ZIP Export Error:", err);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="rounded-3xl bg-zinc-950/90 border border-zinc-800 p-6 shadow-2xl backdrop-blur-md space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white flex items-center space-x-2">
              <span>My Creator Sound Pack</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20 text-xs font-semibold">
                {savedSounds.length} {savedSounds.length === 1 ? "Sound" : "Sounds"}
              </span>
            </h2>
            <p className="text-xs text-zinc-400">
              Collect custom sound creations and export as a unified multi-format ZIP pack
            </p>
          </div>
        </div>

        {savedSounds.length > 0 && (
          <div className="flex items-center space-x-3">
            <input
              type="text"
              value={packName}
              onChange={(e) => setPackName(e.target.value.replace(/[^a-zA-Z0-9_-]/g, "_"))}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white font-mono focus:outline-none focus:border-amber-500"
              placeholder="Sound_Pack_Name"
            />

            <button
              type="button"
              onClick={handleExportZip}
              disabled={isZipping}
              className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-zinc-950 font-bold text-xs shadow-lg shadow-amber-500/20 active:scale-95 transition-all"
            >
              {isZipping ? (
                <>
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-zinc-950/20 border-t-zinc-950 animate-spin" />
                  <span>Packaging ZIP (WAV+MP3)...</span>
                </>
              ) : (
                <>
                  <FolderArchive className="w-4 h-4" />
                  <span>Export Sound Pack (ZIP)</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Sound List or Empty State */}
      {savedSounds.length === 0 ? (
        <div className="text-center py-12 px-4 border border-dashed border-zinc-800 rounded-2xl bg-zinc-900/30 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-zinc-800/80 text-zinc-400 flex items-center justify-center mx-auto">
            <Music className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-semibold text-white">Your Sound Pack is Empty</h4>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto">
            Design sound effects in the Synthesizer or ask SonicForge AI, then click <b>Export &gt; Save to Sound Pack</b> to store them here!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {savedSounds.map((item, index) => {
            const isPlaying = playingId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between p-4 rounded-2xl bg-zinc-900/80 border border-zinc-800/80 hover:border-zinc-700 transition-all space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                      Track #{String(index + 1).padStart(2, "0")}
                    </span>
                    <h4 className="text-sm font-bold text-white line-clamp-1">
                      {item.preset.name}
                    </h4>
                    <span className="text-[11px] text-amber-400/90 font-medium">
                      {item.preset.category}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteSound(item.id)}
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    title="Remove from pack"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs text-zinc-400 font-mono py-1 border-y border-zinc-800/60">
                  <span>{item.preset.duration.toFixed(2)}s</span>
                  <span className="capitalize">{item.preset.waveform.replace("_", " ")}</span>
                  <span>{item.preset.ambientTexture.type !== "none" ? "Layered" : "Clean"}</span>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => handlePlaySound(item)}
                    className={`flex-1 flex items-center justify-center space-x-1.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      isPlaying
                        ? "bg-rose-500 text-white"
                        : "bg-zinc-800 hover:bg-zinc-700 text-white"
                    }`}
                  >
                    {isPlaying ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Audition</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onLoadPreset(item.preset)}
                    className="px-3 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-xs font-semibold transition-colors"
                  >
                    Load in Editor
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
