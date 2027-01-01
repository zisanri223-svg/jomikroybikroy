import { KISHOREGANJ_AREAS, LAND_CATEGORIES } from '../constants/areas';
import type { ParsedSearchHints, Property, SearchFilters } from '../types';
import { toEnglishDigits } from '../utils/formatters';

const STOP_WORDS = new Set([
  'এর', 'এ', 'তে', 'মধ্যে', 'ভিতরে', 'ভিতর', 'নিচে', 'কম', 'উপরে', 'বেশি', 'টাকা', 'টাকার',
  'লাখ', 'লক্ষ', 'কোটি', 'হাজার', 'শতক', 'শতাংশ', 'জমি', 'চাই', 'খুঁজছি', 'দরকার',
  'in', 'under', 'below', 'above', 'over', 'within', 'with', 'for', 'and', 'the', 'a', 'an',
  'land', 'bdt', 'tk', 'taka', 'lakh', 'lac', 'crore', 'k', 'decimal', 'shotok', 'want', 'need',
]);

function parseBengaliBudget(normalizedLower: string): { minPrice?: number; maxPrice?: number } {
  const result: { minPrice?: number; maxPrice?: number } = {};

  // Match patterns like "5 লাখ", "5.5 lac", "1 কোটি", "50 হাজার"
  const unitRegex = /(\d+(?:\.\d+)?)\s*(কোটি|crore|লাখ|লক্ষ|lakh|lac|হাজার|thousand|k)\b/gi;
  const matches = Array.from(normalizedLower.matchAll(unitRegex));
  if (matches.length === 0) return result;

  const toAmount = (numStr: string, unitRaw: string): number => {
    const num = Number.parseFloat(numStr);
    const unit = unitRaw.toLowerCase();
    if (Number.isNaN(num)) return 0;
    if (unit === 'কোটি' || unit === 'crore') return Math.round(num * 10000000);
    if (unit === 'লাখ' || unit === 'লক্ষ' || unit === 'lakh' || unit === 'lac') {
      return Math.round(num * 100000);
    }
    if (unit === 'হাজার' || unit === 'thousand' || unit === 'k') return Math.round(num * 1000);
    return Math.round(num);
  };

  if (matches.length >= 2 && /থেকে|to|-|–/.test(normalizedLower)) {
    const a = toAmount(matches[0][1], matches[0][2]);
    const b = toAmount(matches[1][1], matches[1][2]);
    result.minPrice = Math.min(a, b);
    result.maxPrice = Math.max(a, b);
    return result;
  }

  const amount = toAmount(matches[0][1], matches[0][2]);
  if (amount <= 0) return result;

  const isMinHint = /উপরে|বেশি|শুরু|ন্যূনতম|above|over|min|minimum|from/.test(normalizedLower);
  if (isMinHint) {
    result.minPrice = amount;
  } else {
    // Phrases like "৫ লাখ টাকার মধ্যে বাড়ির জমি" naturally mean maxPrice
    result.maxPrice = amount;
  }

  return result;
}

function parseLandSize(normalizedLower: string): { minSize?: number; maxSize?: number } {
  const sizeMatch = normalizedLower.match(/(\d+(?:\.\d+)?)\s*(শতক|শতাংশ|ডিসিমেল|shotok|decimal)/i);
  if (!sizeMatch) return {};
  const size = Number.parseFloat(sizeMatch[1]);
  if (Number.isNaN(size) || size <= 0) return {};
  if (/মধ্যে|কম|নিচে|under|below|max/.test(normalizedLower)) {
    return { maxSize: size };
  }
  return { minSize: Math.max(0.5, size - 1), maxSize: size + 2 };
}

export function parseSearchPhrase(rawQuery: string): ParsedSearchHints {
  const trimmed = rawQuery.trim();
  if (!trimmed) return { keywords: [] };

  const normalized = toEnglishDigits(trimmed).toLowerCase();
  const hints: ParsedSearchHints = { keywords: [] };

  // Detect category from Bengali or English aliases
  for (const cat of LAND_CATEGORIES) {
    if (cat.aliases.some((alias) => normalized.includes(alias.toLowerCase()))) {
      hints.category = cat.value;
      break;
    }
  }

  // Detect area (prefer more specific names before generic "sadar")
  const orderedAreas = [...KISHOREGANJ_AREAS].sort((a, b) =>
    a.value === 'Kishoreganj Sadar' ? 1 : b.value === 'Kishoreganj Sadar' ? -1 : 0,
  );
  for (const area of orderedAreas) {
    if (area.aliases.some((alias) => normalized.includes(alias.toLowerCase()))) {
      hints.area = area.value;
      break;
    }
  }

  const budget = parseBengaliBudget(normalized);
  if (budget.minPrice !== undefined) hints.minPrice = budget.minPrice;
  if (budget.maxPrice !== undefined) hints.maxPrice = budget.maxPrice;

  const size = parseLandSize(normalized);
  if (size.minSize !== undefined) hints.minSize = size.minSize;
  if (size.maxSize !== undefined) hints.maxSize = size.maxSize;

  // Remaining meaningful keywords for structured field matching
  const cleanedTokens = normalized
    .replace(/[।,;:!?()[\]{}"']/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token) && !/^\d+(\.\d+)?$/.test(token));

  const matchedAliasTokens = new Set<string>();
  if (hints.category) {
    const cat = LAND_CATEGORIES.find((c) => c.value === hints.category);
    cat?.aliases.forEach((a) => a.toLowerCase().split(/\s+/).forEach((t) => matchedAliasTokens.add(t)));
  }
  if (hints.area) {
    const area = KISHOREGANJ_AREAS.find((a) => a.value === hints.area);
    area?.aliases.forEach((a) => a.toLowerCase().split(/\s+/).forEach((t) => matchedAliasTokens.add(t)));
  }

  hints.keywords = cleanedTokens.filter((token) => !matchedAliasTokens.has(token));
  return hints;
}

export function filterAndSortProperties(
  properties: Property[],
  filters: SearchFilters,
): { results: Property[]; parsedHints: ParsedSearchHints } {
  const parsedHints = parseSearchPhrase(filters.query);

  const effectiveCategory =
    filters.category !== 'all' ? filters.category : parsedHints.category ?? 'all';
  const effectiveArea =
    filters.area !== '' ? filters.area : parsedHints.area ?? '';

  const minPriceFilter = filters.minPrice ? Number(toEnglishDigits(filters.minPrice)) : parsedHints.minPrice;
  const maxPriceFilter = filters.maxPrice ? Number(toEnglishDigits(filters.maxPrice)) : parsedHints.maxPrice;
  const minSizeFilter = filters.minSize ? Number(toEnglishDigits(filters.minSize)) : parsedHints.minSize;
  const maxSizeFilter = filters.maxSize ? Number(toEnglishDigits(filters.maxSize)) : parsedHints.maxSize;
  const minRoadWidth = filters.minRoadWidth ? Number(toEnglishDigits(filters.minRoadWidth)) : undefined;

  const filtered = properties.filter((prop) => {
    if (filters.status !== 'all' && prop.status !== filters.status) return false;
    if (effectiveCategory !== 'all' && prop.category !== effectiveCategory) return false;

    if (effectiveArea) {
      if (effectiveArea === 'Kishoreganj Sadar') {
        const haystack = `${prop.area} ${prop.addressBn} ${prop.addressEn}`.toLowerCase();
        if (!haystack.includes('sadar') && !haystack.includes('সদর')) return false;
      } else if (prop.area !== effectiveArea) {
        return false;
      }
    }

    if (minPriceFilter !== undefined && !Number.isNaN(minPriceFilter) && minPriceFilter > 0) {
      if (prop.isNegotiable || prop.priceBdt < minPriceFilter) return false;
    }

    if (maxPriceFilter !== undefined && !Number.isNaN(maxPriceFilter) && maxPriceFilter > 0) {
      if (prop.isNegotiable || prop.priceBdt > maxPriceFilter) return false;
    }

    if (minSizeFilter !== undefined && !Number.isNaN(minSizeFilter) && minSizeFilter > 0) {
      if (prop.landSizeShotok < minSizeFilter) return false;
    }

    if (maxSizeFilter !== undefined && !Number.isNaN(maxSizeFilter) && maxSizeFilter > 0) {
      if (prop.landSizeShotok > maxSizeFilter) return false;
    }

    if (minRoadWidth !== undefined && !Number.isNaN(minRoadWidth) && minRoadWidth > 0) {
      if (prop.roadWidthFt < minRoadWidth) return false;
    }

    if (parsedHints.keywords.length > 0) {
      const searchable = [
        prop.titleBn,
        prop.titleEn,
        prop.area,
        prop.addressBn,
        prop.addressEn,
        prop.roadAccessBn,
        prop.roadAccessEn,
        prop.surroundingsBn,
        prop.surroundingsEn,
        prop.descriptionBn,
        prop.descriptionEn,
      ]
        .join(' ')
        .toLowerCase();

      const hasMatch = parsedHints.keywords.every((kw) => searchable.includes(kw));
      if (!hasMatch) return false;
    }

    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (filters.sort) {
      case 'priceLow': {
        const pa = a.isNegotiable || a.priceBdt <= 0 ? Number.POSITIVE_INFINITY : a.priceBdt;
        const pb = b.isNegotiable || b.priceBdt <= 0 ? Number.POSITIVE_INFINITY : b.priceBdt;
        return pa - pb;
      }
      case 'priceHigh': {
        const pa = a.isNegotiable || a.priceBdt <= 0 ? -1 : a.priceBdt;
        const pb = b.isNegotiable || b.priceBdt <= 0 ? -1 : b.priceBdt;
        return pb - pa;
      }
      case 'priority':
        return (b.priority || 0) - (a.priority || 0);
      case 'newest':
      default: {
        const ta = a.createdAt?.toMillis() ?? 0;
        const tb = b.createdAt?.toMillis() ?? 0;
        return tb - ta;
      }
    }
  });

  return { results: sorted, parsedHints };
}
