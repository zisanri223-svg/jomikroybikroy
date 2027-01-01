/**
 * Architecture contract for a FUTURE Bengali voice-to-voice AI assistant
 * (e.g., powered by Gemini Live API).
 *
 * IMPORTANT:
 * - Not enabled or rendered in v1.
 * - Any future voice tool MUST retrieve ground-truth listings strictly from
 *   published Firestore documents via `queryPublishedListingsForVoiceTool`
 *   and must NEVER fabricate prices, sizes, locations, mouza/dag numbers,
 *   or availability statuses.
 */

import { fetchPublishedProperties } from './firestoreService';
import { filterAndSortProperties } from './searchParser';
import type { LandCategory, PropertyStatus } from '../types';

export interface VoiceListingSearchArgs {
  queryTextBnOrEn?: string;
  category?: LandCategory;
  area?: string;
  maxPriceBdt?: number;
  minPriceBdt?: number;
  status?: PropertyStatus;
}

export interface GroundedVoiceListingSummary {
  id: string;
  titleBn: string;
  titleEn: string;
  category: LandCategory;
  area: string;
  landSizeTextBn: string;
  priceBdt: number;
  isNegotiable: boolean;
  status: PropertyStatus;
  roadAccessBn: string;
  detailRoute: string;
}

export async function queryPublishedListingsForVoiceTool(
  args: VoiceListingSearchArgs,
): Promise<GroundedVoiceListingSummary[]> {
  const published = await fetchPublishedProperties();
  const { results } = filterAndSortProperties(published, {
    query: args.queryTextBnOrEn ?? '',
    category: args.category ?? 'all',
    area: args.area ?? '',
    minPrice: args.minPriceBdt ? String(args.minPriceBdt) : '',
    maxPrice: args.maxPriceBdt ? String(args.maxPriceBdt) : '',
    minSize: '',
    maxSize: '',
    minRoadWidth: '',
    status: args.status ?? 'available',
    sort: 'priority',
  });

  return results.slice(0, 8).map((p) => ({
    id: p.id,
    titleBn: p.titleBn,
    titleEn: p.titleEn,
    category: p.category,
    area: p.area,
    landSizeTextBn: p.landSizeTextBn,
    priceBdt: p.priceBdt,
    isNegotiable: p.isNegotiable,
    status: p.status,
    roadAccessBn: p.roadAccessBn,
    detailRoute: `#/property/${p.id}`,
  }));
}
