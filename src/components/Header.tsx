import { useState } from 'react';
import { Heart, Menu, Shield, X } from 'lucide-react';
import type { Language, SiteConfig } from '../types';
import { getTranslations } from '../i18n/translations';
import { BrandLogo } from './BrandLogo';

export type AppRoute = 'home' | 'properties' | 'sold' | 'favorites' | 'detail' | 'admin';

interface HeaderProps {
  lang: Language;
  onLanguageChange: (lang: Language) => void;
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  siteConfig: SiteConfig;
  favoritesCount: number;
}

export function Header({
  lang,
  onLanguageChange,
  route,
  onNavigate,
  siteConfig,
  favoritesCount,
}: HeaderProps) {
  const t = getTranslations(lang);
  const [mobileOpen, setMobileOpen] = useState(false);
  const brandName = lang === 'bn' ? siteConfig.brandNameBn : siteConfig.brandNameEn;

  const navItems: { key: AppRoute; label: string }[] = [
    { key: 'home', label: t.navHome },
    { key: 'properties', label: t.navProperties },
    { key: 'sold', label: t.navSold },
    {
      key: 'favorites',
      label: favoritesCount > 0 ? `${t.navFavorites} (${favoritesCount})` : t.navFavorites,
    },
  ];

  const handleNav = (target: AppRoute) => {
    setMobileOpen(false);
    onNavigate(target);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand mark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 rounded-lg"
        >
          <BrandLogo logoUrl={siteConfig.logoUrl} brandName={brandName} compact />
          <span className="text-[15px] sm:text-base font-bold tracking-tight text-brand-950 truncate max-w-[190px] sm:max-w-[260px]">
            {brandName}
          </span>
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600">
          {navItems.map((item) => {
            const active = route === item.key || (route === 'detail' && item.key === 'properties');
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNav(item.key)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-brand-700 text-brand-900 font-semibold'
                    : 'border-transparent hover:text-brand-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <a
            href="#contact-section"
            onClick={(e) => {
              if (route !== 'home') {
                e.preventDefault();
                handleNav('home');
                setTimeout(() => {
                  document.getElementById('contact-section')?.scrollIntoView({ behavior: 'smooth' });
                }, 100);
              }
            }}
            className="py-1 border-b-2 border-transparent hover:text-brand-900 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0"
          >
            {t.navContact}
          </a>
        </nav>

        {/* Zone 3: Language toggle + Admin action (desktop) & menu trigger (mobile) */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div
            className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 border border-slate-200"
            role="group"
            aria-label="Language switch"
          >
            <button
              type="button"
              onClick={() => onLanguageChange('bn')}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'bn'
                  ? 'bg-brand-700 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('en')}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'en'
                  ? 'bg-brand-700 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleNav('admin')}
            className={`hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              route === 'admin'
                ? 'bg-brand-950 text-white'
                : 'bg-brand-50 text-brand-800 hover:bg-brand-100 border border-brand-100'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            {t.navAdmin}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-3 space-y-1">
          {navItems.map((item) => {
            const active = route === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNav(item.key)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                  active ? 'bg-brand-50 text-brand-800 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{item.label}</span>
                {item.key === 'favorites' && favoritesCount > 0 && (
                  <Heart className="w-4 h-4 text-brand-700 fill-brand-700" />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-brand-800 bg-brand-50 mt-2 cursor-pointer"
          >
            <Shield className="w-4 h-4" />
            {t.navAdmin}
          </button>
        </div>
      )}
    </header>
  );
}
