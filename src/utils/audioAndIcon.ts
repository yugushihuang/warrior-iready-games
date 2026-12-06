let audioCtx: AudioContext | null = null;

function ensureAudioContext(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    if (!audioCtx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function playBattleSfx(type: 'attack' | 'hurt' | 'victory' | 'correct' | 'jump'): void {
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'attack') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.22);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'hurt') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.28);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.31);
    } else if (type === 'jump') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.11);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (type === 'correct') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    } else if (type === 'victory') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554.37, now + 0.1);
      osc.frequency.setValueAtTime(659.25, now + 0.2);
      osc.frequency.setValueAtTime(880, now + 0.32);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.55);
      osc.start(now);
      osc.stop(now + 0.56);
    }
  } catch {
    // Ignore audio context restrictions
  }
}

export function playPianoTone(hz: number): void {
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hz, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.24, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
  } catch {
    playBattleSfx('correct');
  }
}

export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/____/g, 'blank')
    .replace(/\s+/g, ' ')
    .trim();
}

// =========================================================
// LOW-LATENCY STREAMING HUMAN VOICE ENGINE
// 1) Primary: /api/tts-stream (Gemini 3.8 TTS raw 24kHz PCM)
//    with progressive Web Audio playback + speculative prewarm
// 2) Fallback: /api/tts (unary WAV, e.g. Vercel serverless)
// 3) Offline fallback: browser speechSynthesis
// =========================================================

export const KID_COACH_VOICE_STYLE =
  'Warm, cheerful, gentle young female teacher talking clearly to a 7-year-old girl. Natural human voice, friendly smile, clear pronunciation, never robotic.';

const WORD_READER_STYLE =
  'Warm, clear, friendly elementary school teacher reading a word or sentence aloud to a 7-year-old girl. Natural, gentle, and easy to understand.';

const PCM_SAMPLE_RATE = 24000;
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

interface StreamCacheEntry {
  chunks: Float32Array[];
  done: boolean;
  error: Error | null;
  listeners: Set<() => void>;
}

const MAX_PCM_CACHE = 70;
const pcmStreamCache = new Map<string, StreamCacheEntry>();
const wavBlobCache = new Map<string, string>();

let sharedAudioEl: HTMLAudioElement | null = null;
let activePlaybackToken = 0;
const activeAudioSources = new Set<AudioBufferSourceNode>();

function getSharedAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!sharedAudioEl) {
    sharedAudioEl = new Audio();
    sharedAudioEl.preload = 'auto';
  }
  return sharedAudioEl;
}

function makeCacheKey(text: string, style: string, voiceName: string): string {
  return `${voiceName}::${style}::${text}`;
}

function touchPcmCache(key: string): StreamCacheEntry | undefined {
  const hit = pcmStreamCache.get(key);
  if (!hit) return undefined;
  pcmStreamCache.delete(key);
  pcmStreamCache.set(key, hit);
  return hit;
}

function storePcmCache(key: string, entry: StreamCacheEntry): void {
  if (pcmStreamCache.has(key)) {
    pcmStreamCache.delete(key);
  } else if (pcmStreamCache.size >= MAX_PCM_CACHE) {
    const oldest = pcmStreamCache.keys().next().value;
    if (oldest) pcmStreamCache.delete(oldest);
  }
  pcmStreamCache.set(key, entry);
}

function pcmBytesToFloat32(bytes: Uint8Array): Float32Array {
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const floats = new Float32Array(sampleCount);
  const view = new DataView(bytes.buffer, bytes.byteOffset, sampleCount * 2);
  for (let i = 0; i < sampleCount; i++) {
    floats[i] = view.getInt16(i * 2, true) / 32768;
  }
  return floats;
}

function notifyEntry(entry: StreamCacheEntry): void {
  entry.listeners.forEach((fn) => fn());
}

/**
 * Starts (or returns an existing) progressive PCM fetch from /api/tts-stream.
 * Multiple callers (e.g. prewarm + modal open) share the exact same live stream!
 */
function ensurePcmStream(
  rawText: string,
  style = KID_COACH_VOICE_STYLE,
  voiceName = 'Kore'
): StreamCacheEntry {
  const cleaned = stripHtml(rawText);
  const key = makeCacheKey(cleaned, style, voiceName);
  const existing = touchPcmCache(key);
  if (existing && !existing.error) {
    return existing;
  }

  const entry: StreamCacheEntry = {
    chunks: [],
    done: false,
    error: null,
    listeners: new Set(),
  };

  if (!cleaned) {
    entry.done = true;
    return entry;
  }

  storePcmCache(key, entry);

  void (async () => {
    try {
      const res = await fetch('/api/tts-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: cleaned, style, voiceName }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`Stream HTTP ${res.status}`);
      }

      const fmt = res.headers.get('x-audio-format') || '';
      if (!fmt.includes('pcm')) {
        throw new Error('Endpoint did not return raw PCM stream');
      }

      const reader = res.body.getReader();
      let leftover: number | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (!value || value.byteLength === 0) continue;

        let combined: Uint8Array;
        if (leftover !== null) {
          combined = new Uint8Array(value.byteLength + 1);
          combined[0] = leftover;
          combined.set(value, 1);
          leftover = null;
        } else {
          combined = value;
        }

        if (combined.byteLength % 2 === 1) {
          leftover = combined[combined.byteLength - 1];
          combined = combined.subarray(0, combined.byteLength - 1);
        }

        if (combined.byteLength >= 2) {
          const floats = pcmBytesToFloat32(combined);
          if (floats.length > 0) {
            entry.chunks.push(floats);
            notifyEntry(entry);
          }
        }
      }

      if (entry.chunks.length === 0) {
        throw new Error('Empty PCM stream');
      }
      entry.done = true;
      notifyEntry(entry);
    } catch (err) {
      entry.error = err instanceof Error ? err : new Error('PCM stream failed');
      entry.done = true;
      pcmStreamCache.delete(key);
      notifyEntry(entry);
    }
  })();

  return entry;
}

/**
 * Speculatively pre-warms speech segments the moment a wrong answer is clicked
 * (400-600ms before DetectiveModal opens) so audio starts almost instantly!
 */
export function prewarmSpeechSegments(
  segments: string[],
  style = KID_COACH_VOICE_STYLE,
  voiceName = 'Kore'
): void {
  try {
    segments.forEach((seg) => {
      const cleaned = stripHtml(seg);
      if (cleaned) {
        ensurePcmStream(cleaned, style, voiceName);
      }
    });
  } catch {
    // Ignore prewarm failures
  }
}

/**
 * Plays a StreamCacheEntry progressively through Web Audio API as chunks arrive.
 * Resolves when the last scheduled chunk finishes playing (or rejects to allow fallback).
 */
async function playPcmStreamEntry(
  entry: StreamCacheEntry,
  token: number,
  onFirstChunkScheduled?: () => void
): Promise<void> {
  const ctx = ensureAudioContext();
  if (!ctx) throw new Error('AudioContext unavailable');

  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      // Check state below
    }
  }
  if (ctx.state === 'suspended') {
    const err = new Error('Autoplay blocked');
    err.name = 'NotAllowedError';
    throw err;
  }

  return new Promise<void>((resolve, reject) => {
    let nextIdx = 0;
    let nextTime = ctx.currentTime + 0.03;
    let firstFired = false;
    let pendingSources = 0;
    let settled = false;

    const cleanup = () => {
      entry.listeners.delete(pump);
    };

    const finishOk = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };

    const finishErr = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const scheduleChunk = (floats: Float32Array) => {
      if (token !== activePlaybackToken) return;
      const buffer = ctx.createBuffer(1, floats.length, PCM_SAMPLE_RATE);
      buffer.copyToChannel(new Float32Array(floats), 0);

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);

      const startAt = Math.max(ctx.currentTime + 0.02, nextTime);
      nextTime = startAt + buffer.duration;

      pendingSources += 1;
      activeAudioSources.add(src);

      src.onended = () => {
        activeAudioSources.delete(src);
        pendingSources -= 1;
        if (token !== activePlaybackToken) {
          finishOk();
          return;
        }
        if (entry.done && nextIdx >= entry.chunks.length && pendingSources <= 0) {
          finishOk();
        }
      };

      src.start(startAt);

      if (!firstFired) {
        firstFired = true;
        onFirstChunkScheduled?.();
      }
    };

    const pump = () => {
      if (settled) return;
      if (token !== activePlaybackToken) {
        finishOk();
        return;
      }

      while (nextIdx < entry.chunks.length) {
        scheduleChunk(entry.chunks[nextIdx]);
        nextIdx += 1;
      }

      if (entry.done) {
        if (entry.error && !firstFired) {
          finishErr(entry.error);
          return;
        }
        if (pendingSources <= 0) {
          finishOk();
        }
      }
    };

    entry.listeners.add(pump);
    pump();
  });
}

async function fetchUnaryWavUrl(
  text: string,
  style = KID_COACH_VOICE_STYLE,
  voiceName = 'Kore'
): Promise<string> {
  const cleaned = stripHtml(text);
  const key = makeCacheKey(cleaned, style, voiceName);
  const cached = wavBlobCache.get(key);
  if (cached) return cached;

  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: cleaned, style, voiceName }),
  });
  if (!res.ok) throw new Error(`WAV TTS HTTP ${res.status}`);
  const blob = await res.blob();
  if (blob.size < 100) throw new Error('Empty WAV blob');
  const url = URL.createObjectURL(blob);
  wavBlobCache.set(key, url);
  return url;
}

async function playUnaryWavFallback(
  cleaned: string,
  style: string,
  voiceName: string,
  token: number,
  onStart?: () => void
): Promise<void> {
  const url = await fetchUnaryWavUrl(cleaned, style, voiceName);
  if (token !== activePlaybackToken) return;
  const audio = getSharedAudio();
  if (!audio) throw new Error('No audio element');

  return new Promise<void>((resolve, reject) => {
    audio.muted = false;
    audio.src = url;
    audio.playbackRate = 1;
    audio.onended = () => resolve();
    audio.onerror = () => reject(new Error('Audio element playback error'));

    void audio
      .play()
      .then(() => {
        if (token !== activePlaybackToken) {
          audio.pause();
          resolve();
          return;
        }
        onStart?.();
      })
      .catch((err) => reject(err));
  });
}

export function pickKidFriendlyVoice(): SpeechSynthesisVoice | null {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    const preferredNames = [
      'Samantha',
      'Karen',
      'Moira',
      'Ava',
      'Allison',
      'Google US English',
      'Microsoft Aria',
      'Microsoft Jenny',
      'Microsoft Zira',
    ];
    for (const name of preferredNames) {
      const match = voices.find(
        (v) => v.lang.toLowerCase().startsWith('en') && v.name.includes(name)
      );
      if (match) return match;
    }

    return (
      voices.find((v) => v.lang === 'en-US') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
      null
    );
  } catch {
    return null;
  }
}

export function unlockSpeechOnGesture(): void {
  try {
    // 1. Unlock Web Audio API context on direct tap (essential for instant streaming PCM on iPad Safari!)
    const ctx = ensureAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }

    // 2. Also unlock shared HTMLAudioElement for WAV fallback
    const audio = getSharedAudio();
    if (audio && audio.paused && !audio.src) {
      audio.src = SILENT_WAV_DATA_URI;
      audio.muted = true;
      void audio
        .play()
        .then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.muted = false;
        })
        .catch(() => {
          audio.muted = false;
        });
    }

    // 3. Touch speechSynthesis for offline fallback
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }
  } catch {
    // Ignore on unsupported browsers
  }
}

export function stopSpeech(): void {
  activePlaybackToken += 1;

  activeAudioSources.forEach((src) => {
    try {
      src.onended = null;
      src.stop();
    } catch {
      // Ignore already-stopped nodes
    }
  });
  activeAudioSources.clear();

  try {
    if (sharedAudioEl) {
      sharedAudioEl.onended = null;
      sharedAudioEl.onerror = null;
      sharedAudioEl.pause();
      sharedAudioEl.currentTime = 0;
    }
  } catch {
    // Ignore
  }

  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore
  }
}

function speakWithBrowserFallback(cleaned: string, rate = 0.9): void {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (!cleaned) return;
    const utter = new SpeechSynthesisUtterance(cleaned);
    const voice = pickKidFriendlyVoice();
    if (voice) utter.voice = voice;
    utter.lang = voice?.lang || 'en-US';
    utter.rate = rate;
    utter.pitch = 1.04;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore
  }
}

/**
 * Speaks a single word, syllable, or sentence with low-latency streaming human voice.
 */
export function speakText(rawHtmlOrText: string, rate = 0.92): void {
  const cleaned = stripHtml(rawHtmlOrText);
  if (!cleaned) return;

  stopSpeech();
  const token = activePlaybackToken;
  const entry = ensurePcmStream(cleaned, WORD_READER_STYLE, 'Kore');

  void playPcmStreamEntry(entry, token).catch(async () => {
    if (token !== activePlaybackToken) return;
    try {
      await playUnaryWavFallback(cleaned, WORD_READER_STYLE, 'Kore', token);
    } catch {
      if (token === activePlaybackToken) {
        speakWithBrowserFallback(cleaned, rate);
      }
    }
  });
}

export interface SpeakSequenceOptions {
  style?: string;
  voiceName?: string;
  rate?: number;
  pitch?: number;
  onLoadingChange?: (loading: boolean) => void;
  onSegmentStart?: (index: number) => void;
  onStart?: (source: 'human' | 'device') => void;
  onComplete?: () => void;
  onAutoplayBlocked?: () => void;
  onError?: () => void;
}

function playBrowserSequenceFallback(
  cleanedSegments: string[],
  token: number,
  options: SpeakSequenceOptions
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onError?.();
    return;
  }

  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }

  const voice = pickKidFriendlyVoice();
  const rate = options.rate ?? 0.9;
  const pitch = options.pitch ?? 1.04;
  let startedAny = false;

  const speakAt = (idx: number) => {
    if (token !== activePlaybackToken) return;
    if (idx >= cleanedSegments.length) {
      options.onComplete?.();
      return;
    }

    try {
      const utter = new SpeechSynthesisUtterance(cleanedSegments[idx]);
      if (voice) utter.voice = voice;
      utter.lang = voice?.lang || 'en-US';
      utter.rate = rate;
      utter.pitch = pitch;

      utter.onstart = () => {
        if (token !== activePlaybackToken) return;
        if (!startedAny) {
          startedAny = true;
          options.onLoadingChange?.(false);
          options.onStart?.('device');
        }
        options.onSegmentStart?.(idx);
      };

      utter.onend = () => {
        if (token !== activePlaybackToken) return;
        speakAt(idx + 1);
      };

      utter.onerror = (ev) => {
        if (token !== activePlaybackToken) return;
        if (ev.error === 'canceled' || ev.error === 'interrupted') return;
        options.onLoadingChange?.(false);
        options.onError?.();
      };

      window.speechSynthesis.speak(utter);
    } catch {
      if (token === activePlaybackToken) {
        options.onLoadingChange?.(false);
        options.onError?.();
      }
    }
  };

  speakAt(0);
}

/**
 * Streams a multi-segment spoken explanation with sub-second time-to-first-audio!
 * Uses /api/tts-stream progressive PCM playback, falling back to /api/tts WAV or browser TTS.
 */
export function speakSequence(
  segments: string[],
  options: SpeakSequenceOptions = {}
): () => void {
  const cleanedSegments = segments.map((s) => stripHtml(s)).filter(Boolean);
  stopSpeech();
  const token = activePlaybackToken;

  if (cleanedSegments.length === 0) {
    options.onError?.();
    return () => {};
  }

  const style = options.style ?? KID_COACH_VOICE_STYLE;
  const voiceName = options.voiceName ?? 'Kore';

  // Immediately kick off / attach to parallel streaming fetches for ALL segments!
  const entries = cleanedSegments.map((seg) =>
    ensurePcmStream(seg, style, voiceName)
  );

  // Only show loading spinner if chunk #0 isn't already buffered from prewarm/cache
  if (entries[0].chunks.length === 0) {
    options.onLoadingChange?.(true);
  }

  let startedAny = false;

  const markStarted = (idx: number) => {
    options.onLoadingChange?.(false);
    if (!startedAny) {
      startedAny = true;
      options.onStart?.('human');
    }
    options.onSegmentStart?.(idx);
  };

  void (async () => {
    for (let idx = 0; idx < cleanedSegments.length; idx++) {
      if (token !== activePlaybackToken) return;

      try {
        await playPcmStreamEntry(entries[idx], token, () => markStarted(idx));
      } catch (err) {
        if (token !== activePlaybackToken) return;
        const errName = err instanceof Error ? err.name : '';
        if (errName === 'NotAllowedError') {
          options.onLoadingChange?.(false);
          options.onAutoplayBlocked?.();
          return;
        }

        // Try unary /api/tts WAV fallback (e.g. on Vercel serverless)
        try {
          await playUnaryWavFallback(
            cleanedSegments[idx],
            style,
            voiceName,
            token,
            () => markStarted(idx)
          );
        } catch (wavErr) {
          if (token !== activePlaybackToken) return;
          const wavName = wavErr instanceof Error ? wavErr.name : '';
          if (wavName === 'NotAllowedError') {
            options.onLoadingChange?.(false);
            options.onAutoplayBlocked?.();
            return;
          }
          // Offline fallback to device speech for remaining segments
          options.onLoadingChange?.(false);
          playBrowserSequenceFallback(cleanedSegments.slice(idx), token, {
            ...options,
            onSegmentStart: (subIdx) => options.onSegmentStart?.(idx + subIdx),
          });
          return;
        }
      }
    }

    if (token === activePlaybackToken) {
      options.onLoadingChange?.(false);
      options.onComplete?.();
    }
  })();

  return () => {
    if (token === activePlaybackToken) {
      stopSpeech();
    }
  };
}

export function generateWarriorAppIcon(): string {
  return '/pwa-512x512.png';
}

export function downloadAppIcon(iconUrl = '/pwa-512x512.png'): boolean {
  const targetUrl = iconUrl || '/pwa-512x512.png';
  try {
    const a = document.createElement('a');
    a.href = targetUrl;
    a.download = 'warrior-quest-icon.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}
