import { analyzeItemWithGemini, isGeminiConfigured } from './_lib/gemini';
import { readJsonBody, sendJson, type ApiRequest, type ApiResponse } from './_lib/http';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  if (!isGeminiConfigured()) {
    return sendJson(res, 200, { available: false, hints: null });
  }

  try {
    const body = await readJsonBody<{ imageDataUrl?: string | null; notes?: string }>(req);
    const hints = await analyzeItemWithGemini({
      imageDataUrl: body.imageDataUrl,
      notes: body.notes,
    });
    if (!hints) {
      return sendJson(res, 200, { available: false, hints: null });
    }
    return sendJson(res, 200, { available: true, hints });
  } catch {
    return sendJson(res, 200, { available: false, hints: null });
  }
}
