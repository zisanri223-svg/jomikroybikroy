import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  Route,
  Trees,
  Video,
  X,
} from 'lucide-react';
import { getTranslations } from '../i18n/translations';
import { submitVisitRequest } from '../services/firestoreService';
import type { Language, Property, SiteConfig, VisitTimeSlot } from '../types';
import {
  buildTelHref,
  buildWhatsAppHref,
  formatPrice,
  getAreaLabel,
  getCategoryLabel,
  getYouTubeEmbedUrl,
  isSafeExternalUrl,
  validatePhoneInput,
} from '../utils/formatters';
import { SafeImage } from './SafeImage';

interface PropertyDetailPageProps {
  property: Property;
  lang: Language;
  siteConfig: SiteConfig;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onBack: () => void;
  isDemoPreviewMode: boolean;
}

export function PropertyDetailPage({
  property,
  lang,
  siteConfig,
  isFavorite,
  onToggleFavorite,
  onBack,
  isDemoPreviewMode,
}: PropertyDetailPageProps) {
  const t = getTranslations(lang);
  const title = lang === 'bn' ? property.titleBn : property.titleEn;
  const address = lang === 'bn' ? property.addressBn : property.addressEn;
  const sizeText = lang === 'bn' ? property.landSizeTextBn : property.landSizeTextEn;
  const roadAccess = lang === 'bn' ? property.roadAccessBn : property.roadAccessEn;
  const surroundings = lang === 'bn' ? property.surroundingsBn : property.surroundingsEn;
  const description = lang === 'bn' ? property.descriptionBn : property.descriptionEn;
  const categoryText = getCategoryLabel(property.category, lang);
  const areaText = getAreaLabel(property.area, lang);
  const priceText = formatPrice(property, lang);
  const isSold = property.status === 'sold';

  const photos = property.photos.length > 0 ? property.photos : [''];
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Visit request form state
  const [visitorName, setVisitorName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86400000);
    return tomorrow.toISOString().split('T')[0];
  });
  const [preferredTime, setPreferredTime] = useState<VisitTimeSlot>('morning');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const youtubeEmbed = getYouTubeEmbedUrl(property.videoUrl);
  const hasSafeVideo = Boolean(property.videoUrl && isSafeExternalUrl(property.videoUrl));

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') setActiveIndex((prev) => (prev + 1) % photos.length);
      if (e.key === 'ArrowLeft') setActiveIndex((prev) => (prev - 1 + photos.length) % photos.length);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, photos.length]);

  const whatsappMessage =
    lang === 'bn'
      ? `আসসালামু আলাইকুম, আমি "${property.titleBn}" (${areaText}, ${sizeText}) জমিটি সম্পর্কে জানতে চাই।`
      : `Hello, I am interested in "${property.titleEn}" (${areaText}, ${sizeText}).`;

  const handleVisitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (visitorName.trim().length < 2) {
      setSubmitError(lang === 'bn' ? 'অনুগ্রহ করে আপনার নাম লিখুন।' : 'Please enter your name.');
      return;
    }
    if (!validatePhoneInput(phone)) {
      setSubmitError(
        lang === 'bn' ? 'অনুগ্রহ করে সঠিক মোবাইল নম্বর দিন।' : 'Please enter a valid phone number.',
      );
      return;
    }
    if (!preferredDate) {
      setSubmitError(
        lang === 'bn' ? 'অনুগ্রহ করে একটি তারিখ নির্বাচন করুন।' : 'Please select a preferred date.',
      );
      return;
    }

    // Local preview demo listings are not stored in Firestore, so show honest feedback.
    if (isDemoPreviewMode && property.id.startsWith('demo-preview-')) {
      setSubmitSuccess(true);
      return;
    }

    setSubmitting(true);
    try {
      await submitVisitRequest({
        propertyId: property.id,
        propertyTitle: lang === 'bn' ? property.titleBn : property.titleEn,
        visitorName,
        phone,
        preferredDate,
        preferredTime,
        message,
      });
      setSubmitSuccess(true);
      setVisitorName('');
      setPhone('');
      setMessage('');
    } catch {
      setSubmitError(
        lang === 'bn'
          ? 'অনুরোধ পাঠানো যায়নি। অনুগ্রহ করে সরাসরি কল বা হোয়াটসঅ্যাপে যোগাযোগ করুন।'
          : 'Could not send request. Please call or message directly on WhatsApp.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-brand-800 mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        {t.backToList}
      </button>

      {property.isDemo && (
        <div className="mb-6 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          <span className="font-bold mr-2">{t.demoBadge}</span>
          {t.demoBannerText}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Photos & Property Information */}
        <div className="lg:col-span-7 space-y-6">
          {/* Main Gallery */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="relative aspect-[16/10] bg-slate-100">
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="w-full h-full block cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-inset"
                aria-label="Open full-screen gallery"
              >
                <SafeImage
                  src={photos[activeIndex] ?? ''}
                  alt={`${title} - ${activeIndex + 1}`}
                  fallbackTitle={title}
                  loading="eager"
                />
              </button>

              {isSold && (
                <div className="absolute inset-0 bg-slate-900/40 flex items-center justify-center pointer-events-none">
                  <span className="px-6 py-2.5 rounded-xl bg-red-600 text-white text-base font-bold tracking-wider uppercase shadow">
                    {t.soldBadge}
                  </span>
                </div>
              )}

              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((prev) => (prev - 1 + photos.length) % photos.length)}
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-white/90 text-slate-900 flex items-center justify-center hover:bg-white shadow-sm cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((prev) => (prev + 1) % photos.length)}
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-white/90 text-slate-900 flex items-center justify-center hover:bg-white shadow-sm cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-slate-900/75 text-white text-xs font-medium backdrop-blur hover:bg-slate-900 cursor-pointer tabular-nums"
              >
                {activeIndex + 1} / {photos.length}
              </button>
            </div>

            {photos.length > 1 && (
              <div className="p-3 flex gap-2.5 overflow-x-auto border-t border-slate-100">
                {photos.map((photo, idx) => (
                  <button
                    key={`${photo}-${idx}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`relative w-20 h-14 rounded-lg overflow-hidden shrink-0 border-2 transition-colors cursor-pointer ${
                      idx === activeIndex ? 'border-brand-700' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <SafeImage src={photo} alt={`${title} thumbnail ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title & Key Specs */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 mb-2">
                <span className="font-semibold text-brand-800">{categoryText}</span>
                <span aria-hidden="true">·</span>
                <span>{areaText}</span>
                <span aria-hidden="true">·</span>
                <span className={isSold ? 'text-red-600 font-semibold' : 'text-emerald-700 font-semibold'}>
                  {isSold ? t.soldBadge : t.availableBadge}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
                {title}
              </h1>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-y border-slate-100">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                  <Maximize2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500">{t.detailLandSize}</div>
                  <div className="text-base font-semibold text-slate-900 tabular-nums">{sizeText}</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500">{t.detailArea}</div>
                  <div className="text-base font-semibold text-slate-900">{address || areaText}</div>
                </div>
              </div>

              <div className="flex items-start gap-3 sm:col-span-2">
                <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                  <Route className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500">{t.detailRoadAccess}</div>
                  <div className="text-sm font-medium text-slate-900 leading-relaxed">
                    {roadAccess || (lang === 'bn' ? 'মালিকের সাথে কথা বলে জানুন' : 'Confirm directly with owner')}
                  </div>
                </div>
              </div>
            </div>

            {surroundings && (
              <div>
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2 mb-2">
                  <Trees className="w-4 h-4 text-brand-700" />
                  {t.detailSurroundings}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{surroundings}</p>
              </div>
            )}

            {description && (
              <div>
                <h2 className="text-base font-semibold text-slate-900 mb-2">{t.detailDescription}</h2>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{description}</p>
              </div>
            )}

            {hasSafeVideo && (
              <div className="pt-4 border-t border-slate-100">
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2 mb-3">
                  <Video className="w-4 h-4 text-brand-700" />
                  {t.detailVideo}
                </h2>
                {youtubeEmbed ? (
                  <div className="aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
                    <iframe
                      src={youtubeEmbed}
                      title={title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <a
                    href={property.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-brand-800 hover:bg-brand-50"
                  >
                    <ExternalLink className="w-4 h-4" />
                    {t.openVideo}
                  </a>
                )}
              </div>
            )}

            <p className="text-xs text-slate-400 pt-2">{t.privacyNote}</p>
          </div>
        </div>

        {/* Right: Price, Direct Contact & Visit Time Request */}
        <aside className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500 mb-1">{t.detailPrice}</div>
                <div className="text-3xl font-bold text-brand-900 tabular-nums">{priceText}</div>
                <div className="text-xs text-slate-500 mt-1">{t.directOwnerNote}</div>
              </div>
              <button
                type="button"
                onClick={() => onToggleFavorite(property.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                  isFavorite
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFavorite ? 'fill-red-600 text-red-600' : ''}`} />
                {isFavorite ? t.removeFavorite : t.saveFavorite}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <a
                href={buildTelHref(siteConfig.phone)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand-700 text-white text-sm font-semibold hover:bg-brand-800 transition-colors"
              >
                <Phone className="w-4 h-4" />
                {t.callOwner}
              </a>
              <a
                href={buildWhatsAppHref(siteConfig.whatsapp, whatsappMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                {t.whatsappOwner}
              </a>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">{t.visitFormHeading}</h2>
                <p className="text-xs text-slate-500 leading-relaxed mt-0.5">{t.visitFormSub}</p>
              </div>
            </div>

            {isSold ? (
              <div className="p-4 rounded-xl bg-red-50 border border-red-100 text-sm text-red-800">
                {t.visitSoldNote}
              </div>
            ) : submitSuccess ? (
              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <div className="text-sm font-semibold text-emerald-900">{t.visitSuccessTitle}</div>
                <p className="text-xs text-emerald-800">{t.visitSuccessSub}</p>
                {isDemoPreviewMode && property.id.startsWith('demo-preview-') && (
                  <p className="text-[11px] text-amber-800 pt-1">
                    {lang === 'bn'
                      ? '(DEMO প্রিভিউ মোডে ডেটাবেসে সংরক্ষিত হয়নি)'
                      : '(DEMO preview mode: not written to database)'}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setSubmitSuccess(false)}
                  className="mt-2 text-xs font-semibold text-brand-700 hover:underline cursor-pointer"
                >
                  {lang === 'bn' ? 'আরেকটি অনুরোধ পাঠান' : 'Send another request'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleVisitSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.visitorNameLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.visitorPhoneLabel} *
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={24}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t.visitDateLabel} *
                    </label>
                    <input
                      type="date"
                      required
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t.visitTimeLabel} *
                    </label>
                    <select
                      value={preferredTime}
                      onChange={(e) => setPreferredTime(e.target.value as VisitTimeSlot)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-600"
                    >
                      <option value="morning">{t.slotMorning}</option>
                      <option value="afternoon">{t.slotAfternoon}</option>
                      <option value="evening">{t.slotEvening}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.visitMessageLabel}
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-600 resize-none"
                  />
                </div>

                {submitError && (
                  <p className="text-xs text-red-600 font-medium">{submitError}</p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-brand-900 text-white text-sm font-semibold hover:bg-brand-950 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? t.visitSubmitting : t.visitSubmit}
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>

      {/* Full-screen Image Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/95 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close lightbox"
            className="absolute top-4 right-4 w-11 h-11 rounded-xl bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev - 1 + photos.length) % photos.length)}
                aria-label="Previous image"
                className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-xl bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % photos.length)}
                aria-label="Next image"
                className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-xl bg-white/15 text-white flex items-center justify-center hover:bg-white/25 cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div className="max-w-5xl w-full max-h-[85vh] flex flex-col items-center">
            <img
              src={photos[activeIndex] ?? ''}
              alt={`${title} - ${activeIndex + 1}`}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[80vh] object-contain rounded-lg"
            />
            <div className="mt-3 text-xs text-slate-300 tabular-nums">
              {activeIndex + 1} / {photos.length}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
