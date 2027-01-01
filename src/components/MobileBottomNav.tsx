import { Building2, Heart, Home, Shield, Tag } from 'lucide-react';
import { getTranslations } from '../i18n/translations';
import type { Language } from '../types';
import type { AppRoute } from './Header';

interface MobileBottomNavProps {
  lang: Language;
  route: AppRoute;
  favoritesCount: number;
  onNavigate: (route: AppRoute) => void;
}

export function MobileBottomNav({
  lang,
  route,
  favoritesCount,
  onNavigate,
}: MobileBottomNavProps) {
  const t = getTranslations(lang);

  const items: { key: AppRoute; label: string; icon: typeof Home }[] = [
    { key: 'home', label: t.navHome, icon: Home },
    { key: 'properties', label: t.navProperties, icon: Building2 },
    { key: 'favorites', label: t.navFavorites, icon: Heart },
    { key: 'sold', label: t.navSold, icon: Tag },
    { key: 'admin', label: t.navAdmin, icon: Shield },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/95 backdrop-blur border-t border-slate-200/80 grid grid-cols-5 px-1"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = route === item.key || (route === 'detail' && item.key === 'properties');
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onNavigate(item.key)}
            className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
              active ? 'text-brand-700 font-semibold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="relative">
              <Icon
                className={`w-5 h-5 ${active && item.key === 'favorites' ? 'fill-brand-700' : ''}`}
                strokeWidth={active ? 2.2 : 1.8}
              />
              {item.key === 'favorites' && favoritesCount > 0 && (
                <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-brand-700 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {favoritesCount}
                </span>
              )}
            </span>
            <span className="truncate max-w-[68px]">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
