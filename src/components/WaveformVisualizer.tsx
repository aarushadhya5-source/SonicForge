import React, { useEffect, useRef, useState } from "react";
import { Play, Square, Volume2, Sparkles, Activity } from "lucide-react";
import { SoundPreset } from "../types";

interface WaveformVisualizerProps {
  preset: SoundPreset;
  isPlaying: boolean;
  onPlay: () => void;
  onStop: () => void;
  analyser?: AnalyserNode | null;
}

export const WaveformVisualizer: React.FC<WaveformVisualizerProps> = ({
  preset,
  isPlaying,
  onPlay,
  onStop,
  analyser,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visualMode, setVisualMode] = useState<"oscilloscope" | "spectrum" | "envelope">("oscilloscope");
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = canvas.parentElement?.clientWidth || 600);
    let height = (canvas.height = 140);

    const handleResize = () => {
      if (canvas && canvas.parentElement) {
        width = canvas.width = canvas.parentElement.clientWidth;
        height = canvas.height = 140;
      }
    };

    window.addEventListener("resize", handleResize);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Background grid
      ctx.strokeStyle = "#27272a"; // zinc-800
      ctx.lineWidth = 1;
      ctx.beginPath();
      // Center line
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      // Vertical grid lines
      for (let x = 0; x < width; x += 40) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      ctx.stroke();

      if (isPlaying && analyser) {
        if (visualMode === "spectrum") {
          // Frequency Bar Spectrum
          const bufferLength = analyser.frequencyBinCount;
          const dataArray = new Uint8Array(bufferLength);
          analyser.getByteFrequencyData(dataArray);

          const barWidth = (width / bufferLength) * 2.5;
          let x = 0;

          for (let i = 0; i < bufferLength; i++) {
            const barHeight = (dataArray[i] / 255) * height;
            // Gradient fill
            const gradient = ctx.createLinearGradient(0, height, 0, height - barHeight);
            gradient.addColorStop(0, "#06b6d4"); // cyan-500
            gradient.addColorStop(0.5, "#3b82f6"); // blue-500
            gradient.addColorStop(1, "#8b5cf6"); // violet-500

            ctx.fillStyle = gradient;
            ctx.fillRect(x, height - barHeight, Math.max(1, barWidth - 1), barHeight);
            x += barWidth;
            if (x > width) break;
          }
        } else {
          // Live Oscilloscope Waveform
          const bufferLength = analyser.fftSize;
          const dataArray = new Uint8Array(bufferLength);
          analyser.getByteTimeDomainData(dataArray);

          ctx.lineWidth = 2.5;
          ctx.strokeStyle = "#38bdf8"; // sky-400
          ctx.shadowBlur = 10;
          ctx.shadowColor = "#0284c7";
          ctx.beginPath();

          const sliceWidth = (width * 1.0) / bufferLength;
          let x = 0;

          for (let i = 0; i < bufferLength; i++) {
            const v = dataArray[i] / 128.0;
            const y = (v * height) / 2;

            if (i === 0) {
              ctx.moveTo(x, y);
            } else {
              ctx.lineTo(x, y);
            }
            x += sliceWidth;
          }

          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      } else if (visualMode === "envelope") {
        // Draw Static ADSR + Pitch Preview Curve
        const totalDuration = Math.max(0.05, preset.duration);
        const { attack, decay, sustain, release } = preset.envelope;
        const totalTime = attack + decay + release + 0.1;

        ctx.strokeStyle = "#a855f7"; // purple-500
        ctx.lineWidth = 2.5;
        ctx.beginPath();

        const x0 = 10;
        const y0 = height - 15;
        const xAttack = x0 + (attack / totalTime) * (width - 30);
        const yPeak = 20;
        const xDecay = xAttack + (decay / totalTime) * (width - 30);
        const ySustain = height - 15 - sustain * (height - 35);
        const xReleaseStart = Math.max(xDecay, x0 + (totalDuration / totalTime) * (width - 30) * 0.7);
        const xEnd = Math.min(width - 10, xReleaseStart + (release / totalTime) * (width - 30));

        ctx.moveTo(x0, y0);
        ctx.lineTo(xAttack, yPeak);
        ctx.lineTo(xDecay, ySustain);
        ctx.lineTo(xReleaseStart, ySustain);
        ctx.lineTo(xEnd, y0);
        ctx.stroke();

        // Fill under envelope
        ctx.lineTo(x0, y0);
        ctx.fillStyle = "rgba(168, 85, 247, 0.12)";
        ctx.fill();

        // Key Points
        const points = [
          { x: xAttack, y: yPeak, label: "Attack" },
          { x: xDecay, y: ySustain, label: "Decay" },
          { x: xReleaseStart, y: ySustain, label: "Sustain" },
          { x: xEnd, y: y0, label: "Release" },
        ];

        points.forEach((p) => {
          ctx.fillStyle = "#ec4899";
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
          ctx.fill();
        });
      } else {
        // Idle Simulated Waveform based on selected preset waveform & pitch
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#71717a"; // zinc-500
        ctx.beginPath();

        const cycles = 6;
        for (let x = 0; x < width; x++) {
          const t = x / width;
          let val = 0;

          if (preset.waveform === "sine") {
            val = Math.sin(t * cycles * Math.PI * 2);
          } else if (preset.waveform === "sawtooth") {
            val = (t * cycles) % 1 > 0.5 ? 1 - 2 * ((t * cycles) % 1) : 2 * ((t * cycles) % 1);
          } else if (preset.waveform === "square") {
            val = (t * cycles) % 1 > 0.5 ? 0.7 : -0.7;
          } else if (preset.waveform === "triangle") {
            val = 2 * Math.abs(2 * ((t * cycles) % 1) - 1) - 1;
          } else {
            val = (Math.random() * 2 - 1) * 0.4;
          }

          // Apply visual envelope fade
          const env = Math.sin(t * Math.PI);
          const y = height / 2 + val * env * (height * 0.38);

          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      animationFrameRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener("resize", handleResize);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, analyser, visualMode, preset]);

  return (
    <div className="relative rounded-2xl bg-zinc-950/80 border border-zinc-800/80 p-4 shadow-xl backdrop-blur-md">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-300">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            <span className="capitalize">{preset.waveform.replace("_", " ")}</span>
          </div>
          <div className="text-xs text-zinc-400 font-mono">
            {preset.duration.toFixed(2)}s | {(preset.pitch.baseFreq || 440).toFixed(0)} Hz
          </div>
        </div>

        {/* View Mode Buttons */}
        <div className="flex items-center rounded-lg bg-zinc-900 p-0.5 border border-zinc-800 text-xs">
          <button
            type="button"
            onClick={() => setVisualMode("oscilloscope")}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              visualMode === "oscilloscope"
                ? "bg-zinc-800 text-white font-medium shadow-sm"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Oscilloscope
          </button>
          <button
            type="button"
            onClick={() => setVisualMode("spectrum")}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              visualMode === "spectrum"
                ? "bg-zinc-800 text-white font-medium shadow-sm"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            Spectrum
          </button>
          <button
            type="button"
            onClick={() => setVisualMode("envelope")}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              visualMode === "envelope"
                ? "bg-zinc-800 text-white font-medium shadow-sm"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            ADSR Curve
          </button>
        </div>
      </div>

      {/* Canvas container */}
      <div className="relative w-full h-[140px] rounded-xl overflow-hidden bg-black/40 border border-zinc-800/60 flex items-center justify-center">
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Play / Trigger Floating Action */}
        <button
          type="button"
          onClick={isPlaying ? onStop : onPlay}
          className={`absolute bottom-3 right-3 flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shadow-lg active:scale-95 ${
            isPlaying
              ? "bg-rose-500 hover:bg-rose-600 text-white animate-pulse"
              : "bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white"
          }`}
          title="Play sound (Spacebar)"
        >
          {isPlaying ? (
            <>
              <Square className="w-4 h-4 fill-current" />
              <span>Stop</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" />
              <span>Play Effect</span>
            </>
          )}
        </button>

        {isPlaying && (
          <div className="absolute top-3 left-3 flex items-center space-x-1.5 px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-[11px] font-medium text-cyan-300">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span>Synthesizing Live...</span>
          </div>
        )}
      </div>
    </div>
  );
};
