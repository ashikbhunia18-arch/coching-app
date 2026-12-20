// Audio playback utility combining server-side Gemini TTS (audio/wav)
// with in-memory caching and a safe browser speechSynthesis fallback.

const audioCache = new Map<string, string>(); // key -> objectUrl or dataUrl
let activeAudio: HTMLAudioElement | null = null;
let fallbackActive = false;

function makeCacheKey(text: string, speechLang: string, subject?: string): string {
  return `${speechLang}|${subject || ''}|${text.trim()}`;
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

export async function fetchTtsAudioUrl(
  text: string,
  speechLang: string,
  subject?: string,
  signal?: AbortSignal,
): Promise<string> {
  const cleanText = text.replace(/[*#`_~]/g, '').trim();
  const key = makeCacheKey(cleanText, speechLang, subject);
  const cached = audioCache.get(key);
  if (cached) return cached;

  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: cleanText, speechLang, subject }),
    signal,
  });

  if (!res.ok) {
    throw new Error('TTS request failed');
  }

  const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
  if (!data?.audioBase64) {
    throw new Error('Missing audio payload');
  }

  const url = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
  // Bound cache size to avoid memory growth
  if (audioCache.size > 60) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey) {
      const oldUrl = audioCache.get(oldestKey);
      if (oldUrl && oldUrl.startsWith('blob:')) URL.revokeObjectURL(oldUrl);
      audioCache.delete(oldestKey);
    }
  }
  audioCache.set(key, url);
  return url;
}

export function prefetchTtsLine(text: string, speechLang: string, subject?: string): void {
  if (!text?.trim()) return;
  const key = makeCacheKey(text.replace(/[*#`_~]/g, '').trim(), speechLang, subject);
  if (audioCache.has(key)) return;
  fetchTtsAudioUrl(text, speechLang, subject).catch(() => {
    // Silent prefetch failure; real playback handles fallback
  });
}

export function stopAllSpeech(): void {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
      activeAudio.onended = null;
      activeAudio.onerror = null;
    } catch {
      // Ignore
    }
    activeAudio = null;
  }

  if (fallbackActive && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
    fallbackActive = false;
  } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export function pauseActiveSpeech(): boolean {
  if (activeAudio && !activeAudio.paused) {
    try {
      activeAudio.pause();
      return true;
    } catch {
      return false;
    }
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
    try {
      window.speechSynthesis.pause();
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function resumeActiveSpeech(): boolean {
  if (activeAudio && activeAudio.paused && activeAudio.currentTime > 0 && !activeAudio.ended) {
    activeAudio.play().catch(() => {});
    return true;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.paused) {
    try {
      window.speechSynthesis.resume();
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function playAudioUrl(
  url: string,
  onEnd: () => void,
  onError: () => void,
): HTMLAudioElement {
  stopAllSpeech();
  const audio = new Audio(url);
  audio.preload = 'auto';
  activeAudio = audio;

  audio.onended = () => {
    if (activeAudio === audio) {
      activeAudio = null;
      onEnd();
    }
  };

  audio.onerror = () => {
    if (activeAudio === audio) {
      activeAudio = null;
      onError();
    }
  };

  audio.play().catch(() => {
    if (activeAudio === audio) {
      activeAudio = null;
      onError();
    }
  });

  return audio;
}

function pickVoiceForLanguage(speechLang: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const target = speechLang.toLowerCase();
  const baseLang = target.split('-')[0];
  return (
    voices.find((v) => v.lang.toLowerCase() === target) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(`${baseLang}-`)) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(baseLang)) ??
    null
  );
}

export function speakLineFallback(
  text: string,
  speechLang: string,
  onEnd: () => void,
  onError: () => void,
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onError();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[*#`_~]/g, '').trim();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = speechLang;
    utterance.rate = 0.96;

    const voice = pickVoiceForLanguage(speechLang);
    if (voice) utterance.voice = voice;

    fallbackActive = true;
    utterance.onend = () => {
      fallbackActive = false;
      onEnd();
    };
    utterance.onerror = (e) => {
      fallbackActive = false;
      if (e.error === 'canceled' || e.error === 'interrupted') return;
      onError();
    };

    window.setTimeout(() => {
      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        fallbackActive = false;
        onError();
      }
    }, 60);

    return true;
  } catch {
    fallbackActive = false;
    onError();
    return false;
  }
}
