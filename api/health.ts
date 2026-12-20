import { applyCors, VercelLikeRequest, VercelLikeResponse } from './_lib/gemini.js';

export default function handler(req: VercelLikeRequest, res: VercelLikeResponse): void {
  if (applyCors(req, res)) return;
  res.status(200).json({ ok: true });
}
