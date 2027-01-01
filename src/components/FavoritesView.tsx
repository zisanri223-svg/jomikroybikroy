import { Heart } from 'lucide-react';
import { getTranslations } from '../i18n/translations';
import type { Language, Property } from '../types';
import { PropertyCard } from './PropertyCard';

interface FavoritesViewProps {
  lang: Language;
  properties: Property[];
  favoriteIds: string[];
  onToggleFavorite: (id: string) => void;
  onViewDetails: (property: Property) => void;
  onBrowseAll: () => void;
}

export function FavoritesView({
  lang,
  properties,
  favoriteIds,
  onToggleFavorite,
  onViewDetails,
  onBrowseAll,
}: FavoritesViewProps) {
  const t = getTranslations(lang);
  const favoriteProperties = properties.filter((p) => favoriteIds.includes(p.id));

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{t.favoritesHeading}</h1>
        <p className="text-sm text-slate-600 mt-1">{t.favoritesSub}</p>
      </div>

      {favoriteProperties.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mx-auto mb-4">
            <Heart className="w-6 h-6" />
          </div>
          <h2 className="text-base font-semibold text-slate-900 mb-2">{t.favoritesEmpty}</h2>
          <button
            type="button"
            onClick={onBrowseAll}
            className="mt-3 px-6 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-semibold hover:bg-brand-800 transition-colors cursor-pointer"
          >
            {t.favoritesEmptyCta}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {favoriteProperties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              lang={lang}
              isFavorite
              onToggleFavorite={onToggleFavorite}
              onViewDetails={onViewDetails}
            />
          ))}
        </div>
      )}
    </section>
  );
}
