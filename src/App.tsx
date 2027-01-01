import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { DEFAULT_SITE_CONFIG, LAND_CATEGORIES } from './constants/areas';
import { getLocalPreviewDemoProperties } from './data/demoProperties';
import { auth, testConnection } from './firebase';
import { useFavorites } from './hooks/useFavorites';
import { getTranslations } from './i18n/translations';
import {
  fetchPropertyById,
  fetchPublishedProperties,
  fetchSiteConfig,
} from './services/firestoreService';
import { filterAndSortProperties } from './services/searchParser';
import type { LandCategory, Language, Property, SearchFilters, SiteConfig } from './types';
import { formatNumber } from './utils/formatters';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FavoritesView } from './components/FavoritesView';
import { Footer } from './components/Footer';
import { Header, type AppRoute } from './components/Header';
import { HomePage } from './components/HomePage';
import { MobileBottomNav } from './components/MobileBottomNav';
import { PropertyCard } from './components/PropertyCard';
import { PropertyDetailPage } from './components/PropertyDetailPage';
import { SearchFilterBar } from './components/SearchFilterBar';

const INITIAL_FILTERS: SearchFilters = {
  query: '',
  category: 'all',
  area: '',
  minPrice: '',
  maxPrice: '',
  minSize: '',
  maxSize: '',
  minRoadWidth: '',
  status: 'all',
  sort: 'newest',
};

function parseHashRoute(): { route: AppRoute; propertyId: string | null } {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (hash.startsWith('property/')) {
    const id = hash.slice('property/'.length).split('?')[0];
    return { route: 'detail', propertyId: id || null };
  }
  if (hash === 'properties') return { route: 'properties', propertyId: null };
  if (hash === 'sold') return { route: 'sold', propertyId: null };
  if (hash === 'favorites') return { route: 'favorites', propertyId: null };
  if (hash === 'admin') return { route: 'admin', propertyId: null };
  return { route: 'home', propertyId: null };
}

function MainApp() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem('kg_land_lang');
      return saved === 'en' ? 'en' : 'bn';
    } catch {
      return 'bn';
    }
  });

  const [routeState, setRouteState] = useState<{ route: AppRoute; propertyId: string | null }>(() =>
    parseHashRoute(),
  );
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [publishedProperties, setPublishedProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isDemoPreviewMode, setIsDemoPreviewMode] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>(INITIAL_FILTERS);

  const { favoriteIds, toggleFavorite, isFavorite } = useFavorites();
  const t = getTranslations(lang);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem('kg_land_lang', lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    testConnection();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const onHashChange = () => setRouteState(parseHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const loadPublicData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [propsList, config] = await Promise.all([
        fetchPublishedProperties(),
        fetchSiteConfig(),
      ]);
      setPublishedProperties(propsList);
      setSiteConfig(config);
      if (propsList.length > 0) {
        setIsDemoPreviewMode(false);
      }
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'ডেটাবেস থেকে তথ্য লোড করা যায়নি।'
            : 'Unable to load listings from Firestore.',
      );
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  const effectiveProperties = useMemo(() => {
    if (publishedProperties.length > 0) return publishedProperties;
    if (isDemoPreviewMode) return getLocalPreviewDemoProperties();
    return [];
  }, [publishedProperties, isDemoPreviewMode]);

  // Resolve detail property from cache or direct Firestore fetch
  useEffect(() => {
    if (routeState.route !== 'detail' || !routeState.propertyId) {
      setSelectedProperty(null);
      return;
    }
    const targetId = routeState.propertyId;
    const localMatch = effectiveProperties.find((p) => p.id === targetId);
    if (localMatch) {
      setSelectedProperty(localMatch);
      return;
    }
    if (targetId.startsWith('demo-preview-')) {
      const demo = getLocalPreviewDemoProperties().find((p) => p.id === targetId) ?? null;
      setSelectedProperty(demo);
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    fetchPropertyById(targetId)
      .then((fetched) => {
        if (!cancelled) setSelectedProperty(fetched);
      })
      .catch(() => {
        if (!cancelled) setSelectedProperty(null);
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [routeState, effectiveProperties]);

  const navigate = (route: AppRoute, propertyId?: string) => {
    if (route === 'detail' && propertyId) {
      window.location.hash = `#/property/${propertyId}`;
    } else if (route === 'home') {
      window.location.hash = '#/';
    } else {
      window.location.hash = `#/${route}`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewDetails = (property: Property) => {
    setSelectedProperty(property);
    navigate('detail', property.id);
  };

  const handleSelectCategory = (category: LandCategory) => {
    setFilters({ ...INITIAL_FILTERS, category, status: 'available' });
    navigate('properties');
  };

  const handleSelectArea = (area: string) => {
    setFilters({ ...INITIAL_FILTERS, area, status: 'available' });
    navigate('properties');
  };

  const { results: filteredProperties, parsedHints } = useMemo(
    () => filterAndSortProperties(effectiveProperties, filters),
    [effectiveProperties, filters],
  );

  const soldProperties = useMemo(
    () => effectiveProperties.filter((p) => p.status === 'sold'),
    [effectiveProperties],
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#f8faff] pb-16 lg:pb-0">
      <Header
        lang={lang}
        onLanguageChange={setLang}
        route={routeState.route}
        onNavigate={(r) => navigate(r)}
        siteConfig={siteConfig}
        favoritesCount={favoriteIds.length}
      />

      {loadError && routeState.route !== 'admin' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 w-full">
          <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm">
            {loadError}
          </div>
        </div>
      )}

      <main className="flex-1">
        {routeState.route === 'home' && (
          <HomePage
            lang={lang}
            siteConfig={siteConfig}
            allProperties={effectiveProperties}
            loading={loading}
            isDemoPreviewMode={isDemoPreviewMode}
            onEnableDemoPreview={() => setIsDemoPreviewMode(true)}
            onExitDemoPreview={() => setIsDemoPreviewMode(false)}
            filters={filters}
            parsedHints={parsedHints}
            onFiltersChange={setFilters}
            onResetFilters={() => setFilters(INITIAL_FILTERS)}
            onSubmitSearch={() => navigate('properties')}
            onSelectCategory={handleSelectCategory}
            onSelectArea={handleSelectArea}
            onViewAllProperties={() => {
              setFilters(INITIAL_FILTERS);
              navigate('properties');
            }}
            onViewSoldProperties={() => navigate('sold')}
            onViewDetails={handleViewDetails}
            isFavorite={isFavorite}
            onToggleFavorite={toggleFavorite}
          />
        )}

        {routeState.route === 'properties' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                {t.searchResultsHeading}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5 tabular-nums">
                {formatNumber(filteredProperties.length, lang)} {t.resultsCount}
              </p>
            </div>

            {/* Interactive category buttons row (matching reference right screen) */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, category: 'all' }))}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filters.category === 'all'
                    ? 'bg-brand-700 text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-brand-400'
                }`}
              >
                {t.allCategories}
              </button>
              {LAND_CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, category: cat.value }))}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    filters.category === cat.value
                      ? 'bg-brand-700 text-white shadow-sm'
                      : 'bg-white text-slate-700 border border-slate-200 hover:border-brand-400'
                  }`}
                >
                  {lang === 'bn' ? cat.labelBn : cat.labelEn}
                </button>
              ))}
            </div>

            {isDemoPreviewMode && (
              <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm">
                <span className="font-bold mr-2">{t.demoBadge}</span>
                {t.demoBannerText}
              </div>
            )}

            <SearchFilterBar
              lang={lang}
              filters={filters}
              onChange={setFilters}
              onReset={() => setFilters(INITIAL_FILTERS)}
              onSubmitSearch={() => {}}
              parsedHints={parsedHints}
              compact
              variant="browse"
            />

            {loading ? (
              <div className="py-12 text-center text-sm text-slate-500">{t.loadingText}</div>
            ) : filteredProperties.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center card-soft">
                <h2 className="text-base font-semibold text-slate-900 mb-2">{t.noResultsTitle}</h2>
                <p className="text-sm text-slate-600 mb-5">{t.noResultsSub}</p>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setFilters(INITIAL_FILTERS)}
                    className="px-5 py-2.5 rounded-full bg-brand-700 text-white text-sm font-semibold hover:bg-brand-800 cursor-pointer"
                  >
                    {t.filtersReset}
                  </button>
                  {effectiveProperties.length === 0 && (
                    <button
                      type="button"
                      onClick={() => setIsDemoPreviewMode(true)}
                      className="px-5 py-2.5 rounded-full border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      {t.previewDemoBtn}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Mobile/tablet compact horizontal list cards (matching reference right screen) */}
                <div className="space-y-3 lg:hidden">
                  {filteredProperties.map((property) => (
                    <PropertyCard
                      key={property.id}
                      property={property}
                      lang={lang}
                      isFavorite={isFavorite(property.id)}
                      onToggleFavorite={toggleFavorite}
                      onViewDetails={handleViewDetails}
                      variant="row"
                    />
                  ))}
                </div>

                {/* Desktop 3-column grid */}
                <div className="hidden lg:grid lg:grid-cols-3 gap-6">
                  {filteredProperties.map((property) => (
                    <PropertyCard
                      key={property.id}
                      property={property}
                      lang={lang}
                      isFavorite={isFavorite(property.id)}
                      onToggleFavorite={toggleFavorite}
                      onViewDetails={handleViewDetails}
                    />
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {routeState.route === 'sold' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{t.soldHeading}</h1>
              <p className="text-sm text-slate-600 mt-1">{t.soldSub}</p>
            </div>
            {soldProperties.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm text-slate-600">
                {lang === 'bn'
                  ? 'এখনো কোনো বিক্রিত জমি যুক্ত করা হয়নি।'
                  : 'No sold properties are currently listed.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {soldProperties.map((property) => (
                  <PropertyCard
                    key={property.id}
                    property={property}
                    lang={lang}
                    isFavorite={isFavorite(property.id)}
                    onToggleFavorite={toggleFavorite}
                    onViewDetails={handleViewDetails}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {routeState.route === 'favorites' && (
          <FavoritesView
            lang={lang}
            properties={effectiveProperties}
            favoriteIds={favoriteIds}
            onToggleFavorite={toggleFavorite}
            onViewDetails={handleViewDetails}
            onBrowseAll={() => navigate('properties')}
          />
        )}

        {routeState.route === 'detail' && (
          detailLoading ? (
            <div className="max-w-7xl mx-auto px-4 py-20 text-center text-sm text-slate-500">
              {t.loadingText}
            </div>
          ) : selectedProperty ? (
            <PropertyDetailPage
              property={selectedProperty}
              lang={lang}
              siteConfig={siteConfig}
              isFavorite={isFavorite(selectedProperty.id)}
              onToggleFavorite={toggleFavorite}
              onBack={() => navigate('properties')}
              isDemoPreviewMode={isDemoPreviewMode}
            />
          ) : (
            <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
              <h1 className="text-xl font-bold text-slate-900">{t.noResultsTitle}</h1>
              <button
                type="button"
                onClick={() => navigate('properties')}
                className="px-5 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-semibold hover:bg-brand-800 cursor-pointer"
              >
                {t.backToList}
              </button>
            </div>
          )
        )}

        {routeState.route === 'admin' && (
          <AdminDashboard
            lang={lang}
            user={user}
            authReady={authReady}
            siteConfig={siteConfig}
            onSiteConfigUpdated={setSiteConfig}
            onPublicDataChanged={loadPublicData}
          />
        )}
      </main>

      <Footer lang={lang} siteConfig={siteConfig} onNavigate={(r) => navigate(r)} />
      <MobileBottomNav
        lang={lang}
        route={routeState.route}
        favoritesCount={favoriteIds.length}
        onNavigate={(r) => navigate(r)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
