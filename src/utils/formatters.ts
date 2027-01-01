import type { Language, Property } from '../types';
import { KISHOREGANJ_AREAS, LAND_CATEGORIES } from '../constants/areas';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => BN_DIGITS[Number(digit)] ?? digit);
}

export function toEnglishDigits(value: string): string {
  return value.replace(/[০-৯]/g, (ch) => {
    const idx = BN_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

export function formatNumber(value: number, lang: Language): string {
  const formatted = new Intl.NumberFormat('en-IN').format(value);
  return lang === 'bn' ? toBengaliDigits(formatted) : formatted;
}

export function formatPrice(property: Pick<Property, 'priceBdt' | 'isNegotiable'>, lang: Language): string {
  if (property.isNegotiable || property.priceBdt <= 0) {
    return lang === 'bn' ? 'আলোচনা সাপেক্ষে' : 'Negotiable';
  }

  const amount = property.priceBdt;

  if (amount >= 10000000) {
    const crore = amount / 10000000;
    const rounded = Number.isInteger(crore) ? crore.toString() : crore.toFixed(2).replace(/\.?0+$/, '');
    return lang === 'bn' ? `৳ ${toBengaliDigits(rounded)} কোটি` : `৳ ${rounded} Crore`;
  }

  if (amount >= 100000) {
    const lakh = amount / 100000;
    const rounded = Number.isInteger(lakh) ? lakh.toString() : lakh.toFixed(2).replace(/\.?0+$/, '');
    return lang === 'bn' ? `৳ ${toBengaliDigits(rounded)} লাখ` : `৳ ${rounded} Lakh`;
  }

  return `৳ ${formatNumber(amount, lang)}`;
}

export function getCategoryLabel(category: string, lang: Language): string {
  const found = LAND_CATEGORIES.find((c) => c.value === category);
  if (!found) return category;
  return lang === 'bn' ? found.labelBn : found.labelEn;
}

export function getAreaLabel(areaValue: string, lang: Language): string {
  const found = KISHOREGANJ_AREAS.find((a) => a.value === areaValue);
  if (!found) return areaValue;
  return lang === 'bn' ? found.labelBn : found.labelEn;
}

export function buildTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return `tel:${cleaned}`;
}

export function buildWhatsAppHref(whatsapp: string, message?: string): string {
  let digits = whatsapp.replace(/\D/g, '');
  if (digits.startsWith('01') && digits.length === 11) {
    digits = `88${digits}`;
  }
  const base = `https://wa.me/${digits}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function getYouTubeEmbedUrl(rawUrl: string): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (!['https:', 'http:'].includes(parsed.protocol)) return null;
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname.startsWith('/embed/')) {
        const id = parsed.pathname.split('/')[2];
        return /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? `https://www.youtube.com/embed/${id}` : null;
      }
      const id = parsed.searchParams.get('v') ?? '';
      return /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? `https://www.youtube.com/embed/${id}` : null;
    }
    return null;
  } catch {
    return null;
  }
}

export function isSafeExternalUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validatePhoneInput(phone: string): boolean {
  const normalized = toEnglishDigits(phone).trim();
  return /^[0-9+\-\s()]{7,24}$/.test(normalized);
}

export function formatShortDate(date: Date | null, lang: Language): string {
  if (!date) return '';
  return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
