import { ensureSchema, getDatabaseUrl } from './_lib/db';
import { isGeminiConfigured } from './_lib/gemini';
import { sendJson, type ApiRequest, type ApiResponse } from './_lib/http';

export default async function handler(_req: ApiRequest, res: ApiResponse) {
  const hasNeon = Boolean(getDatabaseUrl());
  const aiAvailable = isGeminiConfigured();

  let databaseConnected = false;
  let dbError: string | null = null;

  if (hasNeon) {
    try {
      await ensureSchema();
      databaseConnected = true;
    } catch (err) {
      dbError = err instanceof Error ? err.message : 'Failed to connect to Neon database';
    }
  }

  return sendJson(res, 200, {
    mode: hasNeon && databaseConnected ? 'neon' : 'demo',
    hasNeonConfigured: hasNeon,
    databaseConnected,
    aiAvailable,
    matchingEngine: aiAvailable ? 'gemini-hybrid' : 'deterministic-fallback',
    dbError,
  });
}
