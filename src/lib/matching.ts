import type { ItemReport, MatchingBreakdown } from '@/types';
import {
  blendRemoteSemanticScore,
  calculateMatchSync,
  clampScore,
  isCategoryCompatible,
  MATCH_THRESHOLD,
} from './matchingCore';

export * from './matchingCore';

/**
 * Attempts optional Gemini semantic similarity via our serverless API (/api/semantic-similarity).
 * Gracefully falls back to null if unavailable, offline, or in test mode.
 */
async function tryRemoteGeminiSimilarity(textA: string, textB: string): Promise<number | null> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return null;
  if (import.meta.env?.MODE === 'test') return null;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);
    const response = await fetch('/api/semantic-similarity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ textA, textB }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!response.ok) return null;
    const data = (await response.json()) as { available?: boolean; score?: number | null };
    if (data.available && typeof data.score === 'number') {
      return clampScore(data.score);
    }
    return null;
  } catch {
    return null;
  }
}

export async function calculateMatchAsync(
  lostItem: ItemReport,
  foundItem: ItemReport,
  corpusTexts: string[] = [],
  useRemoteSemantic = true
): Promise<{ score: number; breakdown: MatchingBreakdown }> {
  const syncResult = calculateMatchSync(lostItem, foundItem, corpusTexts);
  if (!useRemoteSemantic) return syncResult;

  if (!isCategoryCompatible(lostItem.category, foundItem.category)) {
    return syncResult;
  }

  const descA = `${lostItem.title}. ${lostItem.description}`;
  const descB = `${foundItem.title}. ${foundItem.description}`;
  const remoteDescScore = await tryRemoteGeminiSimilarity(descA, descB);

  if (remoteDescScore === null) {
    return syncResult;
  }

  return blendRemoteSemanticScore(syncResult, remoteDescScore);
}

export interface ComputedCandidateMatch {
  lostItem: ItemReport;
  foundItem: ItemReport;
  score: number;
  breakdown: MatchingBreakdown;
}

export async function findMatchesForItem(
  targetItem: ItemReport,
  allItems: ItemReport[],
  options: { useRemoteSemantic?: boolean } = {}
): Promise<ComputedCandidateMatch[]> {
  if (targetItem.status !== 'active') return [];

  const oppositeType = targetItem.item_type === 'lost' ? 'found' : 'lost';
  const candidates = allItems.filter(
    (other) =>
      other.id !== targetItem.id &&
      other.item_type === oppositeType &&
      other.status === 'active' &&
      other.user_id !== targetItem.user_id &&
      isCategoryCompatible(targetItem.category, other.category)
  );

  const corpusTexts = allItems.map(
    (i) => `${i.title} ${i.description} ${i.color} ${i.brand} ${i.location}`
  );

  const results: ComputedCandidateMatch[] = [];

  for (const candidate of candidates) {
    const lostItem = targetItem.item_type === 'lost' ? targetItem : candidate;
    const foundItem = targetItem.item_type === 'found' ? targetItem : candidate;

    const { score, breakdown } = await calculateMatchAsync(
      lostItem,
      foundItem,
      corpusTexts,
      options.useRemoteSemantic ?? false
    );

    if (score >= MATCH_THRESHOLD) {
      results.push({ lostItem, foundItem, score, breakdown });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}
