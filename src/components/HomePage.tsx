import {
  ArrowRight,
  Building2,
  Clock,
  Eye,
  Home,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Phone,
  Sprout,
} from 'lucide-react';
import {
  HERO_IMAGE_PATH,
  KISHOREGANJ_AREAS,
  LAND_CATEGORIES,
} from '../constants/areas';
import { getTranslations } from '../i18n/translations';
import type {
  LandCategory,
  Language,
  ParsedSearchHints,
  Property,
  SearchFilters,
  SiteConfig,
} from '../types';
import { buildTelHref, buildWhatsAppHref, formatNumber } from '../utils/formatters';
import { PropertyCard } from './PropertyCard';
import { SafeImage } from './SafeImage';
import { SearchFilterBar } from './SearchFilterBar';

const CATEGORY_ICONS: Record<LandCategory, typeof Home> = {
  residential: Home,
  agricultural: Sprout,
  plot: LayoutGrid,
  commercial: Building2,
};

interface HomePageProps {
  lang: Language;
  siteConfig: SiteConfig;
  allProperties: Property[];
  loading: boolean;
  isDemoPreviewMode: boolean;
  onEnableDemoPreview: () => void;
  onExitDemoPreview: () => void;
  filters: SearchFilters;
  parsedHints: ParsedSearchHints;
  onFiltersChange: (next: SearchFilters) => void;
  onResetFilters: () => void;
  onSubmitSearch: () => void;
  onSelectCategory: (category: LandCategory) => void;
  onSelectArea: (area: string) => void;
  onViewAllProperties: () => void;
  onViewSoldProperties: () => void;
  onViewDetails: (property: Property) => void;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
}

export function HomePage({
  lang,
  siteConfig,
  allProperties,
  loading,
  isDemoPreviewMode,
  onEnableDemoPreview,
  onExitDemoPreview,
  filters,
  parsedHints,
  onFiltersChange,
  onResetFilters,
  onSubmitSearch,
  onSelectCategory,
  onSelectArea,
  onViewAllProperties,
  onViewSoldProperties,
  onViewDetails,
  isFavorite,
  onToggleFavorite,
}: HomePageProps) {
  const t = getTranslations(lang);
  const availableProperties = allProperties.filter((p) => p.status === 'available');
  const popularProperties = availableProperties
    .filter((p) => p.popular)
    .sort((a, b) => (b.priority || 0) - (a.priority || 0))
    .slice(0, 6);
  const latestProperties = [...availableProperties]
    .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0))
    .slice(0, 6);
  const soldProperties = allProperties.filter((p) => p.status === 'sold').slice(0, 3);

  const officeLocation = lang === 'bn' ? siteConfig.officeLocationBn : siteConfig.officeLocationEn;
  const officeHours = lang === 'bn' ? siteConfig.officeHoursBn : siteConfig.officeHoursEn;

  return (
    <div className="bg-[#f8faff]">
      {/* Top Search + Vibrant Royal Blue Promo Hero Card (matching reference middle screen) */}
      <section className="bg-white border-b border-slate-100 pb-7 pt-5 sm:pt-7 sm:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
          <div className="max-w-4xl mx-auto">
            <SearchFilterBar
              lang={lang}
              filters={filters}
              onChange={onFiltersChange}
              onReset={onResetFilters}
              onSubmitSearch={onSubmitSearch}
              parsedHints={parsedHints}
              compact
              variant="home"
            />
          </div>

          {/* Rounded Royal-Blue Hero Card */}
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#0f52ee] via-[#1554ec] to-[#0b3bc4] text-white card-soft">
            <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
              <div className="md:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-center relative z-10">
                <h1 className="text-[26px] sm:text-4xl lg:text-[42px] font-bold leading-[1.18] tracking-tight mb-3 text-white">
                  {t.heroTitle}
                </h1>
                <p className="text-sm sm:text-base text-blue-100 leading-relaxed max-w-lg mb-6">
                  {t.heroSubtitle}
                </p>
                <div>
                  <button
                    type="button"
                    onClick={onViewAllProperties}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-brand-700 text-sm font-bold hover:bg-blue-50 transition-colors shadow-sm cursor-pointer"
                  >
                    {t.heroPrimaryCta}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="md:col-span-6 relative min-h-[190px] sm:min-h-[250px] md:min-h-[330px] overflow-hidden">
                <SafeImage
                  src={HERO_IMAGE_PATH}
                  alt={t.heroTitle}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
                {/* Smooth gradient blend into the blue card edge */}
                <div className="hidden md:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#1248d8] to-transparent pointer-events-none" />
                <div className="md:hidden absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#1248d8] to-transparent pointer-events-none" />
              </div>
            </div>
          </div>

          {/* 4-Circle Soft-Blue Category Icon Strip (matching reference middle screen) */}
          <div className="grid grid-cols-4 gap-2 sm:gap-5 max-w-3xl mx-auto pt-1 sm:pt-3">
            {LAND_CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.value];
              const count = availableProperties.filter((p) => p.category === cat.value).length;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => onSelectCategory(cat.value)}
                  className="group flex flex-col items-center text-center gap-2 py-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 rounded-2xl"
                >
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#eff5ff] text-brand-700 border border-[#e0ebff] flex items-center justify-center transition-all duration-200 group-hover:bg-brand-700 group-hover:text-white group-hover:border-brand-700 group-hover:-translate-y-0.5">
                    <Icon className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={1.9} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-slate-900 leading-tight group-hover:text-brand-700 transition-colors">
                      {lang === 'bn' ? cat.labelBn : cat.labelEn}
                    </div>
                    <div className="hidden sm:block text-[11px] text-slate-500 tabular-nums mt-0.5">
                      {formatNumber(count, lang)} {lang === 'bn' ? 'টি জমি' : 'listings'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Honest Demo Preview Notice when enabled */}
      {isDemoPreviewMode && (
        <div className="bg-amber-50 border-b border-amber-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm text-amber-900">
            <div>
              <span className="font-bold mr-2">{t.demoBadge}</span>
              {t.demoBannerText}
            </div>
            <button
              type="button"
              onClick={onExitDemoPreview}
              className="font-semibold underline hover:text-amber-950 whitespace-nowrap shrink-0 cursor-pointer text-left"
            >
              {t.exitDemoBtn}
            </button>
          </div>
        </div>
      )}

      {/* Empty state if DB has 0 published listings */}
      {!loading && allProperties.length === 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center card-soft">
            <h2 className="text-xl font-bold text-slate-900 mb-2">{t.emptyCatalogTitle}</h2>
            <p className="text-sm text-slate-600 max-w-xl mx-auto mb-6 leading-relaxed">
              {t.emptyCatalogSub}
            </p>
            <button
              type="button"
              onClick={onEnableDemoPreview}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-brand-700 text-white text-sm font-semibold hover:bg-brand-800 transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              {t.previewDemoBtn}
            </button>
          </div>
        </section>
      )}

      {/* Loading skeleton */}
      {loading && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-2xl p-2.5 animate-pulse">
                <div className="aspect-[4/3] rounded-xl bg-slate-200" />
                <div className="p-3 space-y-2.5">
                  <div className="h-4 w-3/4 bg-slate-200 rounded" />
                  <div className="h-3 w-1/2 bg-slate-200 rounded" />
                  <div className="h-5 w-1/3 bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Popular Properties — horizontal carousel peek on mobile, 3-col grid on desktop */}
      {popularProperties.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-6">
          <div className="flex items-end justify-between gap-3 mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{t.popularHeading}</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{t.popularSub}</p>
            </div>
            <button
              type="button"
              onClick={onViewAllProperties}
              className="text-xs sm:text-sm font-semibold text-brand-700 hover:text-brand-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.viewAll}
            </button>
          </div>

          <div className="flex overflow-x-auto gap-4 pb-2 snap-x snap-mandatory no-scrollbar -mx-4 px-4 lg:mx-0 lg:px-0 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible">
            {popularProperties.map((property) => (
              <div
                key={property.id}
                className="w-[78vw] max-w-[300px] sm:w-[320px] shrink-0 snap-start lg:w-auto lg:max-w-none"
              >
                <PropertyCard
                  property={property}
                  lang={lang}
                  isFavorite={isFavorite(property.id)}
                  onToggleFavorite={onToggleFavorite}
                  onViewDetails={onViewDetails}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Latest Properties */}
      {latestProperties.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-end justify-between gap-3 mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{t.latestHeading}</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{t.latestSub}</p>
            </div>
            <button
              type="button"
              onClick={onViewAllProperties}
              className="text-xs sm:text-sm font-semibold text-brand-700 hover:text-brand-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.viewAll}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {latestProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                lang={lang}
                isFavorite={isFavorite(property.id)}
                onToggleFavorite={onToggleFavorite}
                onViewDetails={onViewDetails}
              />
            ))}
          </div>
        </section>
      )}

      {/* Search by Area */}
      <section className="bg-white border-y border-slate-100 mt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{t.areaHeading}</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{t.areaSub}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {KISHOREGANJ_AREAS.map((area) => {
              const count = availableProperties.filter((p) =>
                area.value === 'Kishoreganj Sadar' ? true : p.area === area.value,
              ).length;
              return (
                <button
                  key={area.value}
                  type="button"
                  onClick={() => onSelectArea(area.value)}
                  className="px-4 py-3.5 rounded-2xl bg-[#f5f8ff] border border-[#e5eeff] hover:border-brand-600 hover:bg-brand-50 transition-colors text-left flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <MapPin className="w-4 h-4 text-brand-700 shrink-0" />
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {lang === 'bn' ? area.labelBn : area.labelEn}
                    </span>
                  </span>
                  <span className="text-xs font-semibold text-brand-700 tabular-nums shrink-0">
                    {formatNumber(count, lang)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sold Properties */}
      {soldProperties.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-end justify-between gap-3 mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">{t.soldHeading}</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{t.soldSub}</p>
            </div>
            <button
              type="button"
              onClick={onViewSoldProperties}
              className="text-xs sm:text-sm font-semibold text-brand-700 hover:text-brand-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.viewAll}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {soldProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                lang={lang}
                isFavorite={isFavorite(property.id)}
                onToggleFavorite={onToggleFavorite}
                onViewDetails={onViewDetails}
              />
            ))}
          </div>
        </section>
      )}

      {/* Direct Contact Banner */}
      <section id="contact-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-6">
        <div className="rounded-3xl bg-gradient-to-br from-[#eff5ff] to-white border border-[#dce8ff] p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-7 card-soft">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-brand-950 mb-2">
              {t.contactHeading}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-4">
              {t.contactSub}
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-xs sm:text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-brand-700 shrink-0" />
                {officeLocation}
              </span>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-brand-700 shrink-0" />
                {officeHours}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <a
              href={buildTelHref(siteConfig.phone)}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-brand-700 text-white text-sm font-semibold hover:bg-brand-800 transition-colors tabular-nums"
            >
              <Phone className="w-4 h-4" />
              {siteConfig.phone}
            </a>
            <a
              href={buildWhatsAppHref(siteConfig.whatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              {t.whatsappOwner}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
