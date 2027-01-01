import { useState } from 'react';
import { ArrowUp, ExternalLink, Link as LinkIcon, Trash2, Upload, X } from 'lucide-react';
import { KISHOREGANJ_AREAS, LAND_CATEGORIES } from '../constants/areas';
import { FIREBASE_STORAGE_CONSOLE_URL } from '../constants/storageRulesTemplate';
import { getTranslations } from '../i18n/translations';
import { uploadImageToStorage } from '../services/firestoreService';
import type { LandCategory, Language, Property, PropertyInput, PropertyStatus } from '../types';
import { isSafeExternalUrl } from '../utils/formatters';

interface AdminPropertyModalProps {
  lang: Language;
  initialProperty: Property | null;
  onClose: () => void;
  onSave: (input: PropertyInput, existingId?: string) => Promise<void>;
}

const EMPTY_FORM: PropertyInput = {
  titleBn: '',
  titleEn: '',
  category: 'residential',
  area: 'Kishoreganj Sadar',
  addressBn: 'কিশোরগঞ্জ সদর, কিশোরগঞ্জ',
  addressEn: 'Kishoreganj Sadar, Kishoreganj',
  landSizeShotok: 5,
  landSizeTextBn: '৫ শতক',
  landSizeTextEn: '5 Shotok',
  priceBdt: 0,
  isNegotiable: false,
  roadAccessBn: '',
  roadAccessEn: '',
  roadWidthFt: 10,
  surroundingsBn: '',
  surroundingsEn: '',
  descriptionBn: '',
  descriptionEn: '',
  photos: [],
  videoUrl: '',
  status: 'available',
  published: true,
  popular: false,
  priority: 50,
  isDemo: false,
};

export function AdminPropertyModal({
  lang,
  initialProperty,
  onClose,
  onSave,
}: AdminPropertyModalProps) {
  const t = getTranslations(lang);
  const [form, setForm] = useState<PropertyInput>(() =>
    initialProperty
      ? {
          titleBn: initialProperty.titleBn,
          titleEn: initialProperty.titleEn,
          category: initialProperty.category,
          area: initialProperty.area,
          addressBn: initialProperty.addressBn,
          addressEn: initialProperty.addressEn,
          landSizeShotok: initialProperty.landSizeShotok,
          landSizeTextBn: initialProperty.landSizeTextBn,
          landSizeTextEn: initialProperty.landSizeTextEn,
          priceBdt: initialProperty.priceBdt,
          isNegotiable: initialProperty.isNegotiable,
          roadAccessBn: initialProperty.roadAccessBn,
          roadAccessEn: initialProperty.roadAccessEn,
          roadWidthFt: initialProperty.roadWidthFt,
          surroundingsBn: initialProperty.surroundingsBn,
          surroundingsEn: initialProperty.surroundingsEn,
          descriptionBn: initialProperty.descriptionBn,
          descriptionEn: initialProperty.descriptionEn,
          photos: initialProperty.photos,
          videoUrl: initialProperty.videoUrl,
          status: initialProperty.status,
          published: initialProperty.published,
          popular: initialProperty.popular,
          priority: initialProperty.priority,
          isDemo: initialProperty.isDemo,
        }
      : EMPTY_FORM,
  );

  const [photoUrlDraft, setPhotoUrlDraft] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatusText, setUploadStatusText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const update = <K extends keyof PropertyInput>(key: K, value: PropertyInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const processPhotoFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setUploadError('');
    setUploading(true);
    setUploadProgress(0);
    try {
      const remaining = Math.max(0, 12 - form.photos.length);
      if (remaining === 0) {
        setUploadError(lang === 'bn' ? 'সর্বোচ্চ ১২টি ছবি যোগ করা যাবে।' : 'Maximum 12 photos allowed.');
        return;
      }
      const selected = files.slice(0, remaining);
      const uploadedUrls: string[] = [];
      for (let i = 0; i < selected.length; i++) {
        const file = selected[i];
        setUploadStatusText(
          lang === 'bn'
            ? `ছবি ${i + 1}/${selected.length} আপলোড হচ্ছে...`
            : `Uploading photo ${i + 1} of ${selected.length}...`,
        );
        const url = await uploadImageToStorage(file, 'properties', (pct) => {
          const overall = Math.round(((i + pct / 100) / selected.length) * 100);
          setUploadProgress(overall);
        });
        uploadedUrls.push(url);
      }
      setForm((prev) => ({
        ...prev,
        photos: [...prev.photos, ...uploadedUrls].slice(0, 12),
      }));
      setUploadStatusText('');
      setUploadProgress(0);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed';
      setUploadError(
        `${msg} — ${
          lang === 'bn'
            ? 'Firebase Storage চালু না থাকলে নিচে সরাসরি HTTPS ছবির লিংক যোগ করতে পারেন।'
            : 'Or paste a direct HTTPS image URL below while enabling Storage.'
        }`,
      );
      setUploadStatusText('');
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    await processPhotoFiles(files);
    e.target.value = '';
  };

  const handleAddPhotoUrl = () => {
    const trimmed = photoUrlDraft.trim();
    if (!trimmed) return;
    if (!isSafeExternalUrl(trimmed)) {
      setUploadError(
        lang === 'bn'
          ? 'শুধুমাত্র নিরাপদ https:// ছবির লিংক ব্যবহার করুন।'
          : 'Please enter a valid https:// image URL.',
      );
      return;
    }
    if (form.photos.length >= 12) {
      setUploadError(lang === 'bn' ? 'সর্বোচ্চ ১২টি ছবি যোগ করা যাবে।' : 'Maximum 12 photos allowed.');
      return;
    }
    setUploadError('');
    setForm((prev) => ({ ...prev, photos: [...prev.photos, trimmed] }));
    setPhotoUrlDraft('');
  };

  const removePhoto = (index: number) => {
    setForm((prev) => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index),
    }));
  };

  const makePrimaryPhoto = (index: number) => {
    if (index === 0) return;
    setForm((prev) => {
      const next = [...prev.photos];
      const [item] = next.splice(index, 1);
      next.unshift(item);
      return { ...prev, photos: next };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.titleBn.trim().length < 2 || form.titleEn.trim().length < 2) {
      setError(
        lang === 'bn'
          ? 'বাংলা এবং ইংরেজি উভয় শিরোনাম লিখুন (কমপক্ষে ২ অক্ষর)।'
          : 'Please provide both Bengali and English titles (at least 2 characters).',
      );
      return;
    }
    if (Number(form.landSizeShotok) <= 0) {
      setError(lang === 'bn' ? 'সঠিক জমির আয়তন (শতক) লিখুন।' : 'Land size in shotok must be greater than 0.');
      return;
    }
    if (form.videoUrl.trim() && !isSafeExternalUrl(form.videoUrl.trim())) {
      setError(
        lang === 'bn' ? 'ভিডিও লিংক অবশ্যই https:// দিয়ে শুরু হতে হবে।' : 'Video URL must start with https://',
      );
      return;
    }

    setSaving(true);
    try {
      await onSave(form, initialProperty?.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save listing.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl my-8 overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <h2 className="text-lg font-bold text-slate-900">
            {initialProperty ? t.editProperty : t.addProperty}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          <div className="px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-100 text-xs text-brand-900">
            {t.privacyNote}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                শিরোনাম (বাংলা) *
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={form.titleBn}
                onChange={(e) => update('titleBn', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Title (English) *
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={form.titleEn}
                onChange={(e) => update('titleEn', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.categoryLabel} *
              </label>
              <select
                value={form.category}
                onChange={(e) => update('category', e.target.value as LandCategory)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              >
                {LAND_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {lang === 'bn' ? c.labelBn : c.labelEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.areaLabel} *
              </label>
              <select
                value={form.area}
                onChange={(e) => update('area', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              >
                {KISHOREGANJ_AREAS.map((a) => (
                  <option key={a.value} value={a.value}>
                    {lang === 'bn' ? a.labelBn : a.labelEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                এলাকা ও ঠিকানা (বাংলা)
              </label>
              <input
                type="text"
                maxLength={240}
                value={form.addressBn}
                onChange={(e) => update('addressBn', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Area &amp; Address (English)
              </label>
              <input
                type="text"
                maxLength={240}
                value={form.addressEn}
                onChange={(e) => update('addressEn', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Land Size (Numeric Shotok) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                required
                value={form.landSizeShotok}
                onChange={(e) => update('landSizeShotok', Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                আয়তন লেখা (বাংলা) *
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={form.landSizeTextBn}
                onChange={(e) => update('landSizeTextBn', e.target.value)}
                placeholder="৫ শতক"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Size Label (English) *
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={form.landSizeTextEn}
                onChange={(e) => update('landSizeTextEn', e.target.value)}
                placeholder="5 Shotok"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Asking Price (BDT)
              </label>
              <input
                type="number"
                min="0"
                disabled={form.isNegotiable}
                value={form.isNegotiable ? 0 : form.priceBdt}
                onChange={(e) => update('priceBdt', Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm tabular-nums disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>

            <label className="flex items-center gap-2.5 py-2.5 cursor-pointer text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.isNegotiable}
                onChange={(e) => update('isNegotiable', e.target.checked)}
                className="w-4 h-4 rounded accent-brand-700"
              />
              <span>{t.negotiable}</span>
            </label>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Road Width (ft)
              </label>
              <input
                type="number"
                min="0"
                max="300"
                value={form.roadWidthFt}
                onChange={(e) => update('roadWidthFt', Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                রাস্তার সুবিধা (বাংলা)
              </label>
              <input
                type="text"
                maxLength={200}
                value={form.roadAccessBn}
                onChange={(e) => update('roadAccessBn', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Road Access (English)
              </label>
              <input
                type="text"
                maxLength={200}
                value={form.roadAccessEn}
                onChange={(e) => update('roadAccessEn', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                পারিপার্শ্বিক পরিবেশ (বাংলা)
              </label>
              <textarea
                rows={2}
                maxLength={600}
                value={form.surroundingsBn}
                onChange={(e) => update('surroundingsBn', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600 resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Surroundings (English)
              </label>
              <textarea
                rows={2}
                maxLength={600}
                value={form.surroundingsEn}
                onChange={(e) => update('surroundingsEn', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                বিস্তারিত বিবরণ (বাংলা)
              </label>
              <textarea
                rows={3}
                maxLength={2000}
                value={form.descriptionBn}
                onChange={(e) => update('descriptionBn', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600 resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Full Description (English)
              </label>
              <textarea
                rows={3}
                maxLength={2000}
                value={form.descriptionEn}
                onChange={(e) => update('descriptionEn', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600 resize-none"
              />
            </div>
          </div>

          {/* Photos manager */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-800">
                {lang === 'bn'
                  ? `জমির ছবি (${form.photos.length}/১২)`
                  : `Property Photos (${form.photos.length}/12)`}
              </label>
              <span className="text-[11px] text-slate-500">
                JPG, PNG, WebP · Max 5 MB
              </span>
            </div>

            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={async (e) => {
                e.preventDefault();
                setIsDragging(false);
                if (uploading) return;
                const dropped = Array.from(e.dataTransfer.files ?? []);
                await processPhotoFiles(dropped);
              }}
              className={`block border-2 border-dashed rounded-2xl p-5 text-center transition-colors cursor-pointer ${
                isDragging
                  ? 'border-brand-600 bg-brand-50'
                  : 'border-slate-200 bg-slate-50/70 hover:border-brand-400 hover:bg-brand-50/40'
              }`}
            >
              <Upload className="w-5 h-5 text-brand-700 mx-auto mb-1.5" />
              <div className="text-xs font-semibold text-slate-800">
                {uploading
                  ? uploadStatusText || (lang === 'bn' ? 'আপলোড হচ্ছে...' : 'Uploading...')
                  : lang === 'bn'
                    ? 'ছবি নির্বাচন করুন অথবা এখানে টেনে আনুন'
                    : 'Click to upload photos or drag & drop here'}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {lang === 'bn'
                  ? 'Firebase Storage-এ সরাসরি সংরক্ষিত হবে'
                  : 'Uploads directly to Firebase Storage'}
              </div>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileUpload}
                disabled={uploading}
                className="hidden"
              />
              {uploading && (
                <div className="mt-3 max-w-xs mx-auto">
                  <div className="h-2 rounded-full bg-brand-100 overflow-hidden">
                    <div
                      className="h-full bg-brand-700 transition-all duration-150"
                      style={{ width: `${Math.max(4, uploadProgress)}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-brand-800 font-semibold mt-1 tabular-nums">
                    {uploadProgress}%
                  </div>
                </div>
              )}
            </label>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <LinkIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  value={photoUrlDraft}
                  onChange={(e) => setPhotoUrlDraft(e.target.value)}
                  placeholder="https://example.com/land-photo.jpg"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </div>
              <button
                type="button"
                onClick={handleAddPhotoUrl}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
              >
                {lang === 'bn' ? 'লিংক যোগ করুন' : 'Add URL'}
              </button>
            </div>

            {uploadError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 space-y-1.5">
                <p>{uploadError}</p>
                <a
                  href={FIREBASE_STORAGE_CONSOLE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold underline hover:text-red-900"
                >
                  <ExternalLink className="w-3 h-3" />
                  {lang === 'bn' ? 'Firebase Storage কনসোল খুলুন' : 'Open Firebase Storage Console'}
                </a>
              </div>
            )}

            {form.photos.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 pt-1">
                {form.photos.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative group aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
                  >
                    <img
                      src={url}
                      alt={`Upload ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-1.5 bg-slate-900/70 flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => makePrimaryPhoto(idx)}
                        disabled={idx === 0}
                        title="Make primary photo"
                        className="text-[10px] font-semibold text-white flex items-center gap-0.5 disabled:opacity-60 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                        {idx === 0 ? (lang === 'bn' ? 'প্রধান' : 'Main') : lang === 'bn' ? 'প্রধান করুন' : 'Main'}
                      </button>
                      <button
                        type="button"
                        onClick={() => removePhoto(idx)}
                        aria-label="Remove photo"
                        className="text-red-300 hover:text-red-200 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Optional Video Link (YouTube or https://)
              </label>
              <input
                type="url"
                maxLength={300}
                value={form.videoUrl}
                onChange={(e) => update('videoUrl', e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Priority (0 – 999)
              </label>
              <input
                type="number"
                min="0"
                max="999"
                value={form.priority}
                onChange={(e) => update('priority', Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">{t.statusLabel}</label>
              <select
                value={form.status}
                onChange={(e) => update('status', e.target.value as PropertyStatus)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
              >
                <option value="available">{t.statusAvailable}</option>
                <option value="sold">{t.statusSold}</option>
              </select>
            </div>

            <label className="flex items-center gap-2 pt-5 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => update('published', e.target.checked)}
                className="w-4 h-4 rounded accent-brand-700"
              />
              {t.publish}
            </label>

            <label className="flex items-center gap-2 pt-5 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.popular}
                onChange={(e) => update('popular', e.target.checked)}
                className="w-4 h-4 rounded accent-brand-700"
              />
              {lang === 'bn' ? 'জনপ্রিয়' : 'Popular'}
            </label>

            <label className="flex items-center gap-2 pt-5 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isDemo}
                onChange={(e) => update('isDemo', e.target.checked)}
                className="w-4 h-4 rounded accent-amber-600"
              />
              {t.demoBadge}
            </label>
          </div>

          {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="px-6 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-semibold hover:bg-brand-800 disabled:opacity-60 cursor-pointer"
            >
              {saving ? (lang === 'bn' ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : t.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
