import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Sparkles,
  Play,
  Square,
  Download,
  Shuffle,
  Volume2,
  Layers,
  Bot,
  Image as ImageIcon,
  Package,
  Sliders,
  FolderOpen,
  Check,
  RotateCcw,
  AudioWaveform,
  Zap,
} from "lucide-react";
import {
  SoundPreset,
  SFXCategory,
  SavedSoundItem,
} from "./types";
import { DEFAULT_PRESET, PRESET_LIBRARY } from "./data/presetLibrary";
import { playPreset, SynthPlaybackInstance } from "./lib/audioEngine";
import { WaveformVisualizer } from "./components/WaveformVisualizer";
import { PitchDurationControl } from "./components/PitchDurationControl";
import { AmbientTextureLayer } from "./components/AmbientTextureLayer";
import { AudioFXRack } from "./components/AudioFXRack";
import { ExportModal } from "./components/ExportModal";
import { GeminiSoundChat } from "./components/GeminiSoundChat";
import { SoundCoverGenerator } from "./components/SoundCoverGenerator";
import { SoundPackManager } from "./components/SoundPackManager";

export default function App() {
  const [currentPreset, setCurrentPreset] = useState<SoundPreset>(() => {
    const saved = localStorage.getItem("soundforge_current_preset");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (_) {}
    }
    return DEFAULT_PRESET;
  });

  const [savedSounds, setSavedSounds] = useState<SavedSoundItem[]>(() => {
    const saved = localStorage.getItem("soundforge_saved_sounds");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (_) {}
    }
    return [];
  });

  const [activeTab, setActiveTab] = useState<"synth" | "chat" | "artwork" | "pack">("synth");
  const [selectedCategory, setSelectedCategory] = useState<SFXCategory | "All">("All");

  const [isPlaying, setIsPlaying] = useState(false);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
  const playbackRef = useRef<SynthPlaybackInstance | null>(null);

  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [presetSearch, setPresetSearch] = useState("");
  const [notification, setNotification] = useState<string | null>(null);

  // Save state to localStorage
  useEffect(() => {
    localStorage.setItem("soundforge_current_preset", JSON.stringify(currentPreset));
  }, [currentPreset]);

  useEffect(() => {
    localStorage.setItem("soundforge_saved_sounds", JSON.stringify(savedSounds));
  }, [savedSounds]);

  const showNotification = (text: string) => {
    setNotification(text);
    setTimeout(() => setNotification(null), 3000);
  };

  // Play Sound Handler
  const handlePlaySound = useCallback(() => {
    if (playbackRef.current) {
      playbackRef.current.stop();
      playbackRef.current = null;
    }

    const instance = playPreset(currentPreset);
    playbackRef.current = instance;
    setAnalyserNode(instance.analyser || null);
    setIsPlaying(true);

    const totalDuration = (currentPreset.duration + (currentPreset.reverb.enabled ? currentPreset.reverb.decay : 0.3)) * 1000;

    setTimeout(() => {
      setIsPlaying(false);
    }, totalDuration);
  }, [currentPreset]);

  const handleStopSound = useCallback(() => {
    if (playbackRef.current) {
      playbackRef.current.stop();
      playbackRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  // Keyboard Shortcuts (Space for play, R for randomize, E for export)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is typing in an input or textarea
      if (["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        if (isPlaying) handleStopSound();
        else handlePlaySound();
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        handleRandomize();
      } else if (e.key === "e" || e.key === "E") {
        e.preventDefault();
        setIsExportModalOpen(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying, handlePlaySound, handleStopSound]);

  // Randomize Sound Generator
  const handleRandomize = () => {
    const waveforms: SoundPreset["waveform"][] = [
      "sine",
      "triangle",
      "sawtooth",
      "square",
      "white_noise",
      "pink_noise",
      "metal_fm",
    ];
    const curves: SoundPreset["pitch"]["pitchCurve"][] = [
      "linear",
      "exponential",
      "s_curve",
      "wobble",
      "jump",
      "reverse_exponential",
    ];
    const textures: SoundPreset["ambientTexture"]["type"][] = [
      "none",
      "vinyl_crackle",
      "rain_shimmer",
      "tape_hiss",
      "deep_rumble",
      "electric_hum",
      "wind_breeze",
      "fire_crackle",
    ];

    const randomWave = waveforms[Math.floor(Math.random() * waveforms.length)];
    const randomBaseFreq = Math.floor(40 + Math.random() * 1200);
    const hasPitchSweep = Math.random() > 0.3;
    const randomDuration = parseFloat((0.1 + Math.random() * 1.8).toFixed(2));

    const randomized: SoundPreset = {
      ...currentPreset,
      id: `random-${Date.now()}`,
      name: `Randomized FX #${Math.floor(Math.random() * 900 + 100)}`,
      category: "Content Creator",
      duration: randomDuration,
      waveform: randomWave,
      pitch: {
        baseFreq: randomBaseFreq,
        semitones: Math.floor(Math.random() * 13) - 6,
        fineCents: 0,
        pitchEnvelopeEnabled: hasPitchSweep,
        startFreq: Math.floor(randomBaseFreq * (0.5 + Math.random() * 2)),
        endFreq: Math.floor(randomBaseFreq * (0.2 + Math.random() * 1.5)),
        pitchCurve: curves[Math.floor(Math.random() * curves.length)],
        vibratoRate: Math.random() > 0.6 ? Math.floor(Math.random() * 12) : 0,
        vibratoDepth: Math.random() > 0.6 ? Math.floor(Math.random() * 60) : 0,
      },
      envelope: {
        attack: parseFloat((0.002 + Math.random() * 0.15).toFixed(3)),
        decay: parseFloat((0.05 + Math.random() * 0.4).toFixed(2)),
        sustain: parseFloat((Math.random() * 0.5).toFixed(2)),
        release: parseFloat((0.05 + Math.random() * 0.6).toFixed(2)),
      },
      filter: {
        type: Math.random() > 0.3 ? "lowpass" : "bandpass",
        cutoff: Math.floor(600 + Math.random() * 10000),
        resonance: parseFloat((1 + Math.random() * 6).toFixed(1)),
        envelopeAmount: Math.floor((Math.random() * 4000) - 2000),
      },
      distortion: {
        drive: Math.random() > 0.5 ? parseFloat((Math.random() * 0.35).toFixed(2)) : 0,
        bitcrush: Math.random() > 0.7 ? parseFloat((Math.random() * 0.4).toFixed(2)) : 0,
        sampleRateReduction: 0,
      },
      ambientTexture: {
        type: textures[Math.floor(Math.random() * textures.length)],
        mix: parseFloat((0.2 + Math.random() * 0.5).toFixed(2)),
        filterFreq: Math.floor(800 + Math.random() * 4000),
        density: 0.5,
        warble: 0.1,
      },
      reverb: {
        enabled: Math.random() > 0.3,
        mix: parseFloat((0.15 + Math.random() * 0.35).toFixed(2)),
        decay: parseFloat((1.0 + Math.random() * 2.5).toFixed(1)),
        damping: 0.4,
      },
      delay: {
        enabled: Math.random() > 0.6,
        mix: 0.2,
        time: 0.12,
        feedback: 0.3,
      },
    };

    setCurrentPreset(randomized);
    playPreset(randomized);
    showNotification("✨ New Sound Randomized!");
  };

  const handleSelectPreset = (preset: SoundPreset) => {
    setCurrentPreset(preset);
    playPreset(preset);
    showNotification(`Loaded "${preset.name}"`);
  };

  const handleSaveToSoundPack = (preset: SoundPreset) => {
    const newItem: SavedSoundItem = {
      id: `pack-${Date.now()}`,
      preset: { ...preset },
      createdAt: Date.now(),
      tags: preset.tags || [],
    };
    setSavedSounds((prev) => [newItem, ...prev]);
    showNotification(`💾 Saved "${preset.name}" to your Sound Pack!`);
  };

  const categories: (SFXCategory | "All")[] = [
    "All",
    "UI / Interface",
    "Gaming & 8-Bit",
    "Cinematic & Trailer",
    "Sci-Fi & Cyberpunk",
    "Content Creator",
    "Foley & Organic",
    "Ambient Textures",
  ];

  const filteredPresets = PRESET_LIBRARY.filter((p) => {
    const matchesCategory = selectedCategory === "All" || p.category === selectedCategory;
    const matchesSearch =
      presetSearch === "" ||
      p.name.toLowerCase().includes(presetSearch.toLowerCase()) ||
      p.category.toLowerCase().includes(presetSearch.toLowerCase()) ||
      p.tags?.some((t) => t.toLowerCase().includes(presetSearch.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-cyan-500 selection:text-zinc-950">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-5 right-5 z-50 flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-zinc-900 border border-cyan-500/40 text-cyan-300 text-xs font-semibold shadow-2xl animate-fade-in">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>{notification}</span>
        </div>
      )}

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-zinc-950/80 backdrop-blur-md border-b border-zinc-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo & Identity */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-violet-600 flex items-center justify-center text-zinc-950 font-black shadow-lg shadow-cyan-500/20">
              <AudioWaveform className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-base tracking-tight text-white">
                  SoundForge <span className="text-cyan-400">SFX Studio</span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-[10px] font-bold">
                  FREE & ROYALTY-FREE
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 hidden sm:block">
                Sound design suite for YouTube, Games, Podcasts & Content Creators
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center space-x-1 p-1 rounded-2xl bg-zinc-900 border border-zinc-800">
            <button
              type="button"
              onClick={() => setActiveTab("synth")}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "synth"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span>Synthesizer</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("chat")}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "chat"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Bot className="w-3.5 h-3.5 text-blue-400" />
              <span>AI Sound Director</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("artwork")}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "artwork"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5 text-purple-400" />
              <span>Cover Art (1K/2K/4K)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("pack")}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all relative ${
                activeTab === "pack"
                  ? "bg-zinc-800 text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Package className="w-3.5 h-3.5 text-amber-400" />
              <span>My Sound Pack</span>
              {savedSounds.length > 0 && (
                <span className="w-4 h-4 rounded-full bg-amber-500 text-zinc-950 text-[10px] font-bold flex items-center justify-center">
                  {savedSounds.length}
                </span>
              )}
            </button>
          </nav>

          {/* Quick Header Export & Play Actions */}
          <div className="hidden md:flex items-center space-x-2">
            <button
              type="button"
              onClick={handleRandomize}
              className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white transition-colors"
              title="Randomize sound parameters (Key: R)"
            >
              <Shuffle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={isPlaying ? handleStopSound : handlePlaySound}
              className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 ${
                isPlaying
                  ? "bg-rose-500 text-white"
                  : "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-cyan-500/20"
              }`}
            >
              {isPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isPlaying ? "Stop" : "Play (Space)"}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsExportModalOpen(true)}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold transition-colors"
              title="Export WAV or MP3 (Key: E)"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export WAV / MP3</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Body */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {activeTab === "synth" && (
          <div className="space-y-6">
            {/* Top Workspace Bar: Active Sound Name & Master Waveform Display */}
            <div className="rounded-3xl bg-zinc-900/90 border border-zinc-800 p-5 shadow-2xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Editable Sound Name */}
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded-2xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div>
                    <input
                      type="text"
                      value={currentPreset.name}
                      onChange={(e) =>
                        setCurrentPreset((prev) => ({ ...prev, name: e.target.value }))
                      }
                      className="text-lg sm:text-xl font-black text-white bg-transparent border-b border-transparent hover:border-zinc-700 focus:border-cyan-500 focus:outline-none transition-colors"
                      placeholder="Sound Effect Title"
                    />
                    <div className="flex items-center space-x-2 text-xs text-zinc-400 mt-0.5">
                      <span className="text-cyan-400 font-semibold">{currentPreset.category}</span>
                      <span>•</span>
                      <span>{currentPreset.description || "Custom synthesized audio"}</span>
                    </div>
                  </div>
                </div>

                {/* Primary Action Buttons */}
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={handleRandomize}
                    className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition-colors"
                    title="Randomize sound (R)"
                  >
                    <Shuffle className="w-3.5 h-3.5 text-amber-400" />
                    <span>Randomize</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSaveToSoundPack(currentPreset)}
                    className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition-colors"
                  >
                    <Package className="w-3.5 h-3.5 text-amber-400" />
                    <span>Save to Pack</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsExportModalOpen(true)}
                    className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs shadow-lg shadow-cyan-500/25 active:scale-95 transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export Audio</span>
                  </button>
                </div>
              </div>

              {/* Master Waveform Canvas */}
              <WaveformVisualizer
                preset={currentPreset}
                isPlaying={isPlaying}
                onPlay={handlePlaySound}
                onStop={handleStopSound}
                analyser={analyserNode}
              />
            </div>

            {/* Presets Library Drawer */}
            <div className="rounded-3xl bg-zinc-900/90 border border-zinc-800 p-5 shadow-lg space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center space-x-2">
                  <FolderOpen className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-sm font-bold text-white">
                    Sound Preset Library ({PRESET_LIBRARY.length} Royalty-Free Templates)
                  </h3>
                </div>

                {/* Preset Search Input */}
                <input
                  type="text"
                  value={presetSearch}
                  onChange={(e) => setPresetSearch(e.target.value)}
                  placeholder="Search 40+ presets (e.g. 'laser', 'bell', 'rain', 'whoosh')..."
                  className="px-3.5 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500 w-64 font-mono"
                />
              </div>

              {/* Category Pills */}
              <div className="flex items-center space-x-1.5 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                      selectedCategory === cat
                        ? "bg-cyan-500 text-zinc-950 font-bold shadow-sm"
                        : "bg-zinc-950 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Preset Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 max-h-[220px] overflow-y-auto pr-1">
                {filteredPresets.map((preset) => {
                  const isCurrent = currentPreset.name === preset.name;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`flex flex-col items-start p-2.5 rounded-xl border text-left transition-all ${
                        isCurrent
                          ? "bg-cyan-500/10 border-cyan-500 text-white shadow-md shadow-cyan-500/10"
                          : "bg-zinc-950/60 border-zinc-800/80 hover:bg-zinc-800/60 text-zinc-300"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="text-[10px] font-mono text-cyan-400/90 font-semibold truncate">
                          {preset.category}
                        </span>
                        {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />}
                      </div>
                      <span className="text-xs font-bold line-clamp-1">{preset.name}</span>
                      <span className="text-[10px] text-zinc-500 font-mono mt-0.5">
                        {preset.duration.toFixed(2)}s • {preset.waveform.replace("_", " ")}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Core Sound Customization Columns */}
            <div className="space-y-6">
              {/* 1. Pitch & Duration Controls */}
              <PitchDurationControl
                pitch={currentPreset.pitch}
                envelope={currentPreset.envelope}
                duration={currentPreset.duration}
                onUpdatePitch={(p) =>
                  setCurrentPreset((prev) => ({ ...prev, pitch: { ...prev.pitch, ...p } }))
                }
                onUpdateEnvelope={(env) =>
                  setCurrentPreset((prev) => ({ ...prev, envelope: { ...prev.envelope, ...env } }))
                }
                onUpdateDuration={(d) =>
                  setCurrentPreset((prev) => ({ ...prev, duration: d }))
                }
              />

              {/* 2. Layered Ambient Textures */}
              <AmbientTextureLayer
                texture={currentPreset.ambientTexture}
                currentPreset={currentPreset}
                onUpdateTexture={(tex) =>
                  setCurrentPreset((prev) => ({
                    ...prev,
                    ambientTexture: { ...prev.ambientTexture, ...tex },
                  }))
                }
              />

              {/* 3. Synthesis & Audio FX Rack */}
              <AudioFXRack
                preset={currentPreset}
                onUpdatePreset={(updates) =>
                  setCurrentPreset((prev) => ({ ...prev, ...updates }))
                }
              />
            </div>
          </div>
        )}

        {/* Tab 2: Gemini Multi-Turn AI Sound Director Chatbot */}
        {activeTab === "chat" && (
          <GeminiSoundChat
            currentPreset={currentPreset}
            onLoadPreset={(newPreset) => {
              setCurrentPreset(newPreset);
              setActiveTab("synth");
              showNotification(`⚡ Loaded "${newPreset.name}" into Synthesizer!`);
            }}
          />
        )}

        {/* Tab 3: Sound Effect Cover Art / Thumbnail Generator (1K, 2K, 4K) */}
        {activeTab === "artwork" && <SoundCoverGenerator />}

        {/* Tab 4: Sound Pack Manager & Batch ZIP Export */}
        {activeTab === "pack" && (
          <SoundPackManager
            savedSounds={savedSounds}
            onLoadPreset={(p) => {
              setCurrentPreset(p);
              setActiveTab("synth");
              showNotification(`Loaded "${p.name}" into Editor`);
            }}
            onDeleteSound={(id) => {
              setSavedSounds((prev) => prev.filter((s) => s.id !== id));
              showNotification("Sound removed from pack");
            }}
            onClearAll={() => {
              setSavedSounds([]);
              showNotification("Pack cleared");
            }}
          />
        )}
      </main>

      {/* Export Modal */}
      <ExportModal
        preset={currentPreset}
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        onSaveToSoundPack={(p) => handleSaveToSoundPack(p)}
      />
    </div>
  );
}
