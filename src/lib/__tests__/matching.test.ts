import { describe, expect, it } from 'vitest';
import {
  calculateMatchSync,
  findMatchesForItem,
  getMatchConfidenceLabel,
} from '@/lib/matching';
import type { ItemReport } from '@/types';

function makeItem(overrides: Partial<ItemReport>): ItemReport {
  return {
    id: 'item-1',
    user_id: 'user-1',
    item_type: 'lost',
    title: 'Apple AirPods Pro in Brown Leather Case',
    category: 'Electronics',
    description: 'Wireless earbuds inside a brown leather sleeve with silver clip near the library.',
    image_url: null,
    color: 'Brown',
    brand: 'Apple',
    item_date: '2026-12-10',
    location: 'Central Science Library 2nd Floor',
    latitude: 37.4275,
    longitude: -122.1697,
    distinguishing_features: 'Engraved initials E.V.',
    custody_location: null,
    status: 'active',
    created_at: '2026-12-10T10:00:00Z',
    updated_at: '2026-12-10T10:00:00Z',
    ...overrides,
  };
}

describe('AI Matching Engine', () => {
  it('scores highly similar lost and found items above 75%', () => {
    const lost = makeItem({ id: 'l1', user_id: 'u1', item_type: 'lost' });
    const found = makeItem({
      id: 'f1',
      user_id: 'u2',
      item_type: 'found',
      title: 'AirPods Pro in Dark Brown Leather Protective Case',
      description: 'Found Apple wireless earbuds in a brown leather case near the library study hall.',
      location: 'Central Science Library Study Hall',
      latitude: 37.4278,
      longitude: -122.1694,
    });

    const result = calculateMatchSync(lost, found);
    expect(result.score).toBeGreaterThanOrEqual(75);
    expect(result.breakdown.categoryScore).toBe(100);
    expect(result.breakdown.reasons).toContain('Same category');
  });

  it('excludes same item_type, same user, and inactive items', async () => {
    const target = makeItem({ id: 'l1', user_id: 'u1', item_type: 'lost' });
    const candidates: ItemReport[] = [
      target,
      makeItem({ id: 'l2', user_id: 'u2', item_type: 'lost' }), // same item_type
      makeItem({ id: 'f-same-user', user_id: 'u1', item_type: 'found' }), // same user
      makeItem({ id: 'f-recovered', user_id: 'u2', item_type: 'found', status: 'recovered' }), // inactive
      makeItem({ id: 'f-valid', user_id: 'u3', item_type: 'found' }), // valid match
    ];

    const matches = await findMatchesForItem(target, candidates, { useRemoteSemantic: false });
    expect(matches).toHaveLength(1);
    expect(matches[0].foundItem.id).toBe('f-valid');
  });

  it('filters out low-similarity candidates below 60%', async () => {
    const lost = makeItem({ id: 'l1', user_id: 'u1', item_type: 'lost' });
    const unrelated = makeItem({
      id: 'f-unrelated',
      user_id: 'u2',
      item_type: 'found',
      title: 'Red Umbrella',
      category: 'Clothing',
      description: 'Large red folding umbrella found at the downtown train station.',
      color: 'Red',
      brand: 'Totes',
      item_date: '2026-10-01',
      location: 'Downtown Station',
      latitude: 37.7749,
      longitude: -122.4194,
    });

    const matches = await findMatchesForItem(lost, [lost, unrelated], { useRemoteSemantic: false });
    expect(matches).toHaveLength(0);
  });

  it('maps score thresholds to the exact specification labels', () => {
    expect(getMatchConfidenceLabel(95).label).toBe('Excellent Match');
    expect(getMatchConfidenceLabel(82).label).toBe('Strong Match');
    expect(getMatchConfidenceLabel(65).label).toBe('Possible Match');
    expect(getMatchConfidenceLabel(45).label).toBe('Low Confidence');
  });

  it('matches items accurately from descriptions alone even when neither item has an image', async () => {
    const lostNoImg = makeItem({
      id: 'l-noimg',
      user_id: 'u1',
      item_type: 'lost',
      image_url: null,
      title: 'Black Sony WH-1000XM5 Headphones',
      description: 'Left matte black Sony wireless noise cancelling headphones in room 204.',
      color: 'Black',
      brand: 'Sony',
      location: 'Engineering Hall Room 204',
    });
    const foundNoImg = makeItem({
      id: 'f-noimg',
      user_id: 'u2',
      item_type: 'found',
      image_url: null,
      title: 'Sony Matte Black Wireless Headphones',
      description: 'Found black Sony noise cancelling over-ear headphones on desk in room 204.',
      color: 'Black',
      brand: 'Sony',
      location: 'Engineering Hall 204',
    });

    const matches = await findMatchesForItem(lostNoImg, [lostNoImg, foundNoImg], {
      useRemoteSemantic: false,
    });
    expect(matches).toHaveLength(1);
    expect(matches[0].score).toBeGreaterThanOrEqual(75);
    expect(matches[0].breakdown.semanticProvider).toBe('local-tfidf');
  });
});
