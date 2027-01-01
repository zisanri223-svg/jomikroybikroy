import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { Language, SiteConfig } from '../types';
import { getTranslations } from '../i18n/translations';
import { buildTelHref, buildWhatsAppHref } from '../utils/formatters';
import { BrandLogo } from './BrandLogo';
import type { AppRoute } from './Header';

interface FooterProps {
  lang: Language;
  siteConfig: SiteConfig;
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ lang, siteConfig, onNavigate }: FooterProps) {
  const t = getTranslations(lang);
  const brandName = lang === 'bn' ? siteConfig.brandNameBn : siteConfig.brandNameEn;
  const tagline = lang === 'bn' ? siteConfig.taglineBn : siteConfig.taglineEn;
  const officeLocation = lang === 'bn' ? siteConfig.officeLocationBn : siteConfig.officeLocationEn;
  const officeHours = lang === 'bn' ? siteConfig.officeHoursBn : siteConfig.officeHoursEn;

  return (
    <footer className="bg-brand-950 text-slate-200 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <BrandLogo logoUrl={siteConfig.logoUrl} brandName={brandName} />
              <div>
                <div className="font-bold text-white text-base leading-tight">{brandName}</div>
                <div className="text-xs text-slate-400 mt-0.5">{t.directOwnerNote}</div>
              </div>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">{tagline}</p>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">{t.privacyNote}</p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">
              {lang === 'bn' ? 'প্রয়োজনীয় লিংক' : 'Navigation'}
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.navHome}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('properties')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.navProperties}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('sold')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.navSold}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('favorites')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.navFavorites}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.navAdmin}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">{t.contactHeading}</h3>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
                <span>{officeLocation}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
                <span>{officeHours}</span>
              </li>
              <li className="pt-2 flex flex-wrap gap-2.5">
                <a
                  href={buildTelHref(siteConfig.phone)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-brand-950 text-xs font-semibold hover:bg-brand-50 transition-colors tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {siteConfig.phone}
                </a>
                <a
                  href={buildWhatsAppHref(siteConfig.whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  {t.whatsappOwner}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            © {new Date().getFullYear()} {brandName}. {t.footerRights}.
          </span>
          <span>Kishoreganj Sadar, Bangladesh</span>
        </div>
      </div>
    </footer>
  );
}
