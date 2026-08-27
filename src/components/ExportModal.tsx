import React, { useState } from "react";
import {
  Download,
  FileAudio,
  Check,
  Package,
  Layers,
  Sparkles,
  X,
  Copy,
} from "lucide-react";
import { ExportFormat, ExportSettings, SoundPreset } from "../types";
import { exportSoundPreset, triggerBrowserDownload } from "../lib/exportAudio";

interface ExportModalProps {
  preset: SoundPreset;
  isOpen: boolean;
  onClose: () => void;
  onSaveToSoundPack?: (preset: SoundPreset, wavBlob: Blob, mp3Blob: Blob) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  preset,
  isOpen,
  onClose,
  onSaveToSoundPack,
}) => {
  const [fileName, setFileName] = useState(
    preset.name.toLowerCase().replace(/[^a-z0-9-_]/g, "_")
  );
  const [format, setFormat] = useState<ExportFormat>("wav_24");
  const [sampleRate, setSampleRate] = useState<44100 | 48000>(48000);
  const [channels, setChannels] = useState<1 | 2>(2);
  const [normalize, setNormalize] = useState(true);

  const [isExporting, setIsExporting] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen) return null;

  const formats: {
    id: ExportFormat;
    label: string;
    ext: "WAV" | "MP3";
    desc: string;
    badge: string;
  }[] = [
    {
      id: "wav_24",
      label: "WAV 24-bit (Studio Master)",
      ext: "WAV",
      desc: "Uncompressed lossless PCM - Industry standard for Video Editing, Unreal Engine, Unity, & DAWs",
      badge: "Recommended",
    },
    {
      id: "wav_16",
      label: "WAV 16-bit (CD Quality)",
      ext: "WAV",
      desc: "Universal standard compatible with legacy editors and quick playback",
      badge: "Standard",
    },
    {
      id: "wav_32f",
      label: "WAV 32-bit Float",
      ext: "WAV",
      desc: "Maximum dynamic range with infinite headroom for professional sound re-mixing",
      badge: "Pro",
    },
    {
      id: "mp3_320",
      label: "MP3 320 kbps (High Definition)",
      ext: "MP3",
      desc: "Broadcast-quality compressed audio for YouTube, TikTok, Podcasts & Web embeds",
      badge: "Popular",
    },
    {
      id: "mp3_192",
      label: "MP3 192 kbps (Standard)",
      ext: "MP3",
      desc: "Balanced compression for fast web loading and lightweight apps",
      badge: "Fast",
    },
    {
      id: "mp3_128",
      label: "MP3 128 kbps (Lightweight)",
      ext: "MP3",
      desc: "Ultra-compact file size for mobile notifications and Discord soundboards",
      badge: "Compact",
    },
  ];

  const handleExportAndDownload = async () => {
    try {
      setIsExporting(true);
      const settings: ExportSettings = {
        format,
        sampleRate,
        channels,
        normalize,
        fileName: fileName || preset.name,
      };

      const result = await exportSoundPreset(preset, settings);
      triggerBrowserDownload(result.blob, result.fileName);

      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    } catch (err) {
      console.error("Export Error:", err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveToSoundPack = async () => {
    try {
      setIsExporting(true);
      // Generate both WAV and MP3 blobs for the user's pack
      const wavResult = await exportSoundPreset(preset, {
        format: "wav_24",
        sampleRate: 48000,
        channels: 2,
        normalize: true,
        fileName,
      });

      const mp3Result = await exportSoundPreset(preset, {
        format: "mp3_320",
        sampleRate: 48000,
        channels: 2,
        normalize: true,
        fileName,
      });

      if (onSaveToSoundPack) {
        onSaveToSoundPack(preset, wavResult.blob, mp3Result.blob);
      }

      setDownloadSuccess(true);
      setTimeout(() => {
        setDownloadSuccess(false);
        onClose();
      }, 1200);
    } catch (err) {
      console.error("Pack save error:", err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl rounded-3xl bg-zinc-950 border border-zinc-800 p-6 shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800/80 mb-5">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-2xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <FileAudio className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Export Sound Effect</h2>
              <p className="text-xs text-zinc-400">
                100% Free & Royalty-Free for YouTube, Games, TikTok, & Commercial Projects
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* File Name Field */}
        <div className="mb-5">
          <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
            File Name
          </label>
          <div className="flex items-center rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2">
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className="w-full bg-transparent text-sm text-white focus:outline-none font-mono"
              placeholder="my_sound_effect"
            />
            <span className="text-xs font-mono text-zinc-500 ml-2">
              .{format.startsWith("wav") ? "wav" : "mp3"}
            </span>
          </div>
        </div>

        {/* Format Selector Grid */}
        <div className="mb-5">
          <label className="block text-xs font-semibold text-zinc-300 mb-2">
            Export Format & Quality
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {formats.map((f) => {
              const isSelected = format === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFormat(f.id)}
                  className={`flex flex-col p-3 rounded-2xl border text-left transition-all relative ${
                    isSelected
                      ? "bg-cyan-500/10 border-cyan-500 text-white shadow-md shadow-cyan-500/10"
                      : "bg-zinc-900/60 border-zinc-800/80 hover:bg-zinc-800/60 text-zinc-300"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white flex items-center space-x-1.5">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                          f.ext === "WAV"
                            ? "bg-sky-500/20 text-sky-400 border border-sky-500/30"
                            : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                        }`}
                      >
                        {f.ext}
                      </span>
                      <span>{f.label}</span>
                    </span>
                    {isSelected && (
                      <span className="p-0.5 rounded-full bg-cyan-500 text-zinc-950">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">
                    {f.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Audio Engineering Configuration */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 mb-6">
          {/* Sample Rate */}
          <div>
            <label className="block text-[11px] font-medium text-zinc-400 mb-1">
              Sample Rate
            </label>
            <select
              value={sampleRate}
              onChange={(e) => setSampleRate(parseInt(e.target.value, 10) as 44100 | 48000)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 font-mono focus:outline-none"
            >
              <option value={48000}>48.0 kHz (Video / Gaming standard)</option>
              <option value={44100}>44.1 kHz (CD / Streaming audio)</option>
            </select>
          </div>

          {/* Channels */}
          <div>
            <label className="block text-[11px] font-medium text-zinc-400 mb-1">
              Channels
            </label>
            <select
              value={channels}
              onChange={(e) => setChannels(parseInt(e.target.value, 10) as 1 | 2)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 font-mono focus:outline-none"
            >
              <option value={2}>Stereo (2 Channels)</option>
              <option value={1}>Mono (1 Channel)</option>
            </select>
          </div>

          {/* Normalization */}
          <div>
            <label className="block text-[11px] font-medium text-zinc-400 mb-1">
              Loudness Optimization
            </label>
            <label className="flex items-center space-x-2 px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={normalize}
                onChange={(e) => setNormalize(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-zinc-700 bg-zinc-900 text-cyan-500 focus:ring-cyan-500"
              />
              <span>Normalize (-0.1 dB Peak)</span>
            </label>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={handleSaveToSoundPack}
            disabled={isExporting}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-sm font-semibold border border-zinc-700 transition-colors"
          >
            <Package className="w-4 h-4 text-amber-400" />
            <span>Save to Sound Pack</span>
          </button>

          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-zinc-400 hover:text-white text-sm transition-colors"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleExportAndDownload}
              disabled={isExporting}
              className="flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-sm shadow-lg shadow-cyan-500/25 active:scale-95 transition-all"
            >
              {isExporting ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                  <span>Rendering Audio...</span>
                </>
              ) : downloadSuccess ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Downloaded!</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Download {format.startsWith("wav") ? "WAV" : "MP3"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
