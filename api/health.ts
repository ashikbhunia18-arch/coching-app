import type { VercelLikeRequest, VercelLikeResponse } from './_lib/gemini.js';

export default function handler(_req: VercelLikeRequest, res: VercelLikeResponse): void {
  res.status(200).json({ ok: true });
}
