import { useState } from 'react';
import { MapPin, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { KISHOREGANJ_AREAS, LAND_CATEGORIES } from '../constants/areas';
import { getTranslations } from '../i18n/translations';
import type {
  LandCategory,
  Language,
  ParsedSearchHints,
  PropertyStatus,
  SearchFilters,
  SortOption,
} from '../types';
import { formatPrice, getAreaLabel, getCategoryLabel } from '../utils/formatters';

interface SearchFilterBarProps {
  lang: Language;
  filters: SearchFilters;
  onChange: (next: SearchFilters) => void;
  onReset: () => void;
  onSubmitSearch: () => void;
  parsedHints: ParsedSearchHints;
  compact?: boolean;
  variant?: 'home' | 'browse';
}

export function SearchFilterBar({
  lang,
  filters,
  onChange,
  onReset,
  onSubmitSearch,
  parsedHints,
  compact = false,
  variant = 'home',
}: SearchFilterBarProps) {
  const t = getTranslations(lang);
  const [showAdvanced, setShowAdvanced] = useState(!compact);

  const hasActiveHints =
    Boolean(parsedHints.category) ||
    Boolean(parsedHints.area) ||
    parsedHints.maxPrice !== undefined ||
    parsedHints.minPrice !== undefined ||
    parsedHints.minSize !== undefined ||
    parsedHints.maxSize !== undefined;

  const hasActiveFilters =
    filters.query.trim() !== '' ||
    filters.category !== 'all' ||
    filters.area !== '' ||
    filters.minPrice !== '' ||
    filters.maxPrice !== '' ||
    filters.minSize !== '' ||
    filters.maxSize !== '' ||
    filters.minRoadWidth !== '' ||
    filters.status !== 'all';

  const update = <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="space-y-3">
      {/* Main rounded search row with vibrant blue filter button (matching reference) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmitSearch();
        }}
        className="flex items-center gap-2.5"
      >
        <div className="relative flex-1">
          <Search className="w-[18px] h-[18px] text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.query}
            onChange={(e) => update('query', e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full h-12 pl-11 pr-4 rounded-2xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 card-soft focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600 transition-colors"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowAdvanced((prev) => !prev)}
          aria-label={showAdvanced ? t.filtersHide : t.filtersToggle}
          title={showAdvanced ? t.filtersHide : t.filtersToggle}
          className={`h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors cursor-pointer card-soft ${
            showAdvanced
              ? 'bg-brand-900 text-white'
              : 'bg-brand-700 text-white hover:bg-brand-800'
          }`}
        >
          <SlidersHorizontal className="w-5 h-5" />
        </button>

        <button
          type="submit"
          className="hidden sm:inline-flex h-12 px-6 rounded-2xl bg-brand-950 text-white text-sm font-semibold items-center justify-center hover:bg-brand-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t.searchButton}
        </button>
      </form>

      {/* Quick location + filter chip row on browse screen (matching right screen of reference) */}
      {variant === 'browse' && (
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:max-w-xs">
            <MapPin className="w-4 h-4 text-brand-700 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={filters.area}
              onChange={(e) => update('area', e.target.value)}
              aria-label={t.areaLabel}
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-600"
            >
              <option value="">{t.allAreas}</option>
              {KISHOREGANJ_AREAS.map((a) => (
                <option key={a.value} value={a.value}>
                  {lang === 'bn' ? a.labelBn : a.labelEn}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className="h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-medium text-slate-700 inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-brand-700" />
            {lang === 'bn' ? 'ফিল্টার' : 'Filter'}
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="h-10 px-3 rounded-xl text-xs font-semibold text-brand-700 hover:bg-brand-50 inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.filtersReset}</span>
            </button>
          )}
        </div>
      )}

      {/* Transparent keyword-parser feedback */}
      {filters.query.trim() && hasActiveHints && (
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 px-1">
          <span className="font-semibold text-brand-700">{t.detectedLabel}</span>
          {parsedHints.area && <span>{getAreaLabel(parsedHints.area, lang)}</span>}
          {parsedHints.category && (
            <>
              <span aria-hidden="true">·</span>
              <span>{getCategoryLabel(parsedHints.category, lang)}</span>
            </>
          )}
          {parsedHints.maxPrice !== undefined && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'bn' ? 'সর্বোচ্চ' : 'Max'}{' '}
                {formatPrice({ priceBdt: parsedHints.maxPrice, isNegotiable: false }, lang)}
              </span>
            </>
          )}
          {parsedHints.minPrice !== undefined && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'bn' ? 'সর্বনিম্ন' : 'Min'}{' '}
                {formatPrice({ priceBdt: parsedHints.minPrice, isNegotiable: false }, lang)}
              </span>
            </>
          )}
        </div>
      )}

      {showAdvanced && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 card-soft grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.categoryLabel}
            </label>
            <select
              value={filters.category}
              onChange={(e) => update('category', e.target.value as LandCategory | 'all')}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-600"
            >
              <option value="all">{t.allCategories}</option>
              {LAND_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {lang === 'bn' ? c.labelBn : c.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.areaLabel}
            </label>
            <select
              value={filters.area}
              onChange={(e) => update('area', e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-600"
            >
              <option value="">{t.allAreas}</option>
              {KISHOREGANJ_AREAS.map((a) => (
                <option key={a.value} value={a.value}>
                  {lang === 'bn' ? a.labelBn : a.labelEn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.minPriceLabel}
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={filters.minPrice}
              onChange={(e) => update('minPrice', e.target.value)}
              placeholder="e.g. 200000"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.maxPriceLabel}
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={filters.maxPrice}
              onChange={(e) => update('maxPrice', e.target.value)}
              placeholder="e.g. 1000000"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.minSizeLabel}
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={filters.minSize}
              onChange={(e) => update('minSize', e.target.value)}
              placeholder="e.g. 3"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.roadWidthLabel}
            </label>
            <select
              value={filters.minRoadWidth}
              onChange={(e) => update('minRoadWidth', e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-600"
            >
              <option value="">{t.anyRoad}</option>
              <option value="8">8+ ft</option>
              <option value="12">12+ ft</option>
              <option value="16">16+ ft</option>
              <option value="20">20+ ft</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.statusLabel}
            </label>
            <select
              value={filters.status}
              onChange={(e) => update('status', e.target.value as PropertyStatus | 'all')}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-600"
            >
              <option value="all">{t.statusAll}</option>
              <option value="available">{t.statusAvailable}</option>
              <option value="sold">{t.statusSold}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.sortLabel}
            </label>
            <select
              value={filters.sort}
              onChange={(e) => update('sort', e.target.value as SortOption)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-600"
            >
              <option value="newest">{t.sortNewest}</option>
              <option value="priceLow">{t.sortPriceLow}</option>
              <option value="priceHigh">{t.sortPriceHigh}</option>
              <option value="priority">{t.sortPriority}</option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between gap-3 pt-1">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-brand-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.filtersReset}
              </button>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={() => {
                onSubmitSearch();
                setShowAdvanced(false);
              }}
              className="px-5 py-2 rounded-xl bg-brand-700 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
            >
              {t.searchButton}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
