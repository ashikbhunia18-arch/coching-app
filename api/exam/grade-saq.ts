import {
  applyCors,
  handleExamGradeSaq,
  VercelLikeRequest,
  VercelLikeResponse,
} from '../_lib/gemini.js';

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse,
): Promise<void> {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    res.setHeader?.('Allow', 'POST, OPTIONS');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const result = await handleExamGradeSaq(req.body);
  res.status(result.status).json(result.payload);
}
