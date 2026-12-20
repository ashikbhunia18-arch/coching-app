import { GoogleGenAI } from '@google/genai';

export interface HandlerResult {
  status: number;
  payload: Record<string, unknown>;
}

export interface VercelLikeRequest {
  method?: string;
  body?: unknown;
}

export interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  json: (data: unknown) => void;
  setHeader?: (name: string, value: string) => void;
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
    const { languageLabel, forceBengaliRule } = resolveResponseLanguage(subject, languageName);
    const baseContext =
      stream && stream !== 'None' ? `${academicLevel} (${stream})` : academicLevel || 'School';
    const contextLabel = semester ? `${baseContext} — ${semester}` : baseContext;
    const roleLabel = getRoleLabel(academicLevel);

    const systemInstruction = [
      `You are a calm, expert ${roleLabel} teacher helping a student in ${contextLabel} with ${subject}.`,
      forceBengaliRule,
      syllabusContext
        ? `OFFICIAL PRESCRIBED SYLLABUS (base your answer strictly on these chapters/topics when relevant):\n${syllabusContext}`
        : '',
      `Return a JSON object with exactly two fields:`,
      `1. "onlySolution": ONLY the direct, concise, accurate final answer (1–3 short sentences or final value with units) strictly in ${languageLabel}. Do NOT include long derivation steps here.`,
      `2. "steps": An array of 4 to 14 complete, natural, warm spoken-friendly explanation lines in strict logical order, strictly in ${languageLabel}. Cover the entire question thoroughly without skipping details on long or complex questions. Each line should be natural for human voice narration without markdown symbols like **, ##, or backticks.`,
      `Avoid markdown formatting characters so voice reading sounds completely natural.`,
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await callGeminiWithRetry(() =>
      ai.interactions.create({
        model: MODEL,
        input: `Subject: ${subject}\nLevel: ${contextLabel}\nRequired Response Language: ${languageLabel}\nStudent Question: ${question}`,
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
              onlySolution: {
                type: 'string',
                description: 'The direct, concise final answer strictly in the requested language.',
              },
              steps: {
                type: 'array',
                items: { type: 'string' },
                description:
                  'Ordered spoken-friendly step-by-step explanation lines strictly in the requested language.',
              },
            },
            required: ['onlySolution', 'steps'],
          },
        },
      }),
    );

    const jsonStr = extractJsonText(interaction.output_text);
    const parsed = JSON.parse(jsonStr) as { onlySolution?: string; steps?: unknown[] };

    const onlySolution = sanitizeString(parsed?.onlySolution, 3000);
    const rawSteps = Array.isArray(parsed?.steps) ? parsed.steps : [];
    const steps = rawSteps
      .map((s) => sanitizeString(s, 3000))
      .filter((s) => s.length > 0)
      .slice(0, 40);

    if (!onlySolution || steps.length === 0) {
      throw new Error('Incomplete solution payload from model.');
    }

    return { status: 200, payload: { onlySolution, steps } };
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
    const isBn = isBengaliSubject(subject) || /[\u0980-\u09FF]/.test(cleanText);
    const speechLang = isBn ? 'bn-IN' : requestedSpeechLang;
    const cacheKey = `${speechLang}|${cleanText}`;

    const cached = ttsCache.get(cacheKey);
    if (cached) {
      return { status: 200, payload: cached };
    }

    const { audioAi } = getAiClients();
    const stylePrompt = isBn
      ? 'Sweet, soft, warm, caring young female Bengali tutor speaking very naturally and gently like a real human with a kind smiling tone, natural breathing pauses, clear pronunciation, and smooth steady pace'
      : 'Sweet, soft, warm, caring young female tutor speaking very naturally and gently like a real human with a kind smiling tone, natural breathing pauses, clear pronunciation, and smooth steady pace';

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
