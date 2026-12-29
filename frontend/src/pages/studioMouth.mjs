// Local amplitude envelope only. A full mix may also contain loud instruments.
// Store one float per 10 ms instead of keeping decoded audio during playback.
const RATE = 16000;
const HOP = RATE / 100;
const MAX_SECONDS = 600;
const clamp = x => Math.min(1, Math.max(0, x));

function opening(level, reference) {
  const floor = Math.max(0.001, reference * 0.018);
  return Math.sqrt(clamp((level - floor) / (reference - floor)));
}

export async function analyseMouth(buffer, active) {
  if (buffer.sampleRate !== RATE || !buffer.length || buffer.length > MAX_SECONDS * RATE) return null;
  const left = buffer.getChannelData(0);
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;
  const levels = new Float32Array(Math.ceil(left.length / HOP));
  for (let i = 0; i < levels.length; i++) {
    if (i % 400 === 0) {
      if (i) await new Promise(resolve => setTimeout(resolve, 0));
      if (!active()) return null;
    }
    // Add channel energies so opposite-polarity stereo does not cancel.
    let energy = 0;
    const start = i * HOP;
    const end = Math.min(start + HOP, left.length);
    for (let j = start; j < end; j++) energy += left[j] ** 2 + right[j] ** 2;
    levels[i] = Math.sqrt(energy / (2 * (end - start)));
  }
  const sorted = levels.slice().sort();
  const ref = Math.max(0.008, sorted[Math.floor(0.95 * sorted.length)], 0.16 * sorted[sorted.length - 1]);
  const curve = new Float32Array(levels.length);
  for (let i = 0; i < levels.length; i++) {
    // A centred triangular window softens transients without moving the peak.
    let sum = 0;
    for (let j = -3; j <= 3; j++) sum += (4 - Math.abs(j)) * (levels[i + j] || 0);
    curve[i] = opening(sum / 16, ref);
  }
  return { curve, duration: left.length / RATE };
}

export async function readMouth(file, duration, active) {
  if (!Number.isFinite(duration) || duration <= 0 || duration > MAX_SECONDS ||
      file.size > 64 * 1024 * 1024 || !window.OfflineAudioContext) return null;
  try {
    const bytes = await file.arrayBuffer();
    if (!active()) return null;
    const decoder = new window.OfflineAudioContext(1, 1, RATE);
    const buffer = await decoder.decodeAudioData(bytes);
    if (!active() || Math.abs(buffer.duration - duration) > 0.15) return null;
    return await analyseMouth(buffer, active);
  } catch {
    // Some formats are playable but cannot be decoded by Web Audio.
    return null;
  }
}

export function mouthAt(track, seconds, recording) {
  // Chromium MediaRecorder puts the captured picture ahead of its Opus audio.
  // During recording only, take the preceding 30 fps pose. Never shift the song.
  const t = seconds - (recording ? 1 / 30 : 0);
  if (!Number.isFinite(t) || t < 0 || t >= track.duration) return 0;
  const at = Math.max(0, t * 100 - 0.5);
  const i = Math.floor(at);
  const a = track.curve[i] || 0;
  return a + ((track.curve[i + 1] || 0) - a) * (at - i);
}

// Bounded fallback for long files, unsupported codecs and pending analysis.
export function liveMouth(analyser, samples, previous, delta) {
  analyser.getFloatTimeDomainData(samples);
  let power = 0;
  for (const value of samples) power += value * value;
  const target = opening(Math.sqrt(power / samples.length), 0.18);
  if (delta === 0) return previous;
  if (delta < 0 || delta > 0.15) return target;
  return previous + (target - previous) * (1 - Math.exp(-delta / (target > previous ? 0.018 : 0.04)));
}

// A guide is opt-in. Use an explicit suffix so file picker ordering never
// decides which recording will be heard or exported.
export function audioPair(files) {
  const list = Array.from(files || []);
  if (list.length === 1) return { file: list[0], guide: null };
  if (list.length !== 2) return null;
  const guides = list.filter(f => /\.(vocals|guide)\.[^.]+$/i.test(f.name));
  if (guides.length !== 1) return null;
  return { file: list.find(f => f !== guides[0]), guide: guides[0] };
}
