import type { ItemCategory, ItemReport, MatchingBreakdown } from '@/types';

export const MATCH_THRESHOLD = 60;

const RELATED_CATEGORIES: Record<ItemCategory, ItemCategory[]> = {
  Electronics: ['Accessories'],
  'Wallets & Money': ['ID Cards', 'Bags', 'Accessories'],
  'ID Cards': ['Wallets & Money', 'Accessories'],
  Bags: ['Accessories', 'Clothing', 'Wallets & Money'],
  Keys: ['Accessories'],
  'Books & Stationery': ['Bags', 'Other'],
  Clothing: ['Bags', 'Accessories'],
  Jewelry: ['Accessories'],
  Accessories: ['Electronics', 'Wallets & Money', 'Bags', 'Keys', 'Clothing', 'Jewelry'],
  Other: ['Accessories'],
};

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'by', 'from', 'is', 'was', 'are', 'were', 'it', 'this', 'that', 'my', 'i', 'lost',
  'found', 'near', 'around', 'inside', 'left', 'dropped', 'missing', 'item', 'very',
  'has', 'have', 'had', 'some', 'please', 'help', 'possibly', 'maybe',
]);

const SYNONYMS: Record<string, string> = {
  earbuds: 'earphones',
  airpods: 'earphones',
  headphones: 'earphones',
  headset: 'earphones',
  cellphone: 'phone',
  smartphone: 'phone',
  iphone: 'phone',
  android: 'phone',
  mobile: 'phone',
  macbook: 'laptop',
  notebook: 'laptop',
  ultrabook: 'laptop',
  backpack: 'bag',
  rucksack: 'bag',
  knapsack: 'bag',
  tote: 'bag',
  satchel: 'bag',
  handbag: 'bag',
  purse: 'wallet',
  billfold: 'wallet',
  cardholder: 'wallet',
  id: 'identification',
  license: 'identification',
  passport: 'identification',
  badge: 'identification',
  keychain: 'keys',
  keyfob: 'keys',
  fob: 'keys',
  eyeglasses: 'glasses',
  spectacles: 'glasses',
  sunglasses: 'glasses',
  shades: 'glasses',
  flask: 'bottle',
  tumbler: 'bottle',
  thermos: 'bottle',
  charger: 'cable',
  adapter: 'cable',
  hoodie: 'jacket',
  sweatshirt: 'jacket',
  coat: 'jacket',
  pullover: 'jacket',
  navy: 'blue',
  cobalt: 'blue',
  cyan: 'blue',
  sky: 'blue',
  charcoal: 'black',
  midnight: 'black',
  ebony: 'black',
  graphite: 'gray',
  silver: 'gray',
  slate: 'gray',
  grey: 'gray',
  crimson: 'red',
  maroon: 'red',
  burgundy: 'red',
  scarlet: 'red',
  tan: 'brown',
  camel: 'brown',
  cognac: 'brown',
  leather: 'leather',
  case: 'pouch',
  sleeve: 'pouch',
  cover: 'pouch',
  campus: 'university',
  library: 'library',
  cafeteria: 'cafe',
  canteen: 'cafe',
  coffee: 'cafe',
};

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function tokenize(text: string): string[] {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
    .map((w) => SYNONYMS[w] ?? w);
}

function getTrigrams(text: string): Set<string> {
  const clean = text.toLowerCase().replace(/[^a-z0-9]/g, '');
  const set = new Set<string>();
  if (clean.length < 3) {
    if (clean) set.add(clean);
    return set;
  }
  for (let i = 0; i <= clean.length - 3; i++) {
    set.add(clean.slice(i, i + 3));
  }
  return set;
}

function diceCoefficient(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  return (2 * intersection) / (a.size + b.size);
}

/**
 * Computes TF-IDF cosine similarity between two documents against an optional corpus.
 */
export function computeLocalSemanticSimilarity(
  textA: string,
  textB: string,
  corpusTexts: string[] = []
): number {
  const tokensA = tokenize(textA);
  const tokensB = tokenize(textB);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  const docs = [tokensA, tokensB, ...corpusTexts.map(tokenize)];
  const totalDocs = docs.length;
  const docFreq = new Map<string, number>();

  for (const doc of docs) {
    const unique = new Set(doc);
    for (const term of unique) {
      docFreq.set(term, (docFreq.get(term) ?? 0) + 1);
    }
  }

  const buildTfIdf = (tokens: string[]): Map<string, number> => {
    const tf = new Map<string, number>();
    for (const t of tokens) {
      tf.set(t, (tf.get(t) ?? 0) + 1);
    }
    const vec = new Map<string, number>();
    for (const [term, count] of tf.entries()) {
      const idf = Math.log((totalDocs + 1) / ((docFreq.get(term) ?? 0) + 1)) + 1;
      vec.set(term, (count / tokens.length) * idf);
    }
    return vec;
  };

  const vecA = buildTfIdf(tokensA);
  const vecB = buildTfIdf(tokensB);

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [term, valA] of vecA.entries()) {
    normA += valA * valA;
    const valB = vecB.get(term);
    if (valB) dot += valA * valB;
  }
  for (const valB of vecB.values()) {
    normB += valB * valB;
  }

  const tfidfCosine = normA > 0 && normB > 0 ? dot / (Math.sqrt(normA) * Math.sqrt(normB)) : 0;

  // Blend TF-IDF cosine with character trigram Dice similarity for typo & morphology resilience
  const trigramSim = diceCoefficient(getTrigrams(textA), getTrigrams(textB));
  const combined = tfidfCosine * 0.78 + trigramSim * 0.22;

  // Scale realistically so strong semantic overlap maps well into 70-100
  return clampScore(Math.min(100, combined * 120));
}

export function computeCategoryScore(catA: ItemCategory, catB: ItemCategory): number {
  if (catA === catB) return 100;
  if (RELATED_CATEGORIES[catA]?.includes(catB) || RELATED_CATEGORIES[catB]?.includes(catA)) {
    return 65;
  }
  return 0;
}

export function isCategoryCompatible(catA: ItemCategory, catB: ItemCategory): boolean {
  return computeCategoryScore(catA, catB) > 0;
}

export function computeTitleScore(titleA: string, titleB: string): number {
  const tokensA = new Set(tokenize(titleA));
  const tokensB = new Set(tokenize(titleB));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let overlap = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) overlap++;
  }
  const jaccard = overlap / (tokensA.size + tokensB.size - overlap);
  const trigram = diceCoefficient(getTrigrams(titleA), getTrigrams(titleB));
  const aLower = titleA.trim().toLowerCase();
  const bLower = titleB.trim().toLowerCase();
  const substringBonus = aLower.includes(bLower) || bLower.includes(aLower) ? 0.2 : 0;

  return clampScore((jaccard * 0.65 + trigram * 0.35 + substringBonus) * 100);
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function computeLocationScore(itemA: ItemReport, itemB: ItemReport): number {
  let geoScore: number | null = null;
  if (
    itemA.latitude != null &&
    itemA.longitude != null &&
    itemB.latitude != null &&
    itemB.longitude != null
  ) {
    const km = haversineKm(itemA.latitude, itemA.longitude, itemB.latitude, itemB.longitude);
    if (km <= 0.3) geoScore = 100;
    else if (km <= 1) geoScore = 90;
    else if (km <= 2.5) geoScore = 80;
    else if (km <= 5) geoScore = 65;
    else if (km <= 15) geoScore = 40;
    else if (km <= 40) geoScore = 20;
    else geoScore = 5;
  }

  const tokensA = new Set(tokenize(itemA.location));
  const tokensB = new Set(tokenize(itemB.location));
  let textScore = 0;
  if (tokensA.size > 0 && tokensB.size > 0) {
    let overlap = 0;
    for (const t of tokensA) {
      if (tokensB.has(t)) overlap++;
    }
    const jaccard = overlap / (tokensA.size + tokensB.size - overlap);
    const trigram = diceCoefficient(getTrigrams(itemA.location), getTrigrams(itemB.location));
    textScore = clampScore((jaccard * 0.7 + trigram * 0.3) * 115);
  }

  if (geoScore !== null) {
    return clampScore(geoScore * 0.65 + textScore * 0.35);
  }
  return textScore;
}

export function computeDateScore(lostDateStr: string, foundDateStr: string): number {
  const lostDate = new Date(lostDateStr);
  const foundDate = new Date(foundDateStr);
  if (Number.isNaN(lostDate.getTime()) || Number.isNaN(foundDate.getTime())) return 50;

  const diffDays = (foundDate.getTime() - lostDate.getTime()) / (1000 * 60 * 60 * 24);
  const absDays = Math.abs(diffDays);

  let baseScore = 0;
  if (absDays <= 0.5) baseScore = 100;
  else if (absDays <= 1.5) baseScore = 92;
  else if (absDays <= 3) baseScore = 82;
  else if (absDays <= 7) baseScore = 68;
  else if (absDays <= 14) baseScore = 48;
  else if (absDays <= 30) baseScore = 25;
  else if (absDays <= 60) baseScore = 10;
  else baseScore = 0;

  // Found item reported significantly before it was lost is less likely (allowing 2 days grace for typos)
  if (diffDays < -2) {
    baseScore = Math.max(0, baseScore - 35);
  }
  return clampScore(baseScore);
}

export function computeColorBrandScore(itemA: ItemReport, itemB: ItemReport): number {
  const normColor = (c: string) =>
    tokenize(c)
      .map((w) => SYNONYMS[w] ?? w)
      .join(' ');
  const colorA = normColor(itemA.color || '');
  const colorB = normColor(itemB.color || '');

  let colorScore = 0;
  if (colorA && colorB) {
    if (colorA === colorB || colorA.includes(colorB) || colorB.includes(colorA)) {
      colorScore = 100;
    } else {
      const setA = new Set(colorA.split(' '));
      const setB = new Set(colorB.split(' '));
      for (const c of setA) {
        if (setB.has(c)) colorScore = 85;
      }
    }
  } else if (!colorA && !colorB) {
    colorScore = 40;
  }

  const brandA = (itemA.brand || '').trim().toLowerCase();
  const brandB = (itemB.brand || '').trim().toLowerCase();
  let brandScore = 0;
  if (brandA && brandB && brandA !== 'unknown' && brandB !== 'unknown') {
    if (brandA === brandB) brandScore = 100;
    else if (brandA.includes(brandB) || brandB.includes(brandA)) brandScore = 80;
    else brandScore = clampScore(diceCoefficient(getTrigrams(brandA), getTrigrams(brandB)) * 100);
  } else {
    brandScore = colorScore > 0 ? colorScore * 0.6 : 30;
  }

  return clampScore(colorScore * 0.5 + brandScore * 0.5);
}

/**
 * Attempts optional Gemini semantic similarity via our serverless API (/api/semantic-similarity).
 * Gracefully falls back to null if unavailable or offline so the app never blocks on paid APIs.
 */
async function tryRemoteGeminiSimilarity(textA: string, textB: string): Promise<number | null> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return null;
  if (import.meta.env?.MODE === 'test') return null;
  if (import.meta.env?.DEV && import.meta.env?.VITE_ENABLE_REMOTE_SEMANTIC !== 'true') {
    return null;
  }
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

export function buildMatchingReasons(scores: {
  categoryScore: number;
  descriptionScore: number;
  titleScore: number;
  locationScore: number;
  dateScore: number;
  colorBrandScore: number;
  sameCategory: boolean;
  sameColor: boolean;
  sameBrand: boolean;
}): string[] {
  const reasons: string[] = [];
  if (scores.sameCategory) reasons.push('Same category');
  else if (scores.categoryScore >= 60) reasons.push('Related category');

  if (scores.descriptionScore >= 65) reasons.push('Similar item descriptions');
  if (scores.titleScore >= 65) reasons.push('Matching item name');
  if (scores.sameColor) reasons.push('Same color');
  if (scores.sameBrand) reasons.push('Matching brand');
  if (scores.locationScore >= 65) reasons.push('Nearby locations');
  if (scores.dateScore >= 70) reasons.push('Similar dates');

  if (reasons.length === 0) {
    reasons.push('Partial attribute overlap');
  }
  return reasons;
}

export function calculateMatchSync(
  lostItem: ItemReport,
  foundItem: ItemReport,
  corpusTexts: string[] = []
): { score: number; breakdown: MatchingBreakdown } {
  const categoryScore = computeCategoryScore(lostItem.category, foundItem.category);

  const combinedDescA = `${lostItem.description} ${lostItem.distinguishing_features || ''}`.trim();
  const combinedDescB = `${foundItem.description} ${foundItem.distinguishing_features || ''}`.trim();
  const descriptionScore = computeLocalSemanticSimilarity(combinedDescA, combinedDescB, corpusTexts);

  const titleScore = computeTitleScore(lostItem.title, foundItem.title);
  const locationScore = computeLocationScore(lostItem, foundItem);
  const dateScore = computeDateScore(lostItem.item_date, foundItem.item_date);
  const colorBrandScore = computeColorBrandScore(lostItem, foundItem);

  const weightedScore =
    categoryScore * 0.25 +
    descriptionScore * 0.3 +
    titleScore * 0.15 +
    locationScore * 0.15 +
    dateScore * 0.1 +
    colorBrandScore * 0.05;

  const score = Math.round(weightedScore * 10) / 10;

  const sameColor =
    Boolean(lostItem.color && foundItem.color) &&
    tokenize(lostItem.color).some((c) => tokenize(foundItem.color).includes(c));

  const brandA = (lostItem.brand || '').trim().toLowerCase();
  const brandB = (foundItem.brand || '').trim().toLowerCase();
  const sameBrand = Boolean(brandA && brandB && brandA !== 'unknown' && brandA === brandB);

  const reasons = buildMatchingReasons({
    categoryScore,
    descriptionScore,
    titleScore,
    locationScore,
    dateScore,
    colorBrandScore,
    sameCategory: lostItem.category === foundItem.category,
    sameColor,
    sameBrand,
  });

  return {
    score,
    breakdown: {
      categoryScore,
      descriptionScore,
      titleScore,
      locationScore,
      dateScore,
      colorBrandScore,
      semanticProvider: 'local-tfidf',
      reasons,
    },
  };
}

export async function calculateMatchAsync(
  lostItem: ItemReport,
  foundItem: ItemReport,
  corpusTexts: string[] = [],
  useRemoteSemantic = true
): Promise<{ score: number; breakdown: MatchingBreakdown }> {
  const syncResult = calculateMatchSync(lostItem, foundItem, corpusTexts);
  if (!useRemoteSemantic) return syncResult;

  // Only invoke remote Gemini semantic endpoint when category is compatible to avoid unnecessary calls
  if (!isCategoryCompatible(lostItem.category, foundItem.category)) {
    return syncResult;
  }

  const descA = `${lostItem.title}. ${lostItem.description}`;
  const descB = `${foundItem.title}. ${foundItem.description}`;
  const remoteDescScore = await tryRemoteGeminiSimilarity(descA, descB);

  if (remoteDescScore === null) {
    return syncResult;
  }

  // Blend Gemini embedding similarity with local keyword precision
  const blendedDescriptionScore = clampScore(
    remoteDescScore * 0.7 + syncResult.breakdown.descriptionScore * 0.3
  );

  const weightedScore =
    syncResult.breakdown.categoryScore * 0.25 +
    blendedDescriptionScore * 0.3 +
    syncResult.breakdown.titleScore * 0.15 +
    syncResult.breakdown.locationScore * 0.15 +
    syncResult.breakdown.dateScore * 0.1 +
    syncResult.breakdown.colorBrandScore * 0.05;

  const score = Math.round(weightedScore * 10) / 10;
  const reasons = [...syncResult.breakdown.reasons];
  if (blendedDescriptionScore >= 65 && !reasons.includes('Similar item descriptions')) {
    reasons.push('Similar item descriptions');
  }

  return {
    score,
    breakdown: {
      ...syncResult.breakdown,
      descriptionScore: blendedDescriptionScore,
      semanticProvider: 'gemini',
      reasons,
    },
  };
}

export interface ComputedCandidateMatch {
  lostItem: ItemReport;
  foundItem: ItemReport;
  score: number;
  breakdown: MatchingBreakdown;
}

/**
 * Evaluates a newly created or updated item against all active opposite-type items.
 */
export function getMatchConfidenceLabel(score: number): {
  label: 'Excellent Match' | 'Strong Match' | 'Possible Match' | 'Low Confidence';
  tone: 'excellent' | 'strong' | 'possible' | 'low';
} {
  if (score >= 90) return { label: 'Excellent Match', tone: 'excellent' };
  if (score >= 75) return { label: 'Strong Match', tone: 'strong' };
  if (score >= 60) return { label: 'Possible Match', tone: 'possible' };
  return { label: 'Low Confidence', tone: 'low' };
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
