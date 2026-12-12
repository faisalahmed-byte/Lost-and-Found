import type { ItemReport, MatchingBreakdown } from '../../src/types';
import {
  blendRemoteSemanticScore,
  calculateMatchSync,
  isCategoryCompatible,
  MATCH_THRESHOLD,
} from '../../src/lib/matchingCore';
import { computeGeminiSemanticScore } from './gemini';

export interface ServerCandidateMatch {
  lostItem: ItemReport;
  foundItem: ItemReport;
  score: number;
  breakdown: MatchingBreakdown;
}

export async function findServerMatchesForItem(
  targetItem: ItemReport,
  allItems: ItemReport[],
  useGemini = true
): Promise<ServerCandidateMatch[]> {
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

  const results: ServerCandidateMatch[] = [];

  for (const candidate of candidates) {
    const lostItem = targetItem.item_type === 'lost' ? targetItem : candidate;
    const foundItem = targetItem.item_type === 'found' ? targetItem : candidate;

    const syncResult = calculateMatchSync(lostItem, foundItem, corpusTexts);
    let finalResult = syncResult;

    if (useGemini) {
      const descA = `${lostItem.title}. ${lostItem.description}`;
      const descB = `${foundItem.title}. ${foundItem.description}`;
      const geminiScore = await computeGeminiSemanticScore(descA, descB);
      if (geminiScore !== null) {
        finalResult = blendRemoteSemanticScore(syncResult, geminiScore);
      }
    }

    if (finalResult.score >= MATCH_THRESHOLD) {
      results.push({
        lostItem,
        foundItem,
        score: finalResult.score,
        breakdown: finalResult.breakdown,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}
