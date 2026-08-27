import lamejs from "lamejs";
import JSZip from "jszip";
import { ExportFormat, ExportSettings, SoundPreset } from "../types";
import { renderPresetToAudioBuffer } from "./audioEngine";

// Normalize AudioBuffer samples so the loudest peak is -0.1 dB (or specified target peak)
export function normalizeAudioBuffer(buffer: AudioBuffer, targetPeak: number = 0.98): AudioBuffer {
  let maxPeak = 0;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) {
      const abs = Math.abs(data[i]);
      if (abs > maxPeak) maxPeak = abs;
    }
  }

  if (maxPeak > 0 && maxPeak !== targetPeak) {
    const multiplier = targetPeak / maxPeak;
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const data = buffer.getChannelData(c);
      for (let i = 0; i < data.length; i++) {
        data[i] *= multiplier;
      }
    }
  }

  return buffer;
}

// Convert AudioBuffer to WAV Blob
export function encodeWAV(
  buffer: AudioBuffer,
  bitDepth: 16 | 24 | 32 = 16,
  isMono: boolean = false
): Blob {
  const numChannels = isMono ? 1 : Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const numSamples = buffer.length;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numSamples * blockAlign;
  const bufferSize = 44 + dataSize;

  const arrayBuffer = new ArrayBuffer(bufferSize);
  const view = new DataView(arrayBuffer);

  function writeString(offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }

  // RIFF chunk descriptor
  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, "WAVE");

  // "fmt " sub-chunk
  writeString(12, "fmt ");
  view.setUint32(16, 16, true); // Subchunk1Size for PCM
  const audioFormat = bitDepth === 32 ? 3 : 1; // 3 = IEEE Float, 1 = PCM
  view.setUint16(20, audioFormat, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);

  // "data" sub-chunk
  writeString(36, "data");
  view.setUint32(40, dataSize, true);

  // Write audio samples
  const channelData: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channelData.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    for (let c = 0; c < numChannels; c++) {
      let sample = channelData[c][i];
      // Clamp between -1 and 1
      sample = Math.max(-1, Math.min(1, sample));

      if (bitDepth === 16) {
        const s = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
        view.setInt16(offset, Math.floor(s), true);
        offset += 2;
      } else if (bitDepth === 24) {
        const s = sample < 0 ? sample * 0x800000 : sample * 0x7fffff;
        const val = Math.floor(s);
        view.setUint8(offset, val & 0xff);
        view.setUint8(offset + 1, (val >> 8) & 0xff);
        view.setUint8(offset + 2, (val >> 16) & 0xff);
        offset += 3;
      } else if (bitDepth === 32) {
        view.setFloat32(offset, sample, true);
        offset += 4;
      }
    }
  }

  return new Blob([view], { type: "audio/wav" });
}

// Convert AudioBuffer to MP3 Blob using lamejs
export function encodeMP3(
  buffer: AudioBuffer,
  kbps: 128 | 192 | 320 = 192,
  isMono: boolean = false
): Blob {
  const numChannels = isMono ? 1 : Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const numSamples = buffer.length;

  const mp3encoder = new lamejs.Mp3Encoder(numChannels, sampleRate, kbps);
  const mp3Data: Int8Array[] = [];

  const leftChannel = buffer.getChannelData(0);
  const rightChannel = numChannels > 1 ? buffer.getChannelData(1) : leftChannel;

  // Convert float samples to 16-bit PCM integer arrays in chunks
  const chunkSize = 1152;
  const leftChunk = new Int16Array(chunkSize);
  const rightChunk = numChannels > 1 ? new Int16Array(chunkSize) : leftChunk;

  for (let i = 0; i < numSamples; i += chunkSize) {
    const chunkLen = Math.min(chunkSize, numSamples - i);

    for (let j = 0; j < chunkLen; j++) {
      const idx = i + j;
      const l = Math.max(-1, Math.min(1, leftChannel[idx]));
      leftChunk[j] = l < 0 ? l * 0x8000 : l * 0x7fff;

      if (numChannels > 1) {
        const r = Math.max(-1, Math.min(1, rightChannel[idx]));
        rightChunk[j] = r < 0 ? r * 0x8000 : r * 0x7fff;
      }
    }

    let mp3buf: Int8Array;
    if (numChannels === 1) {
      mp3buf = mp3encoder.encodeBuffer(leftChunk.subarray(0, chunkLen));
    } else {
      mp3buf = mp3encoder.encodeBuffer(
        leftChunk.subarray(0, chunkLen),
        rightChunk.subarray(0, chunkLen)
      );
    }

    if (mp3buf.length > 0) {
      mp3Data.push(mp3buf);
    }
  }

  const endBuf = mp3encoder.flush();
  if (endBuf.length > 0) {
    mp3Data.push(endBuf);
  }

  return new Blob(mp3Data as BlobPart[], { type: "audio/mp3" });
}

// Unified export function
export async function exportSoundPreset(
  preset: SoundPreset,
  settings: ExportSettings
): Promise<{ blob: Blob; url: string; fileName: string; extension: string }> {
  let audioBuffer = await renderPresetToAudioBuffer(preset, settings.sampleRate);

  if (settings.normalize) {
    audioBuffer = normalizeAudioBuffer(audioBuffer);
  }

  const isMono = settings.channels === 1;
  let blob: Blob;
  let ext = "wav";

  switch (settings.format) {
    case "wav_16":
      blob = encodeWAV(audioBuffer, 16, isMono);
      ext = "wav";
      break;
    case "wav_24":
      blob = encodeWAV(audioBuffer, 24, isMono);
      ext = "wav";
      break;
    case "wav_32f":
      blob = encodeWAV(audioBuffer, 32, isMono);
      ext = "wav";
      break;
    case "mp3_128":
      blob = encodeMP3(audioBuffer, 128, isMono);
      ext = "mp3";
      break;
    case "mp3_192":
      blob = encodeMP3(audioBuffer, 192, isMono);
      ext = "mp3";
      break;
    case "mp3_320":
      blob = encodeMP3(audioBuffer, 320, isMono);
      ext = "mp3";
      break;
    default:
      blob = encodeWAV(audioBuffer, 16, isMono);
      ext = "wav";
  }

  const cleanName = (settings.fileName || preset.name || "sound-effect")
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "_");
  const fullFileName = `${cleanName}.${ext}`;
  const url = URL.createObjectURL(blob);

  return {
    blob,
    url,
    fileName: fullFileName,
    extension: ext,
  };
}

// Download blob directly in browser
export function triggerBrowserDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.style.display = "none";
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1000);
}

// Create a ZIP bundle of multiple presets in WAV and MP3
export async function createSoundPackZip(
  presets: SoundPreset[],
  packName: string = "SoundForge_SFX_Pack",
  sampleRate: 44100 | 48000 = 44100
): Promise<Blob> {
  const zip = new JSZip();
  const folderWav = zip.folder("WAV_Lossless_24Bit");
  const folderMp3 = zip.folder("MP3_320kbps");

  // Add Readme / License
  zip.file(
    "LICENSE_AND_INFO.txt",
    `SoundForge SFX Studio - Royalty Free Sound Collection
Pack Name: ${packName}
Generated on: ${new Date().toISOString()}

All sound effects created with SoundForge SFX Studio are 100% Free & Royalty-Free for:
- YouTube, TikTok, Reels, & Twitch Videos
- Commercial Video Games & Indie Titles
- Mobile Apps, UI, & Web Audio
- Podcasts, Film Trailers, & Foley Design

Enjoy creating!`
  );

  for (let i = 0; i < presets.length; i++) {
    const preset = presets[i];
    const safeName = `${String(i + 1).padStart(2, "0")}_${preset.name.replace(/[^a-zA-Z0-9_-]/g, "_")}`;

    let buffer = await renderPresetToAudioBuffer(preset, sampleRate);
    buffer = normalizeAudioBuffer(buffer);

    // Encode 24-bit WAV
    const wavBlob = encodeWAV(buffer, 24, false);
    folderWav?.file(`${safeName}.wav`, wavBlob);

    // Encode 320k MP3
    const mp3Blob = encodeMP3(buffer, 320, false);
    folderMp3?.file(`${safeName}.mp3`, mp3Blob);
  }

  return await zip.generateAsync({ type: "blob" });
}
