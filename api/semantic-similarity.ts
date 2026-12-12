import { readJsonBody, sendJson, type ApiRequest, type ApiResponse } from './_lib/http';
import { computeGeminiSemanticScore } from './_lib/gemini';

interface SimilarityRequest {
  textA?: string;
  textB?: string;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  let body: SimilarityRequest = {};
  try {
    body = await readJsonBody<SimilarityRequest>(req);
  } catch {
    return sendJson(res, 400, { error: 'Invalid JSON body' });
  }

  const textA = (body.textA ?? '').trim();
  const textB = (body.textB ?? '').trim();

  if (!textA || !textB) {
    return sendJson(res, 400, { error: 'Both textA and textB are required' });
  }

  const score = await computeGeminiSemanticScore(textA, textB);
  if (score === null) {
    return sendJson(res, 200, { available: false, provider: 'local-tfidf', score: null });
  }

  return sendJson(res, 200, {
    available: true,
    provider: 'gemini',
    score,
  });
}
