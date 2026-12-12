interface SimilarityRequest {
  textA?: string;
  textB?: string;
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

async function fetchGeminiEmbedding(text: string, apiKey: string): Promise<number[] | null> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'models/text-embedding-004',
      content: { parts: [{ text }] },
    }),
  });

  if (!response.ok) return null;
  const data = (await response.json()) as { embedding?: { values?: number[] } };
  return data.embedding?.values ?? null;
}

export default async function handler(req: { method?: string; body?: SimilarityRequest }, res: {
  status: (code: number) => { json: (body: unknown) => void };
}) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({ available: false, score: null });
  }

  const textA = (req.body?.textA ?? '').trim();
  const textB = (req.body?.textB ?? '').trim();

  if (!textA || !textB) {
    return res.status(400).json({ error: 'Both textA and textB are required' });
  }

  try {
    const [embA, embB] = await Promise.all([
      fetchGeminiEmbedding(textA, apiKey),
      fetchGeminiEmbedding(textB, apiKey),
    ]);

    if (!embA || !embB) {
      return res.status(200).json({ available: false, score: null });
    }

    const rawCosine = cosineSimilarity(embA, embB);
    // Gemini embeddings for unrelated sentences often sit ~0.35-0.45, while similar items sit ~0.65-0.95.
    const normalized = Math.max(0, Math.min(100, Math.round(((rawCosine - 0.3) / 0.6) * 100)));

    return res.status(200).json({
      available: true,
      provider: 'gemini',
      score: normalized,
    });
  } catch {
    return res.status(200).json({ available: false, score: null });
  }
}
