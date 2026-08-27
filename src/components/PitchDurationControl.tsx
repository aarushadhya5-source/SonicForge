import React from "react";
import { Music, Clock, Sliders, Zap, ArrowDownUp, TrendingUp } from "lucide-react";
import { PitchConfig, EnvelopeConfig, PitchCurveType } from "../types";

interface PitchDurationControlProps {
  pitch: PitchConfig;
  envelope: EnvelopeConfig;
  duration: number;
  onUpdatePitch: (pitch: Partial<PitchConfig>) => void;
  onUpdateEnvelope: (envelope: Partial<EnvelopeConfig>) => void;
  onUpdateDuration: (duration: number) => void;
}

export const PitchDurationControl: React.FC<PitchDurationControlProps> = ({
  pitch,
  envelope,
  duration,
  onUpdatePitch,
  onUpdateEnvelope,
  onUpdateDuration,
}) => {
  const pitchCurves: { id: PitchCurveType; label: string; desc: string }[] = [
    { id: "linear", label: "Linear", desc: "Constant pitch glide" },
    { id: "exponential", label: "Exponential", desc: "Punchy downward laser drop" },
    { id: "s_curve", label: "S-Curve", desc: "Smooth organic transition" },
    { id: "wobble", label: "Wobble", desc: "Warble vibrato pitch slide" },
    { id: "jump", label: "8-Bit Jump", desc: "Discrete retro arpeggio steps" },
    { id: "reverse_exponential", label: "Reverse Exp", desc: "Rising tension whoosh" },
  ];

  const quickDurations = [0.1, 0.25, 0.5, 1.0, 2.0, 4.0, 8.0];

  return (
    <div className="space-y-6">
      {/* 1. Pitch & Frequency Personalization */}
      <div className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-5 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Music className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Pitch & Frequency Modulation</h3>
              <p className="text-xs text-zinc-400">Tuning, semitone transposition, and pitch envelopes</p>
            </div>
          </div>

          <label className="flex items-center space-x-2 cursor-pointer text-xs font-medium text-zinc-300">
            <span>Pitch Sweep Envelope</span>
            <input
              type="checkbox"
              checked={pitch.pitchEnvelopeEnabled}
              onChange={(e) => onUpdatePitch({ pitchEnvelopeEnabled: e.target.checked })}
              className="w-4 h-4 rounded border-zinc-700 bg-zinc-800 text-cyan-500 focus:ring-cyan-500"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Base Frequency */}
          <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
            <div className="flex justify-between items-center text-xs mb-1.5">
              <span className="text-zinc-400">Base Pitch</span>
              <span className="font-mono text-cyan-400 font-semibold">{pitch.baseFreq.toFixed(1)} Hz</span>
            </div>
            <input
              type="range"
              min="20"
              max="3500"
              step="1"
              value={pitch.baseFreq}
              onChange={(e) => onUpdatePitch({ baseFreq: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
            <div className="flex justify-between text-[10px] text-zinc-500 mt-1 font-mono">
              <span>20 Hz (Sub)</span>
              <span>440 Hz (A4)</span>
              <span>3.5 kHz (High)</span>
            </div>
          </div>

          {/* Semitone Transpose */}
          <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
            <div className="flex justify-between items-center text-xs mb-1.5">
              <span className="text-zinc-400">Transpose (Semitones)</span>
              <span className="font-mono text-cyan-400 font-semibold">
                {pitch.semitones > 0 ? `+${pitch.semitones}` : pitch.semitones} st
              </span>
            </div>
            <input
              type="range"
              min="-24"
              max="24"
              step="1"
              value={pitch.semitones}
              onChange={(e) => onUpdatePitch({ semitones: parseInt(e.target.value, 10) })}
              className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
            <div className="flex justify-between text-[10px] text-zinc-500 mt-1 font-mono">
              <span>-2 Octaves</span>
              <span>0</span>
              <span>+2 Octaves</span>
            </div>
          </div>

          {/* Fine Tuning (Cents) */}
          <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
            <div className="flex justify-between items-center text-xs mb-1.5">
              <span className="text-zinc-400">Fine Tune</span>
              <span className="font-mono text-cyan-400 font-semibold">
                {pitch.fineCents > 0 ? `+${pitch.fineCents}` : pitch.fineCents} cents
              </span>
            </div>
            <input
              type="range"
              min="-100"
              max="100"
              step="1"
              value={pitch.fineCents}
              onChange={(e) => onUpdatePitch({ fineCents: parseInt(e.target.value, 10) })}
              className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
            <div className="flex justify-between text-[10px] text-zinc-500 mt-1 font-mono">
              <span>-100</span>
              <span>0</span>
              <span>+100</span>
            </div>
          </div>
        </div>

        {/* Pitch Sweep Configuration if enabled */}
        {pitch.pitchEnvelopeEnabled && (
          <div className="mt-4 p-4 rounded-xl bg-cyan-950/20 border border-cyan-900/40 space-y-4">
            <div className="flex items-center space-x-2 text-xs font-semibold text-cyan-300">
              <TrendingUp className="w-4 h-4" />
              <span>Pitch Glide & Envelope Trajectory</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Start Frequency */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Glide Start Freq</span>
                  <span className="font-mono text-cyan-300">{pitch.startFreq.toFixed(0)} Hz</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="4000"
                  step="5"
                  value={pitch.startFreq}
                  onChange={(e) => onUpdatePitch({ startFreq: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>

              {/* End Frequency */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Glide End Freq</span>
                  <span className="font-mono text-cyan-300">{pitch.endFreq.toFixed(0)} Hz</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="4000"
                  step="5"
                  value={pitch.endFreq}
                  onChange={(e) => onUpdatePitch({ endFreq: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>
            </div>

            {/* Pitch Curve Selector */}
            <div>
              <span className="text-xs text-zinc-400 mb-1.5 block">Trajectory Curve Shape</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                {pitchCurves.map((curve) => (
                  <button
                    key={curve.id}
                    type="button"
                    onClick={() => onUpdatePitch({ pitchCurve: curve.id })}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium text-center transition-all ${
                      pitch.pitchCurve === curve.id
                        ? "bg-cyan-500 text-zinc-950 font-bold shadow-md shadow-cyan-500/20"
                        : "bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800"
                    }`}
                    title={curve.desc}
                  >
                    {curve.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Vibrato LFO */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-cyan-900/30">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Vibrato Speed</span>
                  <span className="font-mono text-cyan-300">{pitch.vibratoRate.toFixed(1)} Hz</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="25"
                  step="0.5"
                  value={pitch.vibratoRate}
                  onChange={(e) => onUpdatePitch({ vibratoRate: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Vibrato Depth</span>
                  <span className="font-mono text-cyan-300">{pitch.vibratoDepth.toFixed(0)} Hz</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="250"
                  step="2"
                  value={pitch.vibratoDepth}
                  onChange={(e) => onUpdatePitch({ vibratoDepth: parseFloat(e.target.value) })}
                  className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. Duration & ADSR Envelope Personalization */}
      <div className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-5 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/20">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">Duration & Amplitude Envelope (ADSR)</h3>
              <p className="text-xs text-zinc-400">Sound length and attack, decay, sustain, release timings</p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full bg-violet-500/20 text-violet-300 font-mono text-xs font-bold border border-violet-500/30">
            {duration.toFixed(2)}s Total
          </span>
        </div>

        {/* Master Duration Slider with Quick Presets */}
        <div className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800/80 mb-4">
          <div className="flex justify-between items-center text-xs mb-2">
            <span className="text-zinc-300 font-medium">Overall Sound Duration</span>
            <span className="font-mono text-violet-400 font-bold text-sm">{duration.toFixed(2)} seconds</span>
          </div>
          <input
            type="range"
            min="0.05"
            max="12.0"
            step="0.05"
            value={duration}
            onChange={(e) => onUpdateDuration(parseFloat(e.target.value))}
            className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-violet-400"
          />

          {/* Quick presets */}
          <div className="flex items-center space-x-1.5 mt-3 overflow-x-auto pb-1">
            <span className="text-[11px] text-zinc-500 mr-1">Quick:</span>
            {quickDurations.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onUpdateDuration(d)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-mono transition-colors ${
                  Math.abs(duration - d) < 0.04
                    ? "bg-violet-500 text-white font-bold"
                    : "bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                }`}
              >
                {d}s
              </button>
            ))}
          </div>
        </div>

        {/* 4 ADSR Sliders */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Attack */}
          <div className="p-3 rounded-xl bg-zinc-950/40 border border-zinc-800/60">
            <div className="flex justify-between text-xs mb-1 font-medium">
              <span className="text-zinc-400">Attack</span>
              <span className="font-mono text-violet-300">{(envelope.attack * 1000).toFixed(0)} ms</span>
            </div>
            <input
              type="range"
              min="0.001"
              max="1.5"
              step="0.005"
              value={envelope.attack}
              onChange={(e) => onUpdateEnvelope({ attack: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-violet-400"
            />
            <span className="text-[10px] text-zinc-500 block mt-1">Initial strike</span>
          </div>

          {/* Decay */}
          <div className="p-3 rounded-xl bg-zinc-950/40 border border-zinc-800/60">
            <div className="flex justify-between text-xs mb-1 font-medium">
              <span className="text-zinc-400">Decay</span>
              <span className="font-mono text-violet-300">{(envelope.decay * 1000).toFixed(0)} ms</span>
            </div>
            <input
              type="range"
              min="0.01"
              max="2.5"
              step="0.01"
              value={envelope.decay}
              onChange={(e) => onUpdateEnvelope({ decay: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-violet-400"
            />
            <span className="text-[10px] text-zinc-500 block mt-1">Fade to sustain</span>
          </div>

          {/* Sustain */}
          <div className="p-3 rounded-xl bg-zinc-950/40 border border-zinc-800/60">
            <div className="flex justify-between text-xs mb-1 font-medium">
              <span className="text-zinc-400">Sustain</span>
              <span className="font-mono text-violet-300">{(envelope.sustain * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min="0.0"
              max="1.0"
              step="0.02"
              value={envelope.sustain}
              onChange={(e) => onUpdateEnvelope({ sustain: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-violet-400"
            />
            <span className="text-[10px] text-zinc-500 block mt-1">Body volume</span>
          </div>

          {/* Release */}
          <div className="p-3 rounded-xl bg-zinc-950/40 border border-zinc-800/60">
            <div className="flex justify-between text-xs mb-1 font-medium">
              <span className="text-zinc-400">Release</span>
              <span className="font-mono text-violet-300">{(envelope.release * 1000).toFixed(0)} ms</span>
            </div>
            <input
              type="range"
              min="0.01"
              max="3.0"
              step="0.02"
              value={envelope.release}
              onChange={(e) => onUpdateEnvelope({ release: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-violet-400"
            />
            <span className="text-[10px] text-zinc-500 block mt-1">Tail fadeout</span>
          </div>
        </div>
      </div>
    </div>
  );
};
