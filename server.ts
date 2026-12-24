import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  applyCors,
  handleExamGenerate,
  handleExamGradeSaq,
  handleSolve,
  handleTts,
  handleVideoPlan,
} from './api/_lib/gemini.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use((_req: Request, res: Response, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  app.use('/api', (req: Request, res: Response, next) => {
    if (applyCors(req, res)) return;
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/solve', async (req: Request, res: Response) => {
    const result = await handleSolve(req.body);
    res.status(result.status).json(result.payload);
  });

  app.post('/api/exam/generate', async (req: Request, res: Response) => {
    const result = await handleExamGenerate(req.body);
    res.status(result.status).json(result.payload);
  });

  app.post('/api/exam/grade-saq', async (req: Request, res: Response) => {
    const result = await handleExamGradeSaq(req.body);
    res.status(result.status).json(result.payload);
  });

  app.post('/api/tts', async (req: Request, res: Response) => {
    const result = await handleTts(req.body);
    res.status(result.status).json(result.payload);
  });

  app.post('/api/video-plan', async (req: Request, res: Response) => {
    const result = await handleVideoPlan(req.body);
    res.status(result.status).json(result.payload);
  });

  const publicDir = isProduction ? path.resolve(__dirname) : path.resolve(__dirname, 'public');
  app.get('/manifest.json', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.sendFile(path.join(publicDir, 'manifest.json'));
  });
  app.get('/sw.js', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Service-Worker-Allowed', '/');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(publicDir, 'sw.js'));
  });
  app.get('/.well-known/assetlinks.json', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.sendFile(path.join(publicDir, '.well-known', 'assetlinks.json'));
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
