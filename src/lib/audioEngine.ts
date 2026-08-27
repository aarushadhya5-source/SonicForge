import { SoundPreset } from "../types";

let globalAudioCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext {
  if (!globalAudioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    globalAudioCtx = new AudioContextClass();
  }
  if (globalAudioCtx.state === "suspended") {
    globalAudioCtx.resume();
  }
  return globalAudioCtx;
}

// Generate an algorithmic impulse response for realistic stereo reverb
export function createReverbImpulse(
  ctx: BaseAudioContext,
  duration: number = 2.0,
  decay: number = 2.0,
  damping: number = 0.5
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * Math.max(0.1, duration)));
  const impulse = ctx.createBuffer(2, length, sampleRate);
  const left = impulse.getChannelData(0);
  const right = impulse.getChannelData(1);

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    // Exponential decay envelope
    const envelope = Math.exp(-decay * t);
    // Damping reduces high frequencies over time
    const dampingFactor = Math.exp(-damping * 4 * t);

    // Stereo decorrelation
    const noiseL = (Math.random() * 2 - 1) * dampingFactor;
    const noiseR = (Math.random() * 2 - 1) * dampingFactor;

    left[i] = noiseL * envelope;
    right[i] = noiseR * envelope;
  }

  return impulse;
}

// Generate synthetic noise buffer (White, Pink, Brown, Crackle)
export function createNoiseBuffer(
  ctx: BaseAudioContext,
  duration: number,
  type: "white" | "pink" | "brown" | "crackle" | "fire"
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * duration));
  const buffer = ctx.createBuffer(2, length, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  let b0L = 0, b1L = 0, b2L = 0, b3L = 0, b4L = 0, b5L = 0, b6L = 0;
  let b0R = 0, b1R = 0, b2R = 0, b3R = 0, b4R = 0, b5R = 0, b6R = 0;
  let lastBrownL = 0;
  let lastBrownR = 0;

  for (let i = 0; i < length; i++) {
    const whiteL = Math.random() * 2 - 1;
    const whiteR = Math.random() * 2 - 1;

    if (type === "white") {
      left[i] = whiteL;
      right[i] = whiteR;
    } else if (type === "pink") {
      // Paul Kellet's refined pink noise filter
      b0L = 0.99886 * b0L + whiteL * 0.0555179;
      b1L = 0.99332 * b1L + whiteL * 0.0750759;
      b2L = 0.96900 * b2L + whiteL * 0.1538520;
      b3L = 0.86650 * b3L + whiteL * 0.3104856;
      b4L = 0.55000 * b4L + whiteL * 0.5329522;
      b5L = -0.7616 * b5L - whiteL * 0.0168980;
      left[i] = (b0L + b1L + b2L + b3L + b4L + b5L + b6L + whiteL * 0.5362) * 0.11;
      b6L = whiteL * 0.115926;

      b0R = 0.99886 * b0R + whiteR * 0.0555179;
      b1R = 0.99332 * b1R + whiteR * 0.0750759;
      b2R = 0.96900 * b2R + whiteR * 0.1538520;
      b3R = 0.86650 * b3R + whiteR * 0.3104856;
      b4R = 0.55000 * b4R + whiteR * 0.5329522;
      b5R = -0.7616 * b5R - whiteR * 0.0168980;
      right[i] = (b0R + b1R + b2R + b3R + b4R + b5R + b6R + whiteR * 0.5362) * 0.11;
      b6R = whiteR * 0.115926;
    } else if (type === "brown") {
      lastBrownL = (lastBrownL + 0.02 * whiteL) / 1.02;
      lastBrownR = (lastBrownR + 0.02 * whiteR) / 1.02;
      left[i] = lastBrownL * 3.5;
      right[i] = lastBrownR * 3.5;
    } else if (type === "crackle") {
      // Vinyl clicks and dust pops
      const isPop = Math.random() < 0.0015;
      const popVal = isPop ? (Math.random() > 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.6) : 0;
      const hiss = whiteL * 0.02;
      left[i] = hiss + popVal;
      right[i] = hiss + (Math.random() < 0.0015 ? popVal * 0.8 : 0);
    } else if (type === "fire") {
      // Fire crackle: low rumble + occasional snap
      const isSnap = Math.random() < 0.003;
      const snapVal = isSnap ? (Math.random() * 2 - 1) * 0.8 : 0;
      left[i] = whiteL * 0.08 + snapVal;
      right[i] = whiteR * 0.08 + snapVal * 0.9;
    }
  }

  return buffer;
}

// Wave shaping distortion curve generator
function makeDistortionCurve(amount: number = 20, bitcrush: number = 0): Float32Array {
  const n_samples = 44100;
  const curve = new Float32Array(n_samples);
  const deg = Math.PI / 180;
  const k = typeof amount === "number" ? amount * 50 : 50;

  for (let i = 0; i < n_samples; ++i) {
    const x = (i * 2) / n_samples - 1;
    if (k === 0) {
      curve[i] = x;
    } else {
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }

    // Apply bit reduction quantization if specified
    if (bitcrush > 0) {
      const steps = Math.pow(2, Math.max(2, Math.floor(16 * (1 - bitcrush * 0.8))));
      curve[i] = Math.round(curve[i] * steps) / steps;
    }
  }
  return curve;
}

// Calculate effective pitch taking into account baseFreq, semitones transpose, and fine cents
export function calculateTargetFrequency(
  baseFreq: number,
  semitones: number = 0,
  cents: number = 0
): number {
  const totalCents = semitones * 100 + cents;
  const freq = baseFreq * Math.pow(2, totalCents / 1200);
  return Math.max(10, Math.min(22000, freq));
}

export interface SynthPlaybackInstance {
  stop: () => void;
  analyser?: AnalyserNode;
}

/**
 * Builds and connects the Web Audio graph for a sound preset.
 * Works uniformly with live AudioContext or OfflineAudioContext.
 */
export function buildAudioGraph(
  ctx: BaseAudioContext,
  preset: SoundPreset,
  destination: AudioNode,
  startTime: number = 0
): { stop: () => void; analyser?: AnalyserNode } {
  const duration = Math.max(0.05, preset.duration || 1.0);
  const now = startTime;
  const stopTime = now + duration + (preset.reverb.enabled ? preset.reverb.decay : 0.5);

  // Master Gain & Limiter
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(preset.masterGain ?? 0.8, now);

  // Dynamic Limiter / Compressor for punch and zero-clipping
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-1.5, now);
  compressor.knee.setValueAtTime(6, now);
  compressor.ratio.setValueAtTime(8, now);
  compressor.attack.setValueAtTime(0.003, now);
  compressor.release.setValueAtTime(0.15, now);

  // Stereo Panner
  let pannerNode: StereoPannerNode | null = null;
  if (ctx.createStereoPanner) {
    pannerNode = ctx.createStereoPanner();
    pannerNode.pan.setValueAtTime(preset.stereoPan || 0, now);
  }

  // Connect Master to Destination
  if (pannerNode) {
    masterGain.connect(compressor);
    compressor.connect(pannerNode);
    pannerNode.connect(destination);
  } else {
    masterGain.connect(compressor);
    compressor.connect(destination);
  }

  // Optional Analyser for UI visualizer
  let analyser: AnalyserNode | undefined;
  if ("createAnalyser" in ctx) {
    analyser = (ctx as AudioContext).createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.8;
    compressor.connect(analyser);
  }

  // Main Filter
  const filter = ctx.createBiquadFilter();
  filter.type = preset.filter.type || "lowpass";
  const initialCutoff = Math.max(20, Math.min(20000, preset.filter.cutoff || 4000));
  filter.frequency.setValueAtTime(initialCutoff, now);
  filter.Q.setValueAtTime(Math.max(0.1, Math.min(25, preset.filter.resonance || 1)), now);

  // Apply Filter Envelope if configured
  if (preset.filter.envelopeAmount && preset.filter.envelopeAmount !== 0) {
    const targetCutoff = Math.max(
      20,
      Math.min(20000, initialCutoff + preset.filter.envelopeAmount)
    );
    const filterAttack = Math.max(0.001, preset.envelope.attack);
    filter.frequency.exponentialRampToValueAtTime(targetCutoff, now + filterAttack);
    filter.frequency.exponentialRampToValueAtTime(
      initialCutoff,
      now + duration
    );
  }

  // Main Envelope (Gain Node)
  const envGain = ctx.createGain();
  envGain.gain.setValueAtTime(0.00001, now);

  const attackTime = Math.max(0.001, preset.envelope.attack);
  const decayTime = Math.max(0.005, preset.envelope.decay);
  const sustainLevel = Math.max(0.00001, Math.min(1, preset.envelope.sustain));
  const releaseTime = Math.max(0.005, preset.envelope.release);

  // ADSR Calculation
  const peakTime = now + attackTime;
  const sustainStart = peakTime + decayTime;
  const releaseStart = Math.min(now + duration - releaseTime, sustainStart);

  envGain.gain.exponentialRampToValueAtTime(1.0, peakTime);
  envGain.gain.exponentialRampToValueAtTime(sustainLevel, sustainStart);

  if (releaseStart > sustainStart) {
    envGain.gain.setValueAtTime(sustainLevel, releaseStart);
  }
  const actualReleaseStart = Math.max(sustainStart, releaseStart);
  envGain.gain.exponentialRampToValueAtTime(0.00001, actualReleaseStart + releaseTime);

  // Distortion / Saturation
  let distortionNode: WaveShaperNode | null = null;
  if (preset.distortion.drive > 0 || preset.distortion.bitcrush > 0) {
    distortionNode = ctx.createWaveShaper();
    distortionNode.curve = makeDistortionCurve(
      preset.distortion.drive * 40,
      preset.distortion.bitcrush
    );
    distortionNode.oversample = "4x";
  }

  // Connect Synth Core to Master
  if (distortionNode) {
    envGain.connect(filter);
    filter.connect(distortionNode);
    distortionNode.connect(masterGain);
  } else {
    envGain.connect(filter);
    filter.connect(masterGain);
  }

  // FX: Stereo Delay
  if (preset.delay.enabled && preset.delay.mix > 0) {
    const delayNode = ctx.createDelay();
    delayNode.delayTime.setValueAtTime(
      Math.max(0.01, Math.min(1.5, preset.delay.time || 0.2)),
      now
    );

    const feedbackGain = ctx.createGain();
    feedbackGain.gain.setValueAtTime(
      Math.max(0, Math.min(0.9, preset.delay.feedback || 0.3)),
      now
    );

    const delayMix = ctx.createGain();
    delayMix.gain.setValueAtTime(preset.delay.mix, now);

    filter.connect(delayNode);
    delayNode.connect(feedbackGain);
    feedbackGain.connect(delayNode);
    delayNode.connect(delayMix);
    delayMix.connect(masterGain);
  }

  // FX: Reverb
  if (preset.reverb.enabled && preset.reverb.mix > 0) {
    const convolver = ctx.createConvolver();
    convolver.buffer = createReverbImpulse(
      ctx,
      preset.reverb.decay || 2.0,
      2.0,
      preset.reverb.damping || 0.5
    );

    const reverbMix = ctx.createGain();
    reverbMix.gain.setValueAtTime(preset.reverb.mix, now);

    filter.connect(convolver);
    convolver.connect(reverbMix);
    reverbMix.connect(masterGain);
  }

  // Primary Sound Sources
  const activeSources: { stop: (time: number) => void }[] = [];

  const baseFreq = calculateTargetFrequency(
    preset.pitch.baseFreq || 440,
    preset.pitch.semitones || 0,
    preset.pitch.fineCents || 0
  );

  // Check if waveform is synthetic oscillator or noise
  const isNoise = [
    "white_noise",
    "pink_noise",
    "brown_noise",
  ].includes(preset.waveform);

  if (isNoise) {
    const noiseType =
      preset.waveform === "pink_noise"
        ? "pink"
        : preset.waveform === "brown_noise"
        ? "brown"
        : "white";
    const noiseBuffer = createNoiseBuffer(ctx, duration + releaseTime, noiseType);
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.connect(envGain);
    noiseSource.start(now);
    noiseSource.stop(stopTime);
    activeSources.push(noiseSource);
  } else {
    // Primary Oscillator
    const osc = ctx.createOscillator();
    osc.type =
      preset.waveform === "metal_fm"
        ? "sine"
        : (preset.waveform as OscillatorType) || "sine";

    // Pitch Curve Configuration
    if (preset.pitch.pitchEnvelopeEnabled) {
      const startF = calculateTargetFrequency(
        preset.pitch.startFreq,
        preset.pitch.semitones,
        preset.pitch.fineCents
      );
      const endF = calculateTargetFrequency(
        preset.pitch.endFreq,
        preset.pitch.semitones,
        preset.pitch.fineCents
      );

      osc.frequency.setValueAtTime(startF, now);

      if (preset.pitch.pitchCurve === "exponential") {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(10, endF),
          now + duration
        );
      } else if (preset.pitch.pitchCurve === "reverse_exponential") {
        // Fast rise at the end
        osc.frequency.setValueAtTime(startF, now);
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(10, endF),
          now + duration
        );
      } else if (preset.pitch.pitchCurve === "jump") {
        // 8-bit discrete arpeggio steps
        const stepTime = duration / 4;
        osc.frequency.setValueAtTime(startF, now);
        osc.frequency.setValueAtTime(startF * 1.25, now + stepTime);
        osc.frequency.setValueAtTime(startF * 1.5, now + stepTime * 2);
        osc.frequency.setValueAtTime(endF, now + stepTime * 3);
      } else if (preset.pitch.pitchCurve === "wobble") {
        // Vibrato wobble
        osc.frequency.setValueAtTime(startF, now);
        osc.frequency.linearRampToValueAtTime(endF, now + duration);
      } else {
        // Linear
        osc.frequency.linearRampToValueAtTime(endF, now + duration);
      }
    } else {
      osc.frequency.setValueAtTime(baseFreq, now);
    }

    // Vibrato LFO
    if (preset.pitch.vibratoRate > 0 && preset.pitch.vibratoDepth > 0) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(preset.pitch.vibratoRate, now);
      lfoGain.gain.setValueAtTime(preset.pitch.vibratoDepth, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(now);
      lfo.stop(stopTime);
      activeSources.push(lfo);
    }

    // Frequency Modulation (FM)
    if (preset.fm.enabled || preset.waveform === "metal_fm") {
      const fmRatio = preset.fm.ratio || (preset.waveform === "metal_fm" ? 3.75 : 2.0);
      const fmDepth = preset.fm.depth || (preset.waveform === "metal_fm" ? 800 : 300);

      const fmOsc = ctx.createOscillator();
      fmOsc.type = "sine";
      fmOsc.frequency.setValueAtTime(baseFreq * fmRatio, now);

      const fmGain = ctx.createGain();
      fmGain.gain.setValueAtTime(fmDepth, now);
      fmGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      fmOsc.connect(fmGain);
      fmGain.connect(osc.frequency);
      fmOsc.start(now);
      fmOsc.stop(stopTime);
      activeSources.push(fmOsc);
    }

    osc.connect(envGain);
    osc.start(now);
    osc.stop(stopTime);
    activeSources.push(osc);
  }

  // Layered Ambient Texture Engine
  if (
    preset.ambientTexture &&
    preset.ambientTexture.type !== "none" &&
    preset.ambientTexture.mix > 0
  ) {
    const texType = preset.ambientTexture.type;
    const texMixVal = preset.ambientTexture.mix;

    const texGain = ctx.createGain();
    texGain.gain.setValueAtTime(texMixVal * 0.45, now);

    const texFilter = ctx.createBiquadFilter();
    texFilter.type = "bandpass";
    texFilter.frequency.setValueAtTime(
      preset.ambientTexture.filterFreq || 2400,
      now
    );
    texFilter.Q.setValueAtTime(1.8, now);

    if (texType === "vinyl_crackle") {
      const crackleBuffer = createNoiseBuffer(ctx, duration + releaseTime, "crackle");
      const crackleSrc = ctx.createBufferSource();
      crackleSrc.buffer = crackleBuffer;
      crackleSrc.connect(texFilter);
      texFilter.connect(texGain);
      texGain.connect(masterGain);
      crackleSrc.start(now);
      crackleSrc.stop(stopTime);
      activeSources.push(crackleSrc);
    } else if (texType === "rain_shimmer") {
      const rainBuffer = createNoiseBuffer(ctx, duration + releaseTime, "pink");
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = rainBuffer;
      texFilter.type = "highpass";
      texFilter.frequency.setValueAtTime(3500, now);
      rainSrc.connect(texFilter);
      texFilter.connect(texGain);
      texGain.connect(masterGain);
      rainSrc.start(now);
      rainSrc.stop(stopTime);
      activeSources.push(rainSrc);
    } else if (texType === "fire_crackle") {
      const fireBuffer = createNoiseBuffer(ctx, duration + releaseTime, "fire");
      const fireSrc = ctx.createBufferSource();
      fireSrc.buffer = fireBuffer;
      fireSrc.connect(texFilter);
      texFilter.connect(texGain);
      texGain.connect(masterGain);
      fireSrc.start(now);
      fireSrc.stop(stopTime);
      activeSources.push(fireSrc);
    } else if (texType === "deep_rumble") {
      // 40Hz sub oscillator + low rumble noise
      const subOsc = ctx.createOscillator();
      subOsc.type = "sine";
      subOsc.frequency.setValueAtTime(42, now);
      texFilter.type = "lowpass";
      texFilter.frequency.setValueAtTime(90, now);
      subOsc.connect(texFilter);
      texFilter.connect(texGain);
      texGain.connect(masterGain);
      subOsc.start(now);
      subOsc.stop(stopTime);
      activeSources.push(subOsc);
    } else if (texType === "electric_hum") {
      // 60Hz and 120Hz harmonics
      const humOsc1 = ctx.createOscillator();
      const humOsc2 = ctx.createOscillator();
      humOsc1.type = "sawtooth";
      humOsc1.frequency.setValueAtTime(60, now);
      humOsc2.type = "sine";
      humOsc2.frequency.setValueAtTime(120, now);
      texFilter.type = "bandpass";
      texFilter.frequency.setValueAtTime(180, now);
      humOsc1.connect(texFilter);
      humOsc2.connect(texFilter);
      texFilter.connect(texGain);
      texGain.connect(masterGain);
      humOsc1.start(now);
      humOsc2.start(now);
      humOsc1.stop(stopTime);
      humOsc2.stop(stopTime);
      activeSources.push(humOsc1, humOsc2);
    } else if (texType === "tape_hiss") {
      const hissBuffer = createNoiseBuffer(ctx, duration + releaseTime, "white");
      const hissSrc = ctx.createBufferSource();
      hissSrc.buffer = hissBuffer;
      texFilter.type = "bandpass";
      texFilter.frequency.setValueAtTime(6000, now);
      hissSrc.connect(texFilter);
      texFilter.connect(texGain);
      texGain.connect(masterGain);
      hissSrc.start(now);
      hissSrc.stop(stopTime);
      activeSources.push(hissSrc);
    } else if (texType === "wind_breeze") {
      const windBuffer = createNoiseBuffer(ctx, duration + releaseTime, "pink");
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = windBuffer;
      texFilter.type = "bandpass";
      texFilter.frequency.setValueAtTime(450, now);
      texFilter.frequency.exponentialRampToValueAtTime(1200, now + duration * 0.5);
      texFilter.frequency.exponentialRampToValueAtTime(300, now + duration);
      windSrc.connect(texFilter);
      texFilter.connect(texGain);
      texGain.connect(masterGain);
      windSrc.start(now);
      windSrc.stop(stopTime);
      activeSources.push(windSrc);
    }
  }

  return {
    stop: () => {
      activeSources.forEach((s) => {
        try {
          s.stop(ctx.currentTime);
        } catch (_) {}
      });
    },
    analyser,
  };
}

/**
 * Play a sound preset in real-time.
 */
export function playPreset(
  preset: SoundPreset
): SynthPlaybackInstance {
  const ctx = getAudioContext();
  const playback = buildAudioGraph(ctx, preset, ctx.destination, ctx.currentTime);
  return playback;
}

/**
 * Render preset offline into an AudioBuffer for high-speed, lossless export.
 */
export async function renderPresetToAudioBuffer(
  preset: SoundPreset,
  sampleRate: number = 44100
): Promise<AudioBuffer> {
  const duration = Math.max(0.05, preset.duration || 1.0);
  const tail = preset.reverb.enabled ? preset.reverb.decay : 0.3;
  const totalDuration = duration + tail;
  const length = Math.ceil(totalDuration * sampleRate);

  const OfflineContextClass =
    window.OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  const offlineCtx = new OfflineContextClass(2, length, sampleRate);

  buildAudioGraph(offlineCtx, preset, offlineCtx.destination, 0);

  const renderedBuffer = await offlineCtx.startRendering();
  return renderedBuffer;
}
