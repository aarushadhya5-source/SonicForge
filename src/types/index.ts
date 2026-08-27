export type WaveformType =
  | "sine"
  | "triangle"
  | "sawtooth"
  | "square"
  | "pulse"
  | "white_noise"
  | "pink_noise"
  | "brown_noise"
  | "metal_fm";

export type PitchCurveType =
  | "linear"
  | "exponential"
  | "s_curve"
  | "wobble"
  | "jump"
  | "reverse_exponential";

export type FilterType = "lowpass" | "highpass" | "bandpass" | "notch";

export type AmbientTextureType =
  | "none"
  | "vinyl_crackle"
  | "rain_shimmer"
  | "tape_hiss"
  | "deep_rumble"
  | "electric_hum"
  | "wind_breeze"
  | "fire_crackle"
  | "crowd_murmur"
  | "crystal_chime";

export type SFXCategory =
  | "UI / Interface"
  | "Gaming & 8-Bit"
  | "Cinematic & Trailer"
  | "Sci-Fi & Cyberpunk"
  | "Foley & Organic"
  | "Magic & Fantasy"
  | "Content Creator"
  | "Ambient Textures";

export interface PitchConfig {
  baseFreq: number; // Hz (20 - 5000)
  semitones: number; // -24 to +24
  fineCents: number; // -100 to +100
  pitchEnvelopeEnabled: boolean;
  startFreq: number; // Hz
  endFreq: number; // Hz
  pitchCurve: PitchCurveType;
  vibratoRate: number; // Hz (0 - 30)
  vibratoDepth: number; // Hz (0 - 500)
}

export interface EnvelopeConfig {
  attack: number; // seconds
  decay: number; // seconds
  sustain: number; // 0 to 1
  release: number; // seconds
}

export interface FMConfig {
  enabled: boolean;
  ratio: number; // 0.25 to 16
  depth: number; // 0 to 3000 Hz
  decay: number; // FM depth decay
}

export interface FilterConfig {
  type: FilterType;
  cutoff: number; // Hz (20 - 20000)
  resonance: number; // Q (0.1 - 20)
  envelopeAmount: number; // -10000 to +10000 Hz
}

export interface DistortionConfig {
  drive: number; // 0 to 1
  bitcrush: number; // 0 (off) to 1 (extreme crush)
  sampleRateReduction: number; // 0 to 1
}

export interface AmbientTextureConfig {
  type: AmbientTextureType;
  mix: number; // 0 to 1
  filterFreq: number; // Hz (200 - 12000)
  density: number; // 0 to 1 (for crackles/pops)
  warble: number; // 0 to 1 (tape flutter)
}

export interface ReverbConfig {
  enabled: boolean;
  mix: number; // 0 to 1
  decay: number; // seconds (0.1 to 8)
  damping: number; // 0 to 1
}

export interface DelayConfig {
  enabled: boolean;
  mix: number; // 0 to 1
  time: number; // seconds (0.01 to 1.5)
  feedback: number; // 0 to 0.95
}

export interface SoundPreset {
  id: string;
  name: string;
  category: SFXCategory;
  description?: string;
  duration: number; // seconds (0.05 to 15.0)
  masterGain: number; // 0 to 1.5
  waveform: WaveformType;
  pitch: PitchConfig;
  envelope: EnvelopeConfig;
  fm: FMConfig;
  filter: FilterConfig;
  distortion: DistortionConfig;
  ambientTexture: AmbientTextureConfig;
  reverb: ReverbConfig;
  delay: DelayConfig;
  stereoPan?: number; // -1 to 1
  tags?: string[];
  createdAt?: number;
}

export type ExportFormat = "wav_16" | "wav_24" | "wav_32f" | "mp3_128" | "mp3_192" | "mp3_320";

export interface ExportSettings {
  format: ExportFormat;
  sampleRate: 44100 | 48000;
  channels: 1 | 2; // Mono or Stereo
  normalize: boolean;
  fileName: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: number;
  extractedPreset?: Partial<SoundPreset>;
}

export interface ImageGenerationRequest {
  prompt: string;
  imageSize: "1K" | "2K" | "4K";
  aspectRatio: "1:1" | "16:9" | "9:16" | "4:3" | "3:4";
}

export interface SavedSoundItem {
  id: string;
  preset: SoundPreset;
  audioBlobUrl?: string;
  wavBlob?: Blob;
  mp3Blob?: Blob;
  createdAt: number;
  tags: string[];
}
