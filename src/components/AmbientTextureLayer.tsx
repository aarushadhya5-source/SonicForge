import React, { useState } from "react";
import { Layers, Disc, CloudRain, CassetteTape, Radio, Wind, Flame, Sparkles, Volume2, Play } from "lucide-react";
import { AmbientTextureConfig, AmbientTextureType, SoundPreset } from "../types";
import { playPreset } from "../lib/audioEngine";

interface AmbientTextureLayerProps {
  texture: AmbientTextureConfig;
  onUpdateTexture: (texture: Partial<AmbientTextureConfig>) => void;
  currentPreset: SoundPreset;
}

export const AmbientTextureLayer: React.FC<AmbientTextureLayerProps> = ({
  texture,
  onUpdateTexture,
  currentPreset,
}) => {
  const [isSoloTesting, setIsSoloTesting] = useState(false);

  const textureTypes: {
    id: AmbientTextureType;
    label: string;
    description: string;
    icon: React.ReactNode;
    color: string;
  }[] = [
    {
      id: "none",
      label: "Clean / None",
      description: "Pure direct synthesized sound without ambient layer",
      icon: <Layers className="w-4 h-4" />,
      color: "zinc",
    },
    {
      id: "vinyl_crackle",
      label: "Vinyl Crackle",
      description: "Authentic dust pops, surface noise & 33 RPM hiss",
      icon: <Disc className="w-4 h-4" />,
      color: "amber",
    },
    {
      id: "rain_shimmer",
      label: "Rain Shimmer",
      description: "High frequency droplet flutter & atmospheric shower",
      icon: <CloudRain className="w-4 h-4" />,
      color: "cyan",
    },
    {
      id: "tape_hiss",
      label: "Tape Warble",
      description: "Vintage cassette tape hiss with analog pitch flutter",
      icon: <CassetteTape className="w-4 h-4" />,
      color: "emerald",
    },
    {
      id: "deep_rumble",
      label: "Deep Rumble",
      description: "Subterranean 40Hz sub-bass room pressure & tectonic air",
      icon: <Radio className="w-4 h-4" />,
      color: "indigo",
    },
    {
      id: "electric_hum",
      label: "Electric Hum",
      description: "60Hz / 120Hz transformer buzz and neon grounding",
      icon: <Sparkles className="w-4 h-4" />,
      color: "blue",
    },
    {
      id: "wind_breeze",
      label: "Wind Breeze",
      description: "Dynamic swept gusts and whistling air turbulence",
      icon: <Wind className="w-4 h-4" />,
      color: "teal",
    },
    {
      id: "fire_crackle",
      label: "Fire Crackle",
      description: "Wood embers popping and roaring hearth warmth",
      icon: <Flame className="w-4 h-4" />,
      color: "orange",
    },
  ];

  const handleSoloAudition = () => {
    setIsSoloTesting(true);
    // Create temporary solo texture preset
    const soloPreset: SoundPreset = {
      ...currentPreset,
      duration: Math.max(1.5, currentPreset.duration),
      masterGain: 1.0,
      waveform: "white_noise",
      envelope: { attack: 0.1, decay: 0.2, sustain: 0.8, release: 0.5 },
      ambientTexture: {
        ...texture,
        mix: 0.9,
      },
      distortion: { drive: 0, bitcrush: 0, sampleRateReduction: 0 },
      pitch: { ...currentPreset.pitch, pitchEnvelopeEnabled: false, baseFreq: 100 },
    };

    const playback = playPreset(soloPreset);
    setTimeout(() => {
      playback.stop();
      setIsSoloTesting(false);
    }, 1800);
  };

  return (
    <div className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-5 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">Layered Ambient Textures</h3>
            <p className="text-xs text-zinc-400">Add organic realism, analog warmth, vinyl dirt, and atmospheric depth</p>
          </div>
        </div>

        {texture.type !== "none" && (
          <button
            type="button"
            onClick={handleSoloAudition}
            disabled={isSoloTesting}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-medium border border-amber-500/40 transition-colors"
            title="Listen to ambient texture layer in isolation"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{isSoloTesting ? "Auditioning..." : "Solo Audition Texture"}</span>
          </button>
        )}
      </div>

      {/* Texture Type Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
        {textureTypes.map((item) => {
          const isSelected = texture.type === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onUpdateTexture({ type: item.id, mix: item.id === "none" ? 0 : Math.max(0.2, texture.mix) })}
              className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all relative overflow-hidden ${
                isSelected
                  ? "bg-amber-500/10 border-amber-500 text-white shadow-md shadow-amber-500/10"
                  : "bg-zinc-950/60 border-zinc-800/80 hover:bg-zinc-800/60 text-zinc-300"
              }`}
            >
              <div className="flex items-center justify-between w-full mb-1.5">
                <div className={`p-1.5 rounded-lg ${isSelected ? "bg-amber-500 text-zinc-950" : "bg-zinc-900 text-zinc-400"}`}>
                  {item.icon}
                </div>
                {isSelected && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                )}
              </div>
              <span className="text-xs font-semibold">{item.label}</span>
              <span className="text-[10px] text-zinc-400 line-clamp-2 mt-0.5 leading-tight">{item.description}</span>
            </button>
          );
        })}
      </div>

      {/* Layer Modulation Sliders if texture active */}
      {texture.type !== "none" && (
        <div className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800/80 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Texture Mix Level */}
            <div>
              <div className="flex justify-between text-xs mb-1.5 font-medium">
                <span className="text-zinc-300">Texture Layer Mix</span>
                <span className="font-mono text-amber-400 font-bold">{(texture.mix * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="1.0"
                step="0.02"
                value={texture.mix}
                onChange={(e) => onUpdateTexture({ mix: parseFloat(e.target.value) })}
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />
              <span className="text-[10px] text-zinc-500 block mt-1">Blend amount against primary synth</span>
            </div>

            {/* Filter Frequency */}
            <div>
              <div className="flex justify-between text-xs mb-1.5 font-medium">
                <span className="text-zinc-300">Texture Tone / Filter</span>
                <span className="font-mono text-amber-400 font-bold">{texture.filterFreq.toFixed(0)} Hz</span>
              </div>
              <input
                type="range"
                min="200"
                max="12000"
                step="50"
                value={texture.filterFreq}
                onChange={(e) => onUpdateTexture({ filterFreq: parseFloat(e.target.value) })}
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />
              <span className="text-[10px] text-zinc-500 block mt-1">Bandpass center frequency</span>
            </div>

            {/* Tape Warble / Crackle Density */}
            <div>
              <div className="flex justify-between text-xs mb-1.5 font-medium">
                <span className="text-zinc-300">Warble & Flutter</span>
                <span className="font-mono text-amber-400 font-bold">{((texture.warble || 0) * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="1.0"
                step="0.02"
                value={texture.warble || 0}
                onChange={(e) => onUpdateTexture({ warble: parseFloat(e.target.value) })}
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
              />
              <span className="text-[10px] text-zinc-500 block mt-1">Analog wow, flutter & burst rate</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
