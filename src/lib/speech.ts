// Sweet, realistic human-like neural Text-to-Speech engine using Gemini TTS (/api/tts)
// with flagship gemini-3.8-flash-tts (Zephyr voice).
// - Merges consecutive steps into large natural chunks (~1600 chars) so a full answer plays
//   continuously in 1–2 API calls (saving quota, faster playback, zero awkward gaps).
// - Splits ultra-long steps cleanly at sentence boundaries so EVERY word plays completely.
// - Synchronously unlocks a shared HTMLAudioElement inside the user click gesture so
//   Chrome, Safari, iOS, and iframes never block async audio playback.
// - Highlights each step smoothly in sync with audio progress via timeupdate.
// - Gracefully falls back to window.speechSynthesis only if the server voice is unavailable.

import { apiUrl } from './api';

export interface SpeechQueueCallbacks {
  onStepStart: (stepIndex: number) => void;
  onStepProgress?: (stepIndex: number, progress: number) => void;
  onBufferingChange?: (buffering: boolean) => void;
  onNotice?: (message: string | null) => void;
  onComplete: () => void;
  onError: (reason?: string) => void;
}

interface ChunkSegment {
  stepIndex: number;
  text: string;
  startRatio: number;
  endRatio: number;
}

export interface SpeechChunk {
  text: string;
  segments: ChunkSegment[];
}

// Tiny valid 1-sample silent WAV used solely to unlock browser autoplay permission on tap.
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

// Group up to ~1600 chars per neural TTS call so normal explanations are 1 continuous
// recording and long multi-paragraph answers are only 2–3 seamless calls.
const MAX_TTS_CHUNK_CHARS = 1600;

const audioCache = new Map<string, string>(); // key -> blob URL
const inflightRequests = new Map<string, Promise<string>>();
const liveUtterances = new Set<SpeechSynthesisUtterance>();

let cachedVoices: SpeechSynthesisVoice[] = [];
let activeToken = 0;
let queueActive = false;
let isPausedState = false;
let sharedAudio: HTMLAudioElement | null = null;
let audioUnlocked = false;
let activeFallbackMode = false;

function getSharedAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = 'auto';
  }
  return sharedAudio;
}

// Must be called synchronously inside the user's click/tap handler before any await.
function unlockAudioElement(): void {
  const audio = getSharedAudio();
  if (!audio || audioUnlocked) return;
  try {
    audio.src = SILENT_WAV_DATA_URI;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        audioUnlocked = true;
      }).catch(() => {
        // Will retry play() when real audio arrives
      });
    }
  } catch {
    // Ignore unlock errors
  }
}

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) cachedVoices = voices;
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  if (typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
  }
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function isBengaliText(text: string): boolean {
  return /[\u0980-\u09FF]/.test(text);
}

function detectFallbackLangFromText(text: string, fallbackLang: string): string {
  if (/[\u0980-\u09FF]/.test(text)) return 'bn-IN';
  if (/[\u0900-\u097F]/.test(text)) return fallbackLang.toLowerCase().startsWith('mr') ? 'mr-IN' : 'hi-IN';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN';
  if (/[\u0600-\u06FF]/.test(text)) {
    if (fallbackLang.toLowerCase().startsWith('ur') || /[\u0679\u0688\u0691\u06BA\u06D2]/.test(text)) return 'ur-PK';
    return 'ar-SA';
  }
  if (/[\u0400-\u04FF]/.test(text)) return 'ru-RU';
  if (/[\u3040-\u30FF]/.test(text)) return 'ja-JP';
  if (/[\uAC00-\uD7AF]/.test(text)) return 'ko-KR';
  if (/[\u4E00-\u9FFF]/.test(text)) return 'zh-CN';
  return fallbackLang || 'en-US';
}

function pickFallbackVoice(speechLang: string, sampleText: string): SpeechSynthesisVoice | null {
  const voices = refreshVoices();
  if (voices.length === 0) return null;

  const target = detectFallbackLangFromText(sampleText, speechLang).toLowerCase();
  const baseLang = target.split('-')[0];
  const needsBengali = baseLang === 'bn' || isBengaliText(sampleText);
  const lower = (v: SpeechSynthesisVoice) => v.name.toLowerCase();
  const vLang = (v: SpeechSynthesisVoice) => v.lang.toLowerCase();

  if (needsBengali) {
    return (
      voices.find((v) => lower(v).includes('google বাংলা') || lower(v).includes('google bangla')) ??
      voices.find((v) => lower(v).includes('google') && vLang(v).startsWith('bn')) ??
      voices.find((v) => vLang(v).startsWith('bn')) ??
      null
    );
  }

  if (baseLang === 'en') {
    return (
      voices.find((v) => lower(v).includes('microsoft neerja')) ??
      voices.find((v) => lower(v).includes('google uk english female')) ??
      voices.find((v) => lower(v).includes('google') && vLang(v).startsWith('en')) ??
      voices.find((v) => vLang(v).startsWith('en')) ??
      null
    );
  }

  return (
    voices.find((v) => vLang(v) === target) ??
    voices.find((v) => vLang(v).startsWith(`${baseLang}-`)) ??
    voices.find((v) => vLang(v).startsWith(baseLang)) ??
    null
  );
}

function splitLongTextAtSentences(text: string, maxLen: number): string[] {
  if (text.length <= maxLen) return [text];
  const sentences = text
    .split(/(?<=[।.?!;])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const grouped: string[] = [];
  let current = '';

  const pushOversized = (item: string) => {
    const words = item.split(/\s+/);
    let line = '';
    for (const word of words) {
      if (!line) {
        line = word;
      } else if (line.length + 1 + word.length <= maxLen) {
        line = `${line} ${word}`;
      } else {
        grouped.push(line);
        line = word;
      }
    }
    if (line) grouped.push(line);
  };

  for (const s of sentences) {
    if (s.length > maxLen) {
      if (current) {
        grouped.push(current);
        current = '';
      }
      pushOversized(s);
      continue;
    }
    if (!current) {
      current = s;
    } else if (current.length + 1 + s.length <= maxLen) {
      current = `${current} ${s}`;
    } else {
      grouped.push(current);
      current = s;
    }
  }
  if (current) grouped.push(current);
  return grouped;
}

function finalizeChunk(items: Array<{ stepIndex: number; text: string }>): SpeechChunk {
  const joined = items.map((item) => item.text).join(' ');
  const totalChars = Math.max(
    1,
    items.reduce((sum, item) => sum + item.text.length + 1, 0),
  );
  let cursor = 0;
  const segments: ChunkSegment[] = items.map((item) => {
    const weight = item.text.length + 1;
    const startRatio = cursor / totalChars;
    cursor += weight;
    const endRatio = Math.min(1, cursor / totalChars);
    return {
      stepIndex: item.stepIndex,
      text: item.text,
      startRatio,
      endRatio,
    };
  });
  return { text: joined, segments };
}

/**
 * Merges consecutive steps into continuous chunks up to MAX_TTS_CHUNK_CHARS so
 * the neural voice speaks naturally across lines using minimal API calls, while
 * splitting any oversized step cleanly so no part of a long answer is ever dropped.
 */
export function buildSpeechChunks(steps: string[], startIndex: number): SpeechChunk[] {
  const units: Array<{ stepIndex: number; text: string }> = [];
  for (let idx = Math.max(0, startIndex); idx < steps.length; idx++) {
    const cleaned = steps[idx]
      .replace(/[*#`_~]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleaned) continue;
    const pieces = splitLongTextAtSentences(cleaned, MAX_TTS_CHUNK_CHARS);
    for (const piece of pieces) {
      units.push({ stepIndex: idx, text: piece });
    }
  }

  const chunks: SpeechChunk[] = [];
  let bucket: Array<{ stepIndex: number; text: string }> = [];
  let bucketLen = 0;

  for (const unit of units) {
    const nextLen = bucketLen === 0 ? unit.text.length : bucketLen + 1 + unit.text.length;
    if (bucket.length > 0 && nextLen > MAX_TTS_CHUNK_CHARS) {
      chunks.push(finalizeChunk(bucket));
      bucket = [unit];
      bucketLen = unit.text.length;
    } else {
      bucket.push(unit);
      bucketLen = nextLen;
    }
  }
  if (bucket.length > 0) {
    chunks.push(finalizeChunk(bucket));
  }
  return chunks;
}

function makeCacheKey(text: string, speechLang: string, subject?: string): string {
  return `zephyr_v3|${speechLang}|${subject || ''}|${text.trim()}`;
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return URL.createObjectURL(new Blob([bytes], { type: mimeType || 'audio/wav' }));
}

export async function fetchTtsAudioUrl(
  text: string,
  speechLang: string,
  subject?: string,
): Promise<string> {
  const cleanText = text.replace(/[*#`_~]/g, '').trim();
  const key = makeCacheKey(cleanText, speechLang, subject);

  const cached = audioCache.get(key);
  if (cached) return cached;

  const inflight = inflightRequests.get(key);
  if (inflight) return inflight;

  const requestPromise = (async () => {
    try {
      const res = await fetch(apiUrl('/api/tts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: cleanText, speechLang, subject }),
      });

      const rawText = await res.text();
      if (!res.ok) {
        let serverMsg = `TTS failed (${res.status})`;
        try {
          const errJson = rawText ? (JSON.parse(rawText) as { error?: string }) : {};
          if (errJson?.error) serverMsg = errJson.error;
        } catch {
          // Ignore parse error
        }
        throw new Error(serverMsg);
      }

      let data: { audioBase64?: string; mimeType?: string } = {};
      try {
        data = rawText ? (JSON.parse(rawText) as typeof data) : {};
      } catch {
        throw new Error('Invalid TTS response');
      }

      if (!data?.audioBase64) {
        throw new Error('Missing audio data');
      }

      const url = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
      if (audioCache.size > 40) {
        const oldestKey = audioCache.keys().next().value;
        if (oldestKey) {
          const oldUrl = audioCache.get(oldestKey);
          if (oldUrl && oldUrl.startsWith('blob:')) URL.revokeObjectURL(oldUrl);
          audioCache.delete(oldestKey);
        }
      }
      audioCache.set(key, url);
      return url;
    } finally {
      inflightRequests.delete(key);
    }
  })();

  inflightRequests.set(key, requestPromise);
  return requestPromise;
}

export function stopAllSpeech(): void {
  activeToken += 1;
  queueActive = false;
  isPausedState = false;
  activeFallbackMode = false;
  liveUtterances.clear();

  if (sharedAudio) {
    try {
      sharedAudio.onended = null;
      sharedAudio.onerror = null;
      sharedAudio.ontimeupdate = null;
      sharedAudio.pause();
      sharedAudio.currentTime = 0;
    } catch {
      // Ignore
    }
  }

  if (isSpeechSupported()) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending || window.speechSynthesis.paused) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore
    }
  }
}

export function pauseActiveSpeech(): boolean {
  if (!activeFallbackMode && sharedAudio && !sharedAudio.paused && sharedAudio.src !== SILENT_WAV_DATA_URI) {
    try {
      sharedAudio.pause();
      isPausedState = true;
      return true;
    } catch {
      return false;
    }
  }

  if (isSpeechSupported() && queueActive && activeFallbackMode) {
    try {
      window.speechSynthesis.pause();
      isPausedState = true;
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function resumeActiveSpeech(): boolean {
  if (
    !activeFallbackMode &&
    sharedAudio &&
    sharedAudio.paused &&
    sharedAudio.src &&
    sharedAudio.src !== SILENT_WAV_DATA_URI &&
    !sharedAudio.ended
  ) {
    sharedAudio.play().catch(() => {});
    isPausedState = false;
    return true;
  }

  if (isSpeechSupported() && isPausedState && activeFallbackMode) {
    try {
      window.speechSynthesis.resume();
      isPausedState = false;
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

function speakSegmentsNativeFallback(
  segments: ChunkSegment[],
  speechLang: string,
  token: number,
  reportStep: (stepIndex: number) => void,
  onEnd: () => void,
  onFail: () => void,
): void {
  if (token !== activeToken || !isSpeechSupported()) {
    onFail();
    return;
  }

  activeFallbackMode = true;

  // Flatten segments into short browser-safe sentences (~180 chars) so Chromium never cuts off
  const shortItems: Array<{ stepIndex: number; text: string }> = [];
  for (const seg of segments) {
    const pieces = splitLongTextAtSentences(seg.text, 180);
    for (const p of pieces) {
      shortItems.push({ stepIndex: seg.stepIndex, text: p });
    }
  }

  if (shortItems.length === 0) {
    onEnd();
    return;
  }

  const speakOne = (i: number) => {
    if (token !== activeToken || !queueActive) return;
    if (i >= shortItems.length) {
      activeFallbackMode = false;
      onEnd();
      return;
    }

    const item = shortItems[i];
    reportStep(item.stepIndex);
    const voice = pickFallbackVoice(speechLang, item.text);
    const utterance = new SpeechSynthesisUtterance(item.text);
    utterance.lang = voice?.lang || detectFallbackLangFromText(item.text, speechLang);
    if (voice) utterance.voice = voice;
    utterance.rate = 0.96;
    utterance.pitch = 1.03;
    utterance.volume = 1.0;

    let finished = false;
    utterance.onend = () => {
      liveUtterances.delete(utterance);
      if (finished || token !== activeToken) return;
      finished = true;
      speakOne(i + 1);
    };
    utterance.onerror = (e) => {
      liveUtterances.delete(utterance);
      if (finished || token !== activeToken) return;
      if (e.error === 'canceled' || e.error === 'interrupted') return;
      finished = true;
      onFail();
    };

    liveUtterances.add(utterance);
    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      liveUtterances.delete(utterance);
      onFail();
    }
  };

  // Tiny yield avoids Chromium silently dropping speak() right after cancel()
  window.setTimeout(() => speakOne(0), 60);
}

/**
 * Plays the ENTIRE explanation from startIndex to the very last word using Gemini's
 * flagship sweet, realistic human-like neural voice (Zephyr).
 */
export function speakStepsQueued(
  steps: string[],
  startIndex: number,
  speechLang: string,
  subject: string | undefined,
  callbacks: SpeechQueueCallbacks,
): boolean {
  stopAllSpeech();
  // Synchronously unlock audio playback inside the user click gesture!
  unlockAudioElement();

  const chunks = buildSpeechChunks(steps, startIndex);
  if (chunks.length === 0) {
    callbacks.onComplete();
    return true;
  }

  const token = activeToken;
  queueActive = true;
  isPausedState = false;
  activeFallbackMode = false;

  let lastReportedStep = -1;
  const reportStep = (stepIndex: number) => {
    if (token !== activeToken) return;
    if (stepIndex !== lastReportedStep) {
      lastReportedStep = stepIndex;
      callbacks.onStepStart(stepIndex);
    }
  };

  const playChunk = async (chunkIdx: number) => {
    if (token !== activeToken || !queueActive) return;

    if (chunkIdx >= chunks.length) {
      queueActive = false;
      isPausedState = false;
      callbacks.onBufferingChange?.(false);
      callbacks.onComplete();
      return;
    }

    const chunk = chunks[chunkIdx];
    const firstStepIdx = chunk.segments[0]?.stepIndex ?? startIndex;
    reportStep(firstStepIdx);

    const key = makeCacheKey(chunk.text, speechLang, subject);
    const alreadyCached = audioCache.has(key);
    if (!alreadyCached) {
      callbacks.onBufferingChange?.(true);
    }

    try {
      const url = await fetchTtsAudioUrl(chunk.text, speechLang, subject);
      if (token !== activeToken || !queueActive) return;

      const audio = getSharedAudio();
      if (!audio) {
        throw new Error('Audio element unavailable');
      }

      callbacks.onBufferingChange?.(false);
      callbacks.onNotice?.(null);

      // Cleanly replace source on the already-unlocked sharedAudio element
      audio.onended = null;
      audio.onerror = null;
      audio.ontimeupdate = null;
      audio.src = url;
      audio.currentTime = 0;

      // Sync step highlighting & exact intra-step 3D animation progress directly to real voice audio
      audio.ontimeupdate = () => {
        if (token !== activeToken || !queueActive) return;
        const dur = audio.duration;
        if (!dur || !Number.isFinite(dur) || dur <= 0) return;
        const progress = Math.min(0.9999, Math.max(0, audio.currentTime / dur));
        for (const seg of chunk.segments) {
          if (progress >= seg.startRatio && progress < seg.endRatio) {
            reportStep(seg.stepIndex);
            const segSpan = Math.max(0.001, seg.endRatio - seg.startRatio);
            const segProg = Math.min(1, Math.max(0, (progress - seg.startRatio) / segSpan));
            callbacks.onStepProgress?.(seg.stepIndex, segProg);
            break;
          }
        }
      };

      audio.onended = () => {
        audio.ontimeupdate = null;
        if (token !== activeToken || !queueActive) return;
        playChunk(chunkIdx + 1);
      };

      audio.onerror = () => {
        audio.ontimeupdate = null;
        if (token !== activeToken || !queueActive) return;
        speakSegmentsNativeFallback(
          chunk.segments,
          speechLang,
          token,
          reportStep,
          () => playChunk(chunkIdx + 1),
          () => {
            queueActive = false;
            callbacks.onBufferingChange?.(false);
            callbacks.onError('audio-playback-failed');
          },
        );
      };

      await audio.play();
      audioUnlocked = true;

      // Prefetch ONLY the single next chunk AFTER playback has actually started
      const nextChunk = chunks[chunkIdx + 1];
      if (nextChunk) {
        fetchTtsAudioUrl(nextChunk.text, speechLang, subject).catch(() => {});
      }
    } catch (err) {
      if (token !== activeToken || !queueActive) return;
      callbacks.onBufferingChange?.(false);
      const errMsg = err instanceof Error ? err.message : '';
      if (errMsg.toLowerCase().includes('quota') || errMsg.includes('429')) {
        callbacks.onNotice?.('Voice busy — using device voice.');
      }
      speakSegmentsNativeFallback(
        chunk.segments,
        speechLang,
        token,
        reportStep,
        () => playChunk(chunkIdx + 1),
        () => {
          queueActive = false;
          callbacks.onError('tts-unavailable');
        },
      );
    }
  };

  playChunk(0);
  return true;
}
