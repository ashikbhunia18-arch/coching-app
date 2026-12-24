import { GoogleGenAI } from '@google/genai';

export interface HandlerResult {
  status: number;
  payload: Record<string, unknown>;
}

export interface VercelLikeRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

export interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
  setHeader?: (name: string, value: string) => void;
  end?: () => void;
}

const STATIC_ALLOWED_ORIGINS = new Set([
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'ionic://localhost',
  'https://coching-app-tawny.vercel.app',
]);

function isAllowedCorsOrigin(origin: string): boolean {
  if (!origin) return false;
  if (STATIC_ALLOWED_ORIGINS.has(origin)) return true;
  if (process.env.APP_URL && origin === process.env.APP_URL.replace(/\/+$/, '')) return true;
  if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  return false;
}

/**
 * Sets CORS headers for web and Capacitor APK clients.
 * Returns true if the request was an OPTIONS preflight and has been completed.
 */
export function applyCors(req: VercelLikeRequest, res: VercelLikeResponse): boolean {
  const rawOrigin = req.headers?.origin;
  const origin = Array.isArray(rawOrigin) ? rawOrigin[0] : rawOrigin || '';

  if (origin && isAllowedCorsOrigin(origin)) {
    res.setHeader?.('Access-Control-Allow-Origin', origin);
    res.setHeader?.('Vary', 'Origin');
  }
  res.setHeader?.('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader?.('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader?.('Access-Control-Max-Age', '86400');

  if (req.method === 'OPTIONS') {
    const resp = res.status(204);
    if (resp.end) {
      resp.end();
    } else {
      resp.json({});
    }
    return true;
  }
  return false;
}

export const MODEL = 'gemini-helium';
export const FAST_MODEL = 'gemini-3.5-flash-lite';
export const TTS_MODEL = 'gemini-3.8-flash-tts';
export const TTS_FALLBACK_MODEL = 'gemini-3.8-flash-lite-tts';

let cachedKey = '';
let cachedAi: GoogleGenAI | null = null;
let cachedAudioAi: GoogleGenAI | null = null;

// In-memory TTS cache (saves quota & makes replays instant) and 429 cooldown tracker
const ttsCache = new Map<string, { audioBase64: string; mimeType: string; speechLang: string }>();
const ttsModelCooldownUntil = new Map<string, number>();
const videoPlanCache = new Map<string, Record<string, unknown>>();

function getAiClients(): { ai: GoogleGenAI; audioAi: GoogleGenAI } {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!cachedAi || !cachedAudioAi || cachedKey !== apiKey) {
    cachedKey = apiKey;
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' }, timeout: 25000 },
    });
  }
  return { ai: cachedAi, audioAi: cachedAudioAi };
}

export function parseRequestBody(body: unknown): Record<string, unknown> {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return typeof body === 'object' ? (body as Record<string, unknown>) : {};
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isBengaliSubject(subject: string): boolean {
  const s = (subject || '').toLowerCase();
  return s.includes('bengali') || s.includes('bangla') || s.includes('বাংলা');
}

function isEnglishSubject(subject: string): boolean {
  const s = (subject || '').toLowerCase().trim();
  return s === 'english' || s.startsWith('english ') || s.includes('(english)');
}

const SUPPORTED_LANG_CODES = new Set([
  'bn', 'en', 'hi', 'es', 'ar', 'fr', 'de', 'pt', 'ru',
  'ja', 'ko', 'zh', 'ta', 'te', 'mr', 'ur', 'it', 'tr',
]);

function detectSpeechLangFromText(
  text: string,
  requestedSpeechLang: string,
  subject: string,
): { speechLang: string; langName: string } {
  if (isBengaliSubject(subject)) {
    return { speechLang: 'bn-IN', langName: 'Bengali' };
  }
  if (isEnglishSubject(subject)) {
    return { speechLang: 'en-US', langName: 'English' };
  }
  if (/[\u0980-\u09FF]/.test(text)) {
    return { speechLang: 'bn-IN', langName: 'Bengali' };
  }
  if (/[\u0900-\u097F]/.test(text)) {
    return requestedSpeechLang === 'mr-IN'
      ? { speechLang: 'mr-IN', langName: 'Marathi' }
      : { speechLang: 'hi-IN', langName: 'Hindi' };
  }
  if (/[\u0B80-\u0BFF]/.test(text)) return { speechLang: 'ta-IN', langName: 'Tamil' };
  if (/[\u0C00-\u0C7F]/.test(text)) return { speechLang: 'te-IN', langName: 'Telugu' };
  if (/[\u0600-\u06FF]/.test(text)) {
    if (requestedSpeechLang === 'ur-PK' || /[\u0679\u0688\u0691\u06BA\u06D2]/.test(text)) {
      return { speechLang: 'ur-PK', langName: 'Urdu' };
    }
    return { speechLang: 'ar-SA', langName: 'Arabic' };
  }
  if (/[\u0400-\u04FF]/.test(text)) return { speechLang: 'ru-RU', langName: 'Russian' };
  if (/[\u3040-\u30FF]/.test(text)) return { speechLang: 'ja-JP', langName: 'Japanese' };
  if (/[\uAC00-\uD7AF]/.test(text)) return { speechLang: 'ko-KR', langName: 'Korean' };
  if (/[\u4E00-\u9FFF]/.test(text)) return { speechLang: 'zh-CN', langName: 'Chinese' };

  const codeToLabel: Record<string, string> = {
    'en-US': 'English',
    'bn-IN': 'Bengali',
    'hi-IN': 'Hindi',
    'es-ES': 'Spanish',
    'ar-SA': 'Arabic',
    'fr-FR': 'French',
    'de-DE': 'German',
    'pt-BR': 'Portuguese',
    'ru-RU': 'Russian',
    'ja-JP': 'Japanese',
    'ko-KR': 'Korean',
    'zh-CN': 'Chinese',
    'ta-IN': 'Tamil',
    'te-IN': 'Telugu',
    'mr-IN': 'Marathi',
    'ur-PK': 'Urdu',
    'it-IT': 'Italian',
    'tr-TR': 'Turkish',
  };
  const safeLang = requestedSpeechLang && codeToLabel[requestedSpeechLang] ? requestedSpeechLang : 'en-US';
  return { speechLang: safeLang, langName: codeToLabel[safeLang] || 'English' };
}

function detectCodeFromText(text: string, fallbackCode: string): string {
  if (/[\u0980-\u09FF]/.test(text)) return 'bn';
  if (/[\u0900-\u097F]/.test(text)) return fallbackCode === 'mr' ? 'mr' : 'hi';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0600-\u06FF]/.test(text)) {
    if (fallbackCode === 'ur' || /[\u0679\u0688\u0691\u06BA\u06D2]/.test(text)) return 'ur';
    return 'ar';
  }
  if (/[\u0400-\u04FF]/.test(text)) return 'ru';
  if (/[\u3040-\u30FF]/.test(text)) return 'ja';
  if (/[\uAC00-\uD7AF]/.test(text)) return 'ko';
  if (/[\u4E00-\u9FFF]/.test(text)) return 'zh';
  return SUPPORTED_LANG_CODES.has(fallbackCode) ? fallbackCode : 'en';
}

function resolveResponseLanguage(subject: string, requestedLang: string): {
  languageLabel: string;
  forceBengaliRule: string;
} {
  if (isBengaliSubject(subject)) {
    return {
      languageLabel: 'Bengali (বাংলা)',
      forceBengaliRule:
        'MANDATORY BENGALI SCRIPT RULE: This is the Bengali (বাংলা) subject. Regardless of any other selected app language or if the student typed in English/Banglish letters, you MUST write EVERY single word strictly in Bengali script (বাংলা). Never reply in English.',
    };
  }
  if (isEnglishSubject(subject)) {
    return {
      languageLabel: 'English',
      forceBengaliRule:
        'MANDATORY ENGLISH LANGUAGE RULE: This is the English subject. Regardless of any other selected app language or if the student typed in Bengali/Hindi letters, you MUST write EVERY single word strictly in clear English.',
    };
  }
  const clean = sanitizeString(requestedLang, 60) || 'English';
  return {
    languageLabel: clean,
    forceBengaliRule: `CRITICAL LANGUAGE RULE: Write EVERY single word of your response strictly in ${clean}. Do NOT mix English unless referring to standard mathematical symbols, chemical formulas, or proper nouns requested by the student.`,
  };
}

function getRoleLabel(academicLevel: string): string {
  if (academicLevel === 'JEE') return 'JEE Main (Paper 1) / NCERT';
  if (academicLevel === 'NEET') return 'NEET (UG) / NCERT';
  if (academicLevel === 'Class 11' || academicLevel === 'Class 12') return 'WBCHSE Semester System';
  return 'WBBSE';
}

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const msg = err instanceof Error ? err.message : String(err);
      const isRateLimit = status === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
      // Never retry quota / rate-limit errors — retrying wastes quota and stalls the response.
      if (!isRateLimit && attempt < maxRetries && (status === 503 || !status)) {
        await new Promise((r) => setTimeout(r, 300 * Math.pow(2, attempt)));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

function formatApiError(err: unknown): HandlerResult {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('401')) {
    return {
      status: 500,
      payload: {
        error:
          'Please check that GEMINI_API_KEY is configured properly in your environment variables.',
      },
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      payload: { error: 'AI service quota is temporarily busy. Please try again in a moment.' },
    };
  }
  return {
    status: 500,
    payload: { error: 'Unable to generate an AI response right now. Please try again.' },
  };
}

function extractJsonText(rawText: string | undefined): string {
  if (!rawText) return '';
  const trimmed = rawText.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

export async function handleSolve(rawBody: unknown): Promise<HandlerResult> {
  try {
    const body = parseRequestBody(rawBody);
    const question = sanitizeString(body.question, 2000);
    const subject = sanitizeString(body.subject, 80);
    const academicLevel = sanitizeString(body.academicLevel, 40);
    const stream = sanitizeString(body.stream, 40);
    const semester = sanitizeString(body.semester, 32);
    const syllabusContext = sanitizeString(body.syllabusContext, 3500);
    const languageName = sanitizeString(body.languageName, 60) || 'English';
    const rawLangCode = sanitizeString(body.languageCode, 10).toLowerCase();
    const fallbackLangCode = SUPPORTED_LANG_CODES.has(rawLangCode) ? rawLangCode : 'en';

    if (!question || !subject) {
      return {
        status: 400,
        payload: { error: 'Please provide both a subject and a question.' },
      };
    }

    if (!process.env.GEMINI_API_KEY) {
      return {
        status: 500,
        payload: {
          error:
            'GEMINI_API_KEY is not configured. Please add GEMINI_API_KEY in Vercel Project Settings > Environment Variables.',
        },
      };
    }

    const { ai } = getAiClients();
    const isBnSubj = isBengaliSubject(subject);
    const { languageLabel } = resolveResponseLanguage(subject, languageName);
    const baseContext =
      stream && stream !== 'None' ? `${academicLevel} (${stream})` : academicLevel || 'School';
    const contextLabel = semester ? `${baseContext} — ${semester}` : baseContext;
    const roleLabel = getRoleLabel(academicLevel);

    const languageRule = isBnSubj
      ? 'MANDATORY BENGALI SCRIPT RULE: This is the Bengali (বাংলা) subject. Regardless of the selected app language or if the student typed in English/Banglish letters, you MUST write EVERY single word strictly in Bengali script (বাংলা) and return "languageCode": "bn".'
      : [
          'AUTOMATIC QUESTION-LANGUAGE MATCHING RULE (HIGHEST PRIORITY):',
          'Ignore the selected app language whenever the Student Question is written in a different language!',
          '- Detect the EXACT language of the Student Question (including Romanized/transliterated text).',
          '- If the question is in Bengali script or Banglish (Bengali written in English letters), reply 100% strictly in Bengali script (বাংলা) and set "languageCode": "bn".',
          '- If the question is in Hindi script or Hinglish (Hindi written in English letters), reply 100% strictly in Hindi script (हिन्दी) and set "languageCode": "hi".',
          '- If the question is in English, reply 100% strictly in English and set "languageCode": "en".',
          '- If the question is in any other language (Spanish es, French fr, German de, Arabic ar, Urdu ur, Tamil ta, Telugu te, Marathi mr, Portuguese pt, Russian ru, Japanese ja, Korean ko, Chinese zh, Italian it, Turkish tr), reply 100% strictly in that exact language and native script, and return its matching 2-letter ISO code in "languageCode".',
          `- ONLY if the question contains purely numbers, formulas, or symbols with no words of any language, use the fallback app language: ${languageLabel} ("languageCode": "${fallbackLangCode}").`,
          'Do NOT mix languages in your answer except for standard mathematical symbols, chemical formulas, or proper nouns.',
        ].join('\n');

    const systemInstruction = [
      `You are a calm, expert ${roleLabel} teacher helping a student in ${contextLabel} with ${subject}.`,
      languageRule,
      syllabusContext
        ? `OFFICIAL PRESCRIBED SYLLABUS (base your answer strictly on these chapters/topics when relevant):\n${syllabusContext}`
        : '',
      `Return a JSON object with exactly three fields:`,
      `1. "languageCode": The 2-letter ISO code of the language used in your answer (one of: bn, en, hi, es, ar, fr, de, pt, ru, ja, ko, zh, ta, te, mr, ur, it, tr).`,
      `2. "onlySolution": ONLY the direct, concise, accurate final answer (1–3 short sentences or final value with units) strictly in that matched language. Do NOT include long derivation steps here.`,
      `3. "steps": An array of 4 to 14 complete, natural, warm spoken-friendly explanation lines in strict logical order, strictly in that matched language. Cover the entire question thoroughly without skipping details on long or complex questions. Each line should be natural for human voice narration without markdown symbols like **, ##, or backticks.`,
      `Avoid markdown formatting characters so voice reading sounds completely natural.`,
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await callGeminiWithRetry(() =>
      ai.interactions.create({
        model: MODEL,
        input: `Subject: ${subject}\nLevel: ${contextLabel}\nFallback App Language (ONLY if question has no language words): ${languageLabel} (${fallbackLangCode})\nStudent Question: ${question}`,
        system_instruction: systemInstruction,
        store: false,
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              languageCode: {
                type: 'string',
                description:
                  '2-letter ISO language code of the response matching the question language (e.g. bn, en, hi, es, ar, fr, de, pt, ru, ja, ko, zh, ta, te, mr, ur, it, tr).',
              },
              onlySolution: {
                type: 'string',
                description: 'The direct, concise final answer strictly in the matched question language.',
              },
              steps: {
                type: 'array',
                items: { type: 'string' },
                description:
                  'Ordered spoken-friendly step-by-step explanation lines strictly in the matched question language.',
              },
            },
            required: ['languageCode', 'onlySolution', 'steps'],
          },
        },
      }),
    );

    const jsonStr = extractJsonText(interaction.output_text);
    const parsed = JSON.parse(jsonStr) as {
      languageCode?: string;
      onlySolution?: string;
      steps?: unknown[];
    };

    const onlySolution = sanitizeString(parsed?.onlySolution, 3000);
    const rawSteps = Array.isArray(parsed?.steps) ? parsed.steps : [];
    const steps = rawSteps
      .map((s) => sanitizeString(s, 3000))
      .filter((s) => s.length > 0)
      .slice(0, 40);

    if (!onlySolution || steps.length === 0) {
      throw new Error('Incomplete solution payload from model.');
    }

    const modelCode = sanitizeString(parsed?.languageCode, 10).toLowerCase().split('-')[0];
    const resolvedLanguageCode = isBnSubj
      ? 'bn'
      : SUPPORTED_LANG_CODES.has(modelCode)
        ? modelCode
        : detectCodeFromText(`${onlySolution} ${steps[0] || ''}`, fallbackLangCode);

    return {
      status: 200,
      payload: { onlySolution, steps, languageCode: resolvedLanguageCode },
    };
  } catch (err) {
    console.error('Error in /api/solve:', err);
    return formatApiError(err);
  }
}

export async function handleExamGenerate(rawBody: unknown): Promise<HandlerResult> {
  try {
    const body = parseRequestBody(rawBody);
    const subject = sanitizeString(body.subject, 80);
    const academicLevel = sanitizeString(body.academicLevel, 40);
    const stream = sanitizeString(body.stream, 40);
    const semester = sanitizeString(body.semester, 32);
    const syllabusContext = sanitizeString(body.syllabusContext, 3500);
    const languageName = sanitizeString(body.languageName, 60) || 'English';
    const nonce = sanitizeString(body.nonce, 64) || String(Date.now());

    if (!subject) {
      return {
        status: 400,
        payload: { error: 'Subject is required to generate an exam.' },
      };
    }

    if (!process.env.GEMINI_API_KEY) {
      return {
        status: 500,
        payload: {
          error:
            'GEMINI_API_KEY is not configured. Please add GEMINI_API_KEY in Vercel Project Settings > Environment Variables.',
        },
      };
    }

    const { ai } = getAiClients();
    const { languageLabel, forceBengaliRule } = resolveResponseLanguage(subject, languageName);
    const baseContext =
      stream && stream !== 'None' ? `${academicLevel} (${stream})` : academicLevel || 'School';
    const contextLabel = semester ? `${baseContext} — ${semester}` : baseContext;
    const roleLabel = getRoleLabel(academicLevel);

    const systemInstruction = [
      `You are an academic ${roleLabel} examiner creating a fresh practice test for ${contextLabel} students in ${subject}.`,
      forceBengaliRule,
      syllabusContext
        ? `MANDATORY OFFICIAL SYLLABUS: Draw ALL 5 MCQs and 2 SAQs STRICTLY from the chapters and topics listed below. Do NOT ask questions outside this list. Spread questions across different chapters:\n${syllabusContext}`
        : '',
      `Create completely fresh, varied questions matching the exam difficulty of ${contextLabel} (seed: ${nonce}).`,
      `Keep every question, option, model answer, and explanation crisp and concise (1 short sentence for explanations) for fast reading.`,
      `You MUST return EXACTLY 5 Multiple Choice Questions (mcqs) and EXACTLY 2 Short Answer Questions (saqs) strictly in ${languageLabel}.`,
      `For each MCQ: provide "id", "question", "options" (exactly 4 distinct choices), "correctIndex" (integer 0 to 3), and "explanation".`,
      `For each SAQ: provide "id", "question", "expectedAnswer" (concise model answer), "keyPoints" (2 to 3 short phrases), and "explanation".`,
      `Avoid markdown syntax such as ** or ##.`,
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await callGeminiWithRetry(() =>
      ai.interactions.create({
        model: FAST_MODEL,
        input: `Generate a fresh exam paper for ${subject} (${contextLabel}) strictly in ${languageLabel}. Include 5 MCQs and 2 SAQs. Seed: ${nonce}.`,
        system_instruction: systemInstruction,
        store: false,
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              mcqs: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    question: { type: 'string' },
                    options: { type: 'array', items: { type: 'string' } },
                    correctIndex: { type: 'integer' },
                    explanation: { type: 'string' },
                  },
                  required: ['id', 'question', 'options', 'correctIndex', 'explanation'],
                },
              },
              saqs: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    question: { type: 'string' },
                    expectedAnswer: { type: 'string' },
                    keyPoints: { type: 'array', items: { type: 'string' } },
                    explanation: { type: 'string' },
                  },
                  required: ['id', 'question', 'expectedAnswer', 'keyPoints', 'explanation'],
                },
              },
            },
            required: ['mcqs', 'saqs'],
          },
        },
      }),
    );

    const jsonStr = extractJsonText(interaction.output_text);
    const parsed = JSON.parse(jsonStr) as {
      mcqs?: Array<{
        id?: string;
        question?: string;
        options?: string[];
        correctIndex?: number;
        explanation?: string;
      }>;
      saqs?: Array<{
        id?: string;
        question?: string;
        expectedAnswer?: string;
        keyPoints?: string[];
        explanation?: string;
      }>;
    };

    const mcqs = (Array.isArray(parsed?.mcqs) ? parsed.mcqs : []).slice(0, 5).map((q, idx) => {
      const opts = (Array.isArray(q.options) ? q.options : [])
        .map((o) => sanitizeString(o, 300))
        .slice(0, 4);
      const correctIndex =
        typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < opts.length
          ? Math.floor(q.correctIndex)
          : 0;
      return {
        id: `mcq-${idx + 1}`,
        question: sanitizeString(q.question, 600),
        options: opts,
        correctIndex,
        explanation: sanitizeString(q.explanation, 800),
      };
    });

    const saqs = (Array.isArray(parsed?.saqs) ? parsed.saqs : []).slice(0, 2).map((q, idx) => ({
      id: `saq-${idx + 1}`,
      question: sanitizeString(q.question, 600),
      expectedAnswer: sanitizeString(q.expectedAnswer, 1000),
      keyPoints: (Array.isArray(q.keyPoints) ? q.keyPoints : [])
        .map((k) => sanitizeString(k, 160))
        .filter(Boolean)
        .slice(0, 5),
      explanation: sanitizeString(q.explanation, 800),
    }));

    if (mcqs.length < 5 || saqs.length < 2) {
      throw new Error('Model returned an incomplete exam set.');
    }

    return { status: 200, payload: { mcqs, saqs } };
  } catch (err) {
    console.error('Error in /api/exam/generate:', err);
    return formatApiError(err);
  }
}

export async function handleExamGradeSaq(rawBody: unknown): Promise<HandlerResult> {
  try {
    const body = parseRequestBody(rawBody);
    const subject = sanitizeString(body.subject, 80);
    const languageName = sanitizeString(body.languageName, 60) || 'English';
    const submissions = Array.isArray(body.submissions) ? body.submissions.slice(0, 2) : [];

    if (submissions.length === 0) {
      return { status: 200, payload: { results: [] } };
    }

    interface SaqSubmissionItem {
      id: string;
      question: string;
      expectedAnswer: string;
      studentAnswer: string;
    }

    const formatted: SaqSubmissionItem[] = (submissions as Array<Record<string, unknown>>).map(
      (s, i) => ({
        id: sanitizeString(s?.id, 32) || `saq-${i + 1}`,
        question: sanitizeString(s?.question, 600),
        expectedAnswer: sanitizeString(s?.expectedAnswer, 1000),
        studentAnswer: sanitizeString(s?.studentAnswer, 1500),
      }),
    );

    const nonEmpty = formatted.filter((sub) => sub.studentAnswer.length > 0);
    if (nonEmpty.length === 0) {
      return {
        status: 200,
        payload: {
          results: formatted.map((sub) => ({ id: sub.id, score: 0, feedback: '' })),
        },
      };
    }

    if (!process.env.GEMINI_API_KEY) {
      return {
        status: 500,
        payload: { error: 'GEMINI_API_KEY is not configured.' },
      };
    }

    const { ai } = getAiClients();
    const { languageLabel, forceBengaliRule } = resolveResponseLanguage(subject, languageName);

    const interaction = await callGeminiWithRetry(() =>
      ai.interactions.create({
        model: FAST_MODEL,
        input: JSON.stringify({ subject, requiredLanguage: languageLabel, submissions: nonEmpty }),
        system_instruction: [
          `You are a fair teacher grading Short Answer Questions (each out of 2 marks: 0, 0.5, 1, 1.5, or 2).`,
          forceBengaliRule,
          `Write a brief 1-sentence "feedback" strictly in ${languageLabel}.`,
          `Award 0 for off-topic answers, and partial credit (0.5, 1, or 1.5) for partially accurate answers.`,
        ].join('\n'),
        store: false,
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              results: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    score: { type: 'number' },
                    feedback: { type: 'string' },
                  },
                  required: ['id', 'score', 'feedback'],
                },
              },
            },
            required: ['results'],
          },
        },
      }),
    );

    const jsonStr = extractJsonText(interaction.output_text);
    const parsed = JSON.parse(jsonStr) as {
      results?: Array<{ id?: string; score?: number; feedback?: string }>;
    };

    const results = formatted.map((sub) => {
      if (sub.studentAnswer.length === 0) {
        return { id: sub.id, score: 0, feedback: '' };
      }
      const match = (parsed.results ?? []).find((r) => r.id === sub.id);
      const rawScore = typeof match?.score === 'number' ? match.score : 0;
      const clampedScore = Math.max(0, Math.min(2, Math.round(rawScore * 2) / 2));
      return {
        id: sub.id,
        score: clampedScore,
        feedback: sanitizeString(match?.feedback, 400),
      };
    });

    return { status: 200, payload: { results } };
  } catch (err) {
    console.error('Error in /api/exam/grade-saq:', err);
    return formatApiError(err);
  }
}

export async function handleTts(rawBody: unknown): Promise<HandlerResult> {
  try {
    const body = parseRequestBody(rawBody);
    const rawText = sanitizeString(body.text, 4000);
    const requestedSpeechLang = sanitizeString(body.speechLang, 20) || 'en-US';
    const subject = sanitizeString(body.subject, 80);

    if (!rawText) {
      return {
        status: 400,
        payload: { error: 'Text is required for voice narration.' },
      };
    }

    if (!process.env.GEMINI_API_KEY) {
      return {
        status: 500,
        payload: { error: 'GEMINI_API_KEY is not configured.' },
      };
    }

    const cleanText = rawText.replace(/[*#`_~]/g, '').trim();
    const { speechLang, langName } = detectSpeechLangFromText(
      cleanText,
      requestedSpeechLang,
      subject,
    );
    const cacheKey = `${speechLang}|${cleanText}`;

    const cached = ttsCache.get(cacheKey);
    if (cached) {
      return { status: 200, payload: cached };
    }

    const { audioAi } = getAiClients();
    const stylePrompt = `Sweet, soft, warm, caring young female ${langName} tutor speaking very naturally and gently in ${langName} like a real human with a kind smiling tone, natural breathing pauses, clear pronunciation, and smooth steady pace`;

    const now = Date.now();
    const candidateModels = [TTS_MODEL, TTS_FALLBACK_MODEL].filter((model) => {
      const cooldown = ttsModelCooldownUntil.get(model) ?? 0;
      return now >= cooldown;
    });
    const modelsToTry = candidateModels.length > 0 ? candidateModels : [TTS_MODEL];

    let lastErr: unknown = null;
    for (const model of modelsToTry) {
      try {
        const interaction = await audioAi.interactions.create({
          model,
          input: [
            {
              type: 'text',
              text: cleanText,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: stylePrompt,
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: speechLang,
                voice: 'Zephyr',
              },
            ],
          },
          store: false,
        });

        const audio = interaction.output_audio;
        if (!audio?.data) {
          throw new Error(`No audio data returned from ${model}.`);
        }

        const result = {
          audioBase64: audio.data,
          mimeType: audio.mime_type || 'audio/wav',
          speechLang,
        };

        if (ttsCache.size >= 40) {
          const oldestKey = ttsCache.keys().next().value;
          if (oldestKey) ttsCache.delete(oldestKey);
        }
        ttsCache.set(cacheKey, result);

        return { status: 200, payload: result };
      } catch (err) {
        lastErr = err;
        const status = (err as { status?: number })?.status;
        const msg = err instanceof Error ? err.message : String(err);
        const isRateLimit = status === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
        if (isRateLimit) {
          // Put rate-limited model on cooldown for 2 minutes so we fail over immediately next time.
          ttsModelCooldownUntil.set(model, Date.now() + 2 * 60 * 1000);
        }
        console.warn(`TTS attempt with ${model} failed:`, msg.slice(0, 220));
        if (msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID') || status === 401) {
          break;
        }
      }
    }

    throw lastErr || new Error('All TTS models failed.');
  } catch (err) {
    console.error('Error in /api/tts:', err);
    return formatApiError(err);
  }
}

const VALID_VISUAL_MODES = new Set([
  'hero_reveal',
  'xray_cutaway',
  'closeup_focus',
  'flow_transport',
  'force_mechanism',
  'morph_transform',
  'compare_split',
  'cycle_ring',
  'formula_showcase',
  'summary_card',
]);

const VALID_CAMERA_PRESETS = new Set([
  'wide_establish',
  'close_right',
  'close_left',
  'top_overview',
  'low_hero',
  'orbit_sweep',
  'side_profile',
]);

const VALID_ACCENTS = new Set(['cyan', 'blue', 'amber', 'emerald', 'coral', 'indigo']);
const VALID_SLOTS = new Set(['top_left', 'top_right', 'mid_left', 'mid_right', 'bottom']);
const VALID_MOODS = new Set(['intro', 'explain', 'action', 'transform', 'compare', 'summary']);

export async function handleVideoPlan(rawBody: unknown): Promise<HandlerResult> {
  try {
    const body = parseRequestBody(rawBody);
    const subject = sanitizeString(body.subject, 80);
    const question = sanitizeString(body.question, 1000);
    const languageCode = sanitizeString(body.languageCode, 10).toLowerCase() || 'en';
    const rawSteps = Array.isArray(body.steps) ? body.steps : [];
    const steps = rawSteps
      .map((s) => sanitizeString(s, 1200))
      .filter((s) => s.length > 0)
      .slice(0, 20);

    if (!subject || steps.length === 0) {
      return {
        status: 400,
        payload: { error: 'Please provide subject and explanation steps.' },
      };
    }

    const cacheKey = `${languageCode}|${subject}|${question}|${steps.join('\n')}`;
    const cached = videoPlanCache.get(cacheKey);
    if (cached) {
      return { status: 200, payload: cached };
    }

    if (!process.env.GEMINI_API_KEY) {
      return {
        status: 500,
        payload: { error: 'GEMINI_API_KEY is not configured.' },
      };
    }

    const { ai } = getAiClients();

    const numberedLines = steps.map((line, i) => `${i}: ${line}`).join('\n');
    const systemInstruction = [
      `You are a 3D scientific explainer video director (like premium NEET/JEE 3D medical animations).`,
      `Your job is to create ONE distinct visual scene beat for EVERY spoken narration line (stepIndex 0 to ${steps.length - 1}) so the video dynamically changes shots, cutaways, arrows, morphs, comparison cards, and floating labels strictly in sync with what the narrator is saying on that EXACT line.`,
      `Rules:`,
      `1. Return EXACTLY ${steps.length} beats in order (stepIndex 0..${steps.length - 1}).`,
      `2. NEVER repeat the exact same "visualMode" or "cameraPreset" on two consecutive lines!`,
      `3. Line 0 should normally be "hero_reveal" ("wide_establish"). Final line (if >= 3 lines) should normally be "summary_card" ("low_hero").`,
      `4. Choose visualMode based strictly on what that spoken line says:`,
      `   - "xray_cutaway": when describing internal parts, inside/beneath/dorsal/ventral/core/hollow structure.`,
      `   - "closeup_focus": when zooming into one specific organ, term, component, or angle.`,
      `   - "flow_transport": when describing movement, current, rays, signals, rain/wind, blood, energy, inputs->outputs.`,
      `   - "force_mechanism": when describing support, flexibility, bending, axial strength, pressure, force, friction, protection.`,
      `   - "morph_transform": when describing replacement, evolution, conversion, division, reaction product, or before->after (fill compareLeft/compareRight!).`,
      `   - "compare_split": when comparing two concepts, differences, or pros/cons (fill compareLeft/compareRight!).`,
      `   - "cycle_ring": when describing repeating steps, stages, orbits, layers, or ecosystems (fill stageNodes with 3 short titles!).`,
      `   - "formula_showcase": when introducing an equation, law, or ratio (fill formula!).`,
      `5. Keep "sceneTitle" ultra-crisp (2 to 4 short words) and "highlightLabel" ultra-crisp (1 to 3 words) in the SAME language as the narration lines (or standard scientific terms/symbols).`,
      `6. "cutawayOpacity": float 0.18 to 0.90 (0.20–0.32 for X-ray internal reveals, 0.78–0.90 for hero exterior shots).`,
      `7. Provide 1 to 3 ultra-short "callouts" per line (2–3 words each) strictly naming what that spoken line talks about right now.`,
    ].join('\n');

    const interaction = await callGeminiWithRetry(() =>
      ai.interactions.create({
        model: FAST_MODEL,
        input: `Subject: ${subject}\nQuestion: ${question}\nNarration Lines:\n${numberedLines}`,
        system_instruction: systemInstruction,
        store: false,
        generation_config: {
          thinking_level: 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              beats: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    stepIndex: { type: 'integer' },
                    visualMode: {
                      type: 'string',
                      enum: [
                        'hero_reveal',
                        'xray_cutaway',
                        'closeup_focus',
                        'flow_transport',
                        'force_mechanism',
                        'morph_transform',
                        'compare_split',
                        'cycle_ring',
                        'formula_showcase',
                        'summary_card',
                      ],
                    },
                    sceneTitle: { type: 'string' },
                    cameraPreset: {
                      type: 'string',
                      enum: [
                        'wide_establish',
                        'close_right',
                        'close_left',
                        'top_overview',
                        'low_hero',
                        'orbit_sweep',
                        'side_profile',
                      ],
                    },
                    highlightLabel: { type: 'string' },
                    accentColor: {
                      type: 'string',
                      enum: ['cyan', 'blue', 'amber', 'emerald', 'coral', 'indigo'],
                    },
                    cutawayOpacity: { type: 'number' },
                    callouts: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          text: { type: 'string' },
                          slot: {
                            type: 'string',
                            enum: ['top_left', 'top_right', 'mid_left', 'mid_right', 'bottom'],
                          },
                          bracket: { type: 'boolean' },
                        },
                        required: ['text', 'slot'],
                      },
                    },
                    compareLeft: {
                      type: 'object',
                      properties: {
                        title: { type: 'string' },
                        detail: { type: 'string' },
                      },
                      required: ['title', 'detail'],
                    },
                    compareRight: {
                      type: 'object',
                      properties: {
                        title: { type: 'string' },
                        detail: { type: 'string' },
                      },
                      required: ['title', 'detail'],
                    },
                    formula: { type: 'string' },
                    stageNodes: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                    narrationMood: {
                      type: 'string',
                      enum: ['intro', 'explain', 'action', 'transform', 'compare', 'summary'],
                    },
                  },
                  required: [
                    'stepIndex',
                    'visualMode',
                    'sceneTitle',
                    'cameraPreset',
                    'highlightLabel',
                    'accentColor',
                    'cutawayOpacity',
                    'callouts',
                    'narrationMood',
                  ],
                },
              },
            },
            required: ['beats'],
          },
        },
      }),
    );

    const jsonStr = extractJsonText(interaction.output_text);
    const parsed = JSON.parse(jsonStr) as { beats?: Array<Record<string, unknown>> };
    const rawBeats = Array.isArray(parsed?.beats) ? parsed.beats : [];

    const beats = rawBeats.slice(0, steps.length).map((b, idx) => {
      const visualMode = VALID_VISUAL_MODES.has(String(b.visualMode))
        ? String(b.visualMode)
        : idx === 0
          ? 'hero_reveal'
          : 'xray_cutaway';
      const cameraPreset = VALID_CAMERA_PRESETS.has(String(b.cameraPreset))
        ? String(b.cameraPreset)
        : 'wide_establish';
      const accentColor = VALID_ACCENTS.has(String(b.accentColor))
        ? String(b.accentColor)
        : 'cyan';
      const narrationMood = VALID_MOODS.has(String(b.narrationMood))
        ? String(b.narrationMood)
        : 'explain';
      const rawOpacity = typeof b.cutawayOpacity === 'number' ? b.cutawayOpacity : 0.45;
      const cutawayOpacity = Math.max(0.16, Math.min(0.95, rawOpacity));

      const rawCallouts = Array.isArray(b.callouts) ? b.callouts : [];
      const callouts = rawCallouts
        .slice(0, 3)
        .map((c, cIdx) => {
          const rec = (c || {}) as Record<string, unknown>;
          const text = sanitizeString(rec.text, 44);
          const slot = VALID_SLOTS.has(String(rec.slot))
            ? String(rec.slot)
            : ['top_right', 'mid_left', 'bottom'][cIdx % 3];
          return { text, slot, bracket: Boolean(rec.bracket) };
        })
        .filter((c) => c.text.length > 0);

      const parseCard = (card: unknown) => {
        if (!card || typeof card !== 'object') return undefined;
        const r = card as Record<string, unknown>;
        const title = sanitizeString(r.title, 28);
        const detail = sanitizeString(r.detail, 64);
        if (!title || !detail) return undefined;
        return { title, detail };
      };

      const stageNodes = Array.isArray(b.stageNodes)
        ? b.stageNodes
            .map((n) => sanitizeString(n, 28))
            .filter(Boolean)
            .slice(0, 4)
        : undefined;

      const focusBias: [number, number, number] =
        cameraPreset === 'close_right'
          ? [0.42, 0.14, 0]
          : cameraPreset === 'close_left'
            ? [-0.38, 0.08, 0]
            : cameraPreset === 'top_overview'
              ? [0, 0.25, 0]
              : cameraPreset === 'side_profile'
                ? [0.22, -0.08, 0.05]
                : [0, 0, 0];

      return {
        stepIndex: idx,
        visualMode,
        sceneTitle: sanitizeString(b.sceneTitle, 44) || `Scene ${idx + 1}`,
        cameraPreset,
        highlightLabel: sanitizeString(b.highlightLabel, 34) || 'KEY CONCEPT',
        focusBias,
        accentColor,
        cutawayOpacity,
        callouts,
        compareLeft: parseCard(b.compareLeft),
        compareRight: parseCard(b.compareRight),
        formula: sanitizeString(b.formula, 48) || undefined,
        stageNodes: stageNodes && stageNodes.length >= 2 ? stageNodes : undefined,
        narrationMood,
      };
    });

    if (beats.length === 0) {
      throw new Error('Model returned empty storyboard beats.');
    }

    const payload = { beats };
    if (videoPlanCache.size >= 50) {
      const oldest = videoPlanCache.keys().next().value;
      if (oldest) videoPlanCache.delete(oldest);
    }
    videoPlanCache.set(cacheKey, payload);

    return { status: 200, payload };
  } catch (err) {
    console.error('Error in /api/video-plan:', err);
    return formatApiError(err);
  }
}
