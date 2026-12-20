import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared Gemini client (server-side only)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Dedicated v1beta client for Gemini 3.8 TTS (audio generation requires v1beta)
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const MODEL = 'gemini-helium';
const FAST_MODEL = 'gemini-3.5-flash-lite';
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';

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

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      if (attempt < maxRetries && (status === 429 || status === 503 || !status)) {
        await new Promise((r) => setTimeout(r, 300 * Math.pow(2, attempt)));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('401')) {
    return {
      status: 500,
      message: 'Please check that GEMINI_API_KEY is configured properly in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI service quota is temporarily busy. Please try again in a moment.',
    };
  }
  return {
    status: 500,
    message: 'Unable to generate an AI response right now. Please try again.',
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // POST /api/solve — Doubt solving returning concise final solution + ordered voice-friendly step lines
  app.post('/api/solve', async (req: Request, res: Response) => {
    try {
      const question = sanitizeString(req.body?.question, 2000);
      const subject = sanitizeString(req.body?.subject, 80);
      const academicLevel = sanitizeString(req.body?.academicLevel, 40);
      const stream = sanitizeString(req.body?.stream, 40);
      const semester = sanitizeString(req.body?.semester, 32);
      const syllabusContext = sanitizeString(req.body?.syllabusContext, 3500);
      const languageName = sanitizeString(req.body?.languageName, 60) || 'English';

      if (!question || !subject) {
        res.status(400).json({ error: 'Please provide both a subject and a question.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
        });
        return;
      }

      const { languageLabel, forceBengaliRule } = resolveResponseLanguage(subject, languageName);
      const baseContext = stream && stream !== 'None' ? `${academicLevel} (${stream})` : academicLevel || 'School';
      const contextLabel = semester ? `${baseContext} — ${semester}` : baseContext;
      const roleLabel =
        academicLevel === 'JEE'
          ? 'JEE Main (Paper 1) / NCERT'
          : academicLevel === 'NEET'
            ? 'NEET (UG) / NCERT'
            : academicLevel === 'Class 11' || academicLevel === 'Class 12'
              ? 'WBCHSE Semester System'
              : 'WBBSE';

      const systemInstruction = [
        `You are a calm, expert ${roleLabel} teacher helping a student in ${contextLabel} with ${subject}.`,
        forceBengaliRule,
        syllabusContext
          ? `OFFICIAL PRESCRIBED SYLLABUS (base your answer strictly on these chapters/topics when relevant):\n${syllabusContext}`
          : '',
        `Return a JSON object with exactly two fields:`,
        `1. "onlySolution": ONLY the direct, concise, accurate final answer (1–3 short sentences or final value with units) strictly in ${languageLabel}. Do NOT include long derivation steps here.`,
        `2. "steps": An array of 4 to 10 clear, spoken-friendly explanation lines in strict logical order, strictly in ${languageLabel}. Each line should be a self-contained short sentence (natural for Text-to-Speech narration without markdown symbols like **, ##, or backticks).`,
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
                  description: 'Ordered spoken-friendly step-by-step explanation lines strictly in the requested language.',
                },
              },
              required: ['onlySolution', 'steps'],
            },
          },
        }),
      );

      const jsonStr = extractJsonText(interaction.output_text);
      const parsed = JSON.parse(jsonStr) as { onlySolution?: string; steps?: unknown[] };

      const onlySolution = sanitizeString(parsed?.onlySolution, 2000);
      const rawSteps = Array.isArray(parsed?.steps) ? parsed.steps : [];
      const steps = rawSteps
        .map((s) => sanitizeString(s, 1000))
        .filter((s) => s.length > 0)
        .slice(0, 40);

      if (!onlySolution || steps.length === 0) {
        throw new Error('Incomplete solution payload from model.');
      }

      res.json({ onlySolution, steps });
    } catch (err) {
      console.error('Error in /api/solve:', err);
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // POST /api/exam/generate — Generate brand-new 5 MCQs + 2 SAQs
  app.post('/api/exam/generate', async (req: Request, res: Response) => {
    try {
      const subject = sanitizeString(req.body?.subject, 80);
      const academicLevel = sanitizeString(req.body?.academicLevel, 40);
      const stream = sanitizeString(req.body?.stream, 40);
      const semester = sanitizeString(req.body?.semester, 32);
      const syllabusContext = sanitizeString(req.body?.syllabusContext, 3500);
      const languageName = sanitizeString(req.body?.languageName, 60) || 'English';
      const nonce = sanitizeString(req.body?.nonce, 64) || String(Date.now());

      if (!subject) {
        res.status(400).json({ error: 'Subject is required to generate an exam.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
        });
        return;
      }

      const { languageLabel, forceBengaliRule } = resolveResponseLanguage(subject, languageName);
      const baseContext = stream && stream !== 'None' ? `${academicLevel} (${stream})` : academicLevel || 'School';
      const contextLabel = semester ? `${baseContext} — ${semester}` : baseContext;
      const roleLabel =
        academicLevel === 'JEE'
          ? 'JEE Main (Paper 1) / NCERT'
          : academicLevel === 'NEET'
            ? 'NEET (UG) / NCERT'
            : academicLevel === 'Class 11' || academicLevel === 'Class 12'
              ? 'WBCHSE Semester System'
              : 'WBBSE';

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
        const opts = (Array.isArray(q.options) ? q.options : []).map((o) => sanitizeString(o, 300)).slice(0, 4);
        const correctIndex = typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < opts.length ? Math.floor(q.correctIndex) : 0;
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
        keyPoints: (Array.isArray(q.keyPoints) ? q.keyPoints : []).map((k) => sanitizeString(k, 160)).filter(Boolean).slice(0, 5),
        explanation: sanitizeString(q.explanation, 800),
      }));

      if (mcqs.length < 5 || saqs.length < 2) {
        throw new Error('Model returned an incomplete exam set.');
      }

      res.json({ mcqs, saqs });
    } catch (err) {
      console.error('Error in /api/exam/generate:', err);
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // POST /api/exam/grade-saq — Evaluate student SAQ answers fairly in the chosen language
  app.post('/api/exam/grade-saq', async (req: Request, res: Response) => {
    try {
      const subject = sanitizeString(req.body?.subject, 80);
      const languageName = sanitizeString(req.body?.languageName, 60) || 'English';
      const submissions = Array.isArray(req.body?.submissions) ? req.body.submissions.slice(0, 2) : [];

      if (submissions.length === 0) {
        res.json({ results: [] });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY is not configured.' });
        return;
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
      const { languageLabel, forceBengaliRule } = resolveResponseLanguage(subject, languageName);

      // Instant 0ms return when student left all SAQs blank
      if (nonEmpty.length === 0) {
        res.json({
          results: formatted.map((sub) => ({
            id: sub.id,
            score: 0,
            feedback: '',
          })),
        });
        return;
      }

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

      res.json({ results });
    } catch (err) {
      console.error('Error in /api/exam/grade-saq:', err);
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // POST /api/tts — Real server-side multilingual speech synthesis (returns complete audio/wav base64)
  app.post('/api/tts', async (req: Request, res: Response) => {
    try {
      const rawText = sanitizeString(req.body?.text, 1200);
      const requestedSpeechLang = sanitizeString(req.body?.speechLang, 20) || 'en-US';
      const subject = sanitizeString(req.body?.subject, 80);

      if (!rawText) {
        res.status(400).json({ error: 'Text is required for voice narration.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY is not configured.' });
        return;
      }

      // Clean any stray markdown symbols for natural speech
      const cleanText = rawText.replace(/[*#`_~]/g, '').trim();
      const speechLang = isBengaliSubject(subject) || /[\u0980-\u09FF]/.test(cleanText)
        ? 'bn-IN'
        : requestedSpeechLang;

      const interaction = await callGeminiWithRetry(() =>
        audioAi.interactions.create({
          model: TTS_MODEL,
          input: [
            {
              type: 'text',
              text: cleanText,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: 'Warm, clear, calm school teacher explaining step by step',
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: speechLang,
                voice: 'Kore',
              },
            ],
          },
          store: false,
        }),
      );

      const audio = interaction.output_audio;
      if (!audio?.data) {
        throw new Error('No audio data returned from TTS model.');
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
        speechLang,
      });
    } catch (err) {
      console.error('Error in /api/tts:', err);
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname);
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VidyaPath server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
