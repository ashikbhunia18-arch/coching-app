import { handleExamGenerate, VercelLikeRequest, VercelLikeResponse } from '../_lib/gemini.js';

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse,
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader?.('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const result = await handleExamGenerate(req.body);
  res.status(result.status).json(result.payload);
}
