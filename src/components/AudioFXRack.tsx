import React from "react";
import {
  SlidersHorizontal,
  Waves,
  Filter,
  Zap,
  RotateCcw,
  Sparkles,
  VolumeX,
} from "lucide-react";
import {
  SoundPreset,
  WaveformType,
  FilterType,
  FMConfig,
  FilterConfig,
  DistortionConfig,
  ReverbConfig,
  DelayConfig,
} from "../types";

interface AudioFXRackProps {
  preset: SoundPreset;
  onUpdatePreset: (updates: Partial<SoundPreset>) => void;
}

export const AudioFXRack: React.FC<AudioFXRackProps> = ({
  preset,
  onUpdatePreset,
}) => {
  const waveforms: { id: WaveformType; label: string; icon: string }[] = [
    { id: "sine", label: "Sine", icon: "∿" },
    { id: "triangle", label: "Triangle", icon: "△" },
    { id: "sawtooth", label: "Sawtooth", icon: "⩘" },
    { id: "square", label: "Square", icon: "⎍" },
    { id: "white_noise", label: "White Noise", icon: "::" },
    { id: "pink_noise", label: "Pink Noise", icon: "░░" },
    { id: "brown_noise", label: "Sub Noise", icon: "▓▓" },
    { id: "metal_fm", label: "Metallic FM", icon: "⚡" },
  ];

  const filterTypes: { id: FilterType; label: string }[] = [
    { id: "lowpass", label: "Lowpass" },
    { id: "highpass", label: "Highpass" },
    { id: "bandpass", label: "Bandpass" },
    { id: "notch", label: "Notch" },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Core Generator Waveform & FM Synthesis */}
      <div className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-5 shadow-lg">
        <div className="flex items-center space-x-2.5 mb-4">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Waves className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">Oscillator & FM Synthesis Core</h3>
            <p className="text-xs text-zinc-400">Primary acoustic generator timbre, waveforms, and metallic harmonics</p>
          </div>
        </div>

        {/* Waveform Selector */}
        <div className="mb-4">
          <span className="text-xs text-zinc-400 mb-2 block font-medium">Waveform Archetype</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {waveforms.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => onUpdatePreset({ waveform: w.id })}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  preset.waveform === w.id
                    ? "bg-emerald-500 text-zinc-950 border-emerald-400 font-bold shadow-md shadow-emerald-500/20"
                    : "bg-zinc-950/60 hover:bg-zinc-800 text-zinc-300 border-zinc-800"
                }`}
              >
                <span>{w.label}</span>
                <span className="text-sm font-mono opacity-80">{w.icon}</span>
              </button>
            ))}
          </div>
        </div>

        {/* FM Synthesis Settings */}
        <div className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-semibold text-zinc-200">FM Frequency Modulation</span>
            </div>
            <label className="flex items-center space-x-2 cursor-pointer text-xs text-zinc-300">
              <span>Enable FM</span>
              <input
                type="checkbox"
                checked={preset.fm.enabled || preset.waveform === "metal_fm"}
                onChange={(e) =>
                  onUpdatePreset({
                    fm: { ...preset.fm, enabled: e.target.checked },
                  })
                }
                className="w-4 h-4 rounded border-zinc-700 bg-zinc-800 text-emerald-500 focus:ring-emerald-500"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-400">Modulator Ratio</span>
                <span className="font-mono text-emerald-400">{preset.fm.ratio.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.25"
                max="12"
                step="0.25"
                value={preset.fm.ratio}
                onChange={(e) =>
                  onUpdatePreset({
                    fm: { ...preset.fm, ratio: parseFloat(e.target.value) },
                  })
                }
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-400">Modulation Depth</span>
                <span className="font-mono text-emerald-400">{preset.fm.depth.toFixed(0)} Hz</span>
              </div>
              <input
                type="range"
                min="0"
                max="1500"
                step="20"
                value={preset.fm.depth}
                onChange={(e) =>
                  onUpdatePreset({
                    fm: { ...preset.fm, depth: parseFloat(e.target.value) },
                  })
                }
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. State-Variable Filter & Distortion Rack */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Filter Section */}
        <div className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-5 shadow-lg">
          <div className="flex items-center space-x-2.5 mb-3">
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
              <Filter className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Dynamic Tone Filter</h3>
              <p className="text-xs text-zinc-400">Frequency sculpting & resonance</p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 mb-4 p-1 rounded-xl bg-zinc-950 border border-zinc-800">
            {filterTypes.map((ft) => (
              <button
                key={ft.id}
                type="button"
                onClick={() =>
                  onUpdatePreset({
                    filter: { ...preset.filter, type: ft.id },
                  })
                }
                className={`flex-1 py-1 rounded-lg text-xs font-medium transition-colors ${
                  preset.filter.type === ft.id
                    ? "bg-sky-500 text-zinc-950 font-bold"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {ft.label}
              </button>
            ))}
          </div>

          <div className="space-y-3.5">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-400">Cutoff Frequency</span>
                <span className="font-mono text-sky-400">{preset.filter.cutoff.toFixed(0)} Hz</span>
              </div>
              <input
                type="range"
                min="50"
                max="18000"
                step="50"
                value={preset.filter.cutoff}
                onChange={(e) =>
                  onUpdatePreset({
                    filter: { ...preset.filter, cutoff: parseFloat(e.target.value) },
                  })
                }
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-400">Resonance (Q)</span>
                <span className="font-mono text-sky-400">{preset.filter.resonance.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="15"
                step="0.1"
                value={preset.filter.resonance}
                onChange={(e) =>
                  onUpdatePreset({
                    filter: { ...preset.filter, resonance: parseFloat(e.target.value) },
                  })
                }
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-400">Filter Envelope Sweep</span>
                <span className="font-mono text-sky-400">
                  {preset.filter.envelopeAmount > 0 ? `+${preset.filter.envelopeAmount}` : preset.filter.envelopeAmount} Hz
                </span>
              </div>
              <input
                type="range"
                min="-6000"
                max="6000"
                step="100"
                value={preset.filter.envelopeAmount}
                onChange={(e) =>
                  onUpdatePreset({
                    filter: { ...preset.filter, envelopeAmount: parseFloat(e.target.value) },
                  })
                }
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
              />
            </div>
          </div>
        </div>

        {/* Distortion & Bitcrusher */}
        <div className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-5 shadow-lg">
          <div className="flex items-center space-x-2.5 mb-3">
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Saturation & Bitcrusher</h3>
              <p className="text-xs text-zinc-400">Overdrive warmth, grit, and retro lo-fi crush</p>
            </div>
          </div>

          <div className="space-y-4 pt-2">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-400">Overdrive / Drive</span>
                <span className="font-mono text-rose-400">{(preset.distortion.drive * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={preset.distortion.drive}
                onChange={(e) =>
                  onUpdatePreset({
                    distortion: { ...preset.distortion, drive: parseFloat(e.target.value) },
                  })
                }
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-rose-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-400">Bitcrush (Digital Quantize)</span>
                <span className="font-mono text-rose-400">{(preset.distortion.bitcrush * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={preset.distortion.bitcrush}
                onChange={(e) =>
                  onUpdatePreset({
                    distortion: { ...preset.distortion, bitcrush: parseFloat(e.target.value) },
                  })
                }
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-rose-400"
              />
            </div>

            {/* Master Gain / Stereo Pan */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-800">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Master Level</span>
                  <span className="font-mono text-white">{(preset.masterGain * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1.5"
                  step="0.05"
                  value={preset.masterGain}
                  onChange={(e) => onUpdatePreset({ masterGain: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-white"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Stereo Pan</span>
                  <span className="font-mono text-white">
                    {preset.stereoPan === 0 ? "Center" : preset.stereoPan! > 0 ? `R ${Math.round(preset.stereoPan! * 100)}` : `L ${Math.round(Math.abs(preset.stereoPan!) * 100)}`}
                  </span>
                </div>
                <input
                  type="range"
                  min="-1"
                  max="1"
                  step="0.05"
                  value={preset.stereoPan || 0}
                  onChange={(e) => onUpdatePreset({ stereoPan: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-white"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Space Rack: Stereo Reverb & Echo Delay */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Reverb */}
        <div className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-semibold text-white">Algorithmic Stereo Reverb</span>
            </div>
            <input
              type="checkbox"
              checked={preset.reverb.enabled}
              onChange={(e) =>
                onUpdatePreset({
                  reverb: { ...preset.reverb, enabled: e.target.checked },
                })
              }
              className="w-4 h-4 rounded border-zinc-700 bg-zinc-800 text-indigo-500 focus:ring-indigo-500"
            />
          </div>

          <div className="space-y-3.5">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-400">Reverb Wet Mix</span>
                <span className="font-mono text-indigo-400">{(preset.reverb.mix * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={preset.reverb.mix}
                onChange={(e) =>
                  onUpdatePreset({
                    reverb: { ...preset.reverb, mix: parseFloat(e.target.value) },
                  })
                }
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-400">Room Size / Decay</span>
                <span className="font-mono text-indigo-400">{preset.reverb.decay.toFixed(1)}s</span>
              </div>
              <input
                type="range"
                min="0.2"
                max="6.0"
                step="0.1"
                value={preset.reverb.decay}
                onChange={(e) =>
                  onUpdatePreset({
                    reverb: { ...preset.reverb, decay: parseFloat(e.target.value) },
                  })
                }
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-400"
              />
            </div>
          </div>
        </div>

        {/* Delay */}
        <div className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-semibold text-white">Ping-Pong Stereo Delay</span>
            </div>
            <input
              type="checkbox"
              checked={preset.delay.enabled}
              onChange={(e) =>
                onUpdatePreset({
                  delay: { ...preset.delay, enabled: e.target.checked },
                })
              }
              className="w-4 h-4 rounded border-zinc-700 bg-zinc-800 text-teal-500 focus:ring-teal-500"
            />
          </div>

          <div className="space-y-3.5">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-400">Delay Mix</span>
                <span className="font-mono text-teal-400">{(preset.delay.mix * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={preset.delay.mix}
                onChange={(e) =>
                  onUpdatePreset({
                    delay: { ...preset.delay, mix: parseFloat(e.target.value) },
                  })
                }
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-teal-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Time</span>
                  <span className="font-mono text-teal-400">{(preset.delay.time * 1000).toFixed(0)}ms</span>
                </div>
                <input
                  type="range"
                  min="0.02"
                  max="1.0"
                  step="0.01"
                  value={preset.delay.time}
                  onChange={(e) =>
                    onUpdatePreset({
                      delay: { ...preset.delay, time: parseFloat(e.target.value) },
                    })
                  }
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-teal-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Feedback</span>
                  <span className="font-mono text-teal-400">{(preset.delay.feedback * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="0.9"
                  step="0.02"
                  value={preset.delay.feedback}
                  onChange={(e) =>
                    onUpdatePreset({
                      delay: { ...preset.delay, feedback: parseFloat(e.target.value) },
                    })
                  }
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-teal-400"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
