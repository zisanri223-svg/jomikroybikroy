import { useState } from 'react';
import { Check, Copy, ExternalLink, HardDrive } from 'lucide-react';
import {
  FIREBASE_DATABASE_ID,
  FIREBASE_PROJECT_ID,
  FIREBASE_STORAGE_BUCKET,
  FIREBASE_STORAGE_CONSOLE_URL,
  FIREBASE_STORAGE_RULES_URL,
  STORAGE_RULES_TEXT,
} from '../constants/storageRulesTemplate';
import type { Language } from '../types';

interface FirebaseStorageSetupCardProps {
  lang: Language;
}

export function FirebaseStorageSetupCard({ lang }: FirebaseStorageSetupCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyRules = async () => {
    try {
      await navigator.clipboard.writeText(STORAGE_RULES_TEXT);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback: ignore clipboard error in restricted iframes
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-3xl space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
          <HardDrive className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {lang === 'bn'
              ? 'Firebase কানেকশন ও ছবি আপলোড সেটআপ'
              : 'Firebase Connection & Image Upload Setup'}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
            {lang === 'bn'
              ? 'ডাটাবেস (Firestore) ও লগইন সংযুক্ত আছে। সরাসরি ছবি আপলোড কাজ করতে Firebase Console থেকে Storage চালু করে নিচের Security Rules পেস্ট ও Publish করুন।'
              : 'Firestore and Auth are connected. To enable direct file uploads, activate Firebase Storage in the console and publish the security rules below.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-slate-500">Project ID</div>
          <div className="font-semibold text-slate-900 mt-0.5 break-all">{FIREBASE_PROJECT_ID}</div>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-slate-500">Firestore DB</div>
          <div className="font-semibold text-slate-900 mt-0.5 break-all">{FIREBASE_DATABASE_ID}</div>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <div className="text-slate-500">Storage Bucket</div>
          <div className="font-semibold text-slate-900 mt-0.5 break-all">
            {FIREBASE_STORAGE_BUCKET}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <a
          href={FIREBASE_STORAGE_CONSOLE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-700 text-white text-xs font-semibold hover:bg-brand-800 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          {lang === 'bn' ? '১. Firebase Storage খুলুন' : '1. Open Firebase Storage'}
        </a>
        <a
          href={FIREBASE_STORAGE_RULES_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          {lang === 'bn' ? '২. Storage Rules খুলুন' : '2. Open Storage Rules'}
        </a>
        <button
          type="button"
          onClick={handleCopyRules}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-brand-200 bg-brand-50 text-brand-800 text-xs font-semibold hover:bg-brand-100 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied
            ? lang === 'bn'
              ? 'কপি হয়েছে!'
              : 'Copied!'
            : lang === 'bn'
              ? 'storage.rules কপি করুন'
              : 'Copy storage.rules'}
        </button>
      </div>

      <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-200 text-[11px] leading-relaxed overflow-x-auto max-h-52">
        <code>{STORAGE_RULES_TEXT}</code>
      </pre>
    </div>
  );
}
