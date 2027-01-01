import { ArrowRight, Heart, MapPin, Maximize2, Route } from 'lucide-react';
import type { Language, Property } from '../types';
import { getTranslations } from '../i18n/translations';
import { formatNumber, formatPrice, getAreaLabel, getCategoryLabel } from '../utils/formatters';
import { SafeImage } from './SafeImage';

interface PropertyCardProps {
  property: Property;
  lang: Language;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onViewDetails: (property: Property) => void;
  variant?: 'grid' | 'row';
}

export function PropertyCard({
  property,
  lang,
  isFavorite,
  onToggleFavorite,
  onViewDetails,
  variant = 'grid',
}: PropertyCardProps) {
  const t = getTranslations(lang);
  const title = lang === 'bn' ? property.titleBn : property.titleEn;
  const sizeText = lang === 'bn' ? property.landSizeTextBn : property.landSizeTextEn;
  const areaText = getAreaLabel(property.area, lang);
  const categoryText = getCategoryLabel(property.category, lang);
  const priceText = formatPrice(property, lang);
  const mainPhoto = property.photos[0] ?? '';
  const isSold = property.status === 'sold';
  const roadLabel =
    property.roadWidthFt > 0
      ? lang === 'bn'
        ? `${formatNumber(property.roadWidthFt, lang)} ফুট রাস্তা`
        : `${property.roadWidthFt} ft road`
      : null;

  // Compact horizontal row card on mobile/browse list (matching right screen of reference)
  if (variant === 'row') {
    return (
      <article className="group bg-white border border-slate-200/90 rounded-2xl p-2.5 flex gap-3.5 items-stretch card-soft transition-shadow hover:shadow-md">
        <div className="relative w-28 sm:w-36 shrink-0 aspect-square sm:aspect-[4/3] rounded-xl bg-slate-100 overflow-hidden">
          <button
            type="button"
            onClick={() => onViewDetails(property)}
            className="w-full h-full block cursor-pointer"
            aria-label={title}
          >
            <SafeImage
              src={mainPhoto}
              alt={title}
              fallbackTitle={title}
              className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04] ${
                isSold ? 'opacity-75 grayscale-[25%]' : ''
              }`}
            />
          </button>

          {isSold && (
            <div className="absolute inset-0 bg-slate-900/40 flex items-center justify-center pointer-events-none">
              <span className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[10px] font-bold uppercase tracking-wider">
                {t.soldBadge}
              </span>
            </div>
          )}

          {property.isDemo && !isSold && (
            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-amber-500 text-white text-[10px] font-bold">
              DEMO
            </span>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(property.id);
            }}
            aria-label={isFavorite ? t.removeFavorite : t.saveFavorite}
            className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-white/95 text-slate-600 flex items-center justify-center shadow-sm hover:text-red-600 cursor-pointer"
          >
            <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-red-600 text-red-600' : ''}`} />
          </button>
        </div>

        <div className="flex-1 min-w-0 py-0.5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-[15px] font-bold text-slate-900 leading-snug line-clamp-1">
                <button
                  type="button"
                  onClick={() => onViewDetails(property)}
                  className="text-left hover:text-brand-700 transition-colors cursor-pointer"
                >
                  {title}
                </button>
              </h3>
            </div>
            <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{areaText}</span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{categoryText}</span>
            </div>
          </div>

          <div className="text-base sm:text-lg font-bold text-brand-700 tabular-nums my-1">
            {priceText}
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-2.5 truncate">
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
                {sizeText}
              </span>
              {roadLabel && (
                <span className="hidden sm:inline-flex items-center gap-1 tabular-nums">
                  <Route className="w-3.5 h-3.5 text-slate-400" />
                  {roadLabel}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => onViewDetails(property)}
              className="text-xs font-semibold text-brand-700 hover:text-brand-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.viewDetails} →
            </button>
          </div>
        </div>
      </article>
    );
  }

  // Grid / Carousel card (matching middle screen of reference)
  return (
    <article className="group bg-white border border-slate-200/90 rounded-2xl p-2.5 flex flex-col card-soft transition-shadow duration-200 hover:shadow-md h-full">
      <div className="relative aspect-[4/3] rounded-xl bg-slate-100 overflow-hidden">
        <button
          type="button"
          onClick={() => onViewDetails(property)}
          className="w-full h-full block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-inset"
          aria-label={title}
        >
          <SafeImage
            src={mainPhoto}
            alt={title}
            fallbackTitle={title}
            className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04] ${
              isSold ? 'opacity-80 grayscale-[20%]' : ''
            }`}
          />
        </button>

        {isSold && (
          <div className="absolute inset-0 bg-slate-900/35 flex items-center justify-center pointer-events-none">
            <span className="px-4 py-1.5 rounded-xl bg-red-600 text-white text-xs sm:text-sm font-bold tracking-wider uppercase shadow-sm">
              {t.soldBadge}
            </span>
          </div>
        )}

        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
          <div>
            {property.isDemo && (
              <span className="inline-block px-2 py-0.5 rounded-lg bg-amber-500 text-white text-[10px] font-bold tracking-wide shadow-sm">
                {t.demoBadge}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(property.id);
            }}
            aria-label={isFavorite ? t.removeFavorite : t.saveFavorite}
            className={`pointer-events-auto w-8 h-8 rounded-full flex items-center justify-center shadow-sm transition-colors cursor-pointer ${
              isFavorite
                ? 'bg-white text-red-600'
                : 'bg-white/95 text-brand-700 hover:text-red-600'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-red-600 text-red-600' : ''}`} />
          </button>
        </div>
      </div>

      <div className="pt-3 px-1.5 pb-1 flex-1 flex flex-col">
        <h3 className="text-[15px] sm:text-base font-bold text-slate-900 leading-snug line-clamp-1 mb-0.5">
          <button
            type="button"
            onClick={() => onViewDetails(property)}
            className="text-left hover:text-brand-700 transition-colors cursor-pointer"
          >
            {title}
          </button>
        </h3>

        <div className="text-xs text-slate-500 mb-2 truncate">
          {areaText}
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span>{categoryText}</span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span className={isSold ? 'text-red-600 font-semibold' : 'text-emerald-700 font-semibold'}>
            {isSold ? t.soldBadge : t.availableBadge}
          </span>
        </div>

        <div className="text-lg font-bold text-brand-700 tabular-nums mb-2.5">
          {priceText}
        </div>

        <div className="mt-auto pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs text-slate-500 min-w-0">
            <span className="inline-flex items-center gap-1 tabular-nums shrink-0">
              <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
              {sizeText}
            </span>
            {roadLabel && (
              <span className="inline-flex items-center gap-1 tabular-nums truncate">
                <Route className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{roadLabel}</span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onViewDetails(property)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold hover:bg-brand-700 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.viewDetails}
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </article>
  );
}
