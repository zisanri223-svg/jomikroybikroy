import { useState } from 'react';
import { isSafeExternalUrl } from '../utils/formatters';

interface BrandLogoProps {
  logoUrl: string;
  brandName: string;
  compact?: boolean;
}

export function BrandLogo({ logoUrl, brandName, compact = false }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);
  const showCustom = Boolean(logoUrl && isSafeExternalUrl(logoUrl) && !failed);

  if (showCustom) {
    return (
      <img
        src={logoUrl}
        alt={brandName}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${compact ? 'w-8 h-8' : 'w-9 h-9'} rounded-xl object-cover shrink-0 border border-slate-200 bg-white`}
      />
    );
  }

  return (
    <div
      className={`${compact ? 'w-8 h-8' : 'w-9 h-9'} rounded-xl bg-brand-700 flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-5 h-5 text-white"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z" />
        <path d="M8 21v-5.5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1V21" />
        <path d="M3 14.5h5M16 14.5h5" strokeOpacity="0.55" />
      </svg>
    </div>
  );
}
