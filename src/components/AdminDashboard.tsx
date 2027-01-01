import { useCallback, useEffect, useState } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  LogOut,
  Pencil,
  Phone,
  Plus,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { getTranslations } from '../i18n/translations';
import {
  addAdminUser,
  checkIsCurrentUserAdmin,
  createProperty,
  deletePropertyById,
  deleteVisitRequest,
  fetchAdmins,
  fetchAllPropertiesForAdmin,
  fetchVisitRequests,
  removeAdminUser,
  removeAllDemoProperties,
  saveSiteConfig,
  seedDemoPropertiesToFirestore,
  setPropertyPublished,
  setPropertyStatus,
  updateProperty,
  updateVisitRequestStatus,
  uploadImageToStorage,
} from '../services/firestoreService';
import type {
  AdminUser,
  Language,
  Property,
  PropertyInput,
  SiteConfig,
  VisitRequest,
  VisitRequestStatus,
} from '../types';
import {
  buildTelHref,
  formatNumber,
  formatPrice,
  formatShortDate,
  getAreaLabel,
  getCategoryLabel,
} from '../utils/formatters';
import { AdminPropertyModal } from './AdminPropertyModal';
import { BrandLogo } from './BrandLogo';
import { FirebaseStorageSetupCard } from './FirebaseStorageSetupCard';

interface AdminDashboardProps {
  lang: Language;
  user: User | null;
  authReady: boolean;
  siteConfig: SiteConfig;
  onSiteConfigUpdated: (next: SiteConfig) => void;
  onPublicDataChanged: () => void;
}

type AdminTab = 'properties' | 'visits' | 'settings' | 'admins';

export function AdminDashboard({
  lang,
  user,
  authReady,
  siteConfig,
  onSiteConfigUpdated,
  onPublicDataChanged,
}: AdminDashboardProps) {
  const t = getTranslations(lang);
  const [adminCheckDone, setAdminCheckDone] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('properties');
  const [properties, setProperties] = useState<Property[]>([]);
  const [visitRequests, setVisitRequests] = useState<VisitRequest[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // Site settings form state
  const [settingsForm, setSettingsForm] = useState<Omit<SiteConfig, 'updatedAt'>>({
    brandNameBn: siteConfig.brandNameBn,
    brandNameEn: siteConfig.brandNameEn,
    taglineBn: siteConfig.taglineBn,
    taglineEn: siteConfig.taglineEn,
    logoUrl: siteConfig.logoUrl,
    phone: siteConfig.phone,
    whatsapp: siteConfig.whatsapp,
    officeLocationBn: siteConfig.officeLocationBn,
    officeLocationEn: siteConfig.officeLocationEn,
    officeHoursBn: siteConfig.officeHoursBn,
    officeHoursEn: siteConfig.officeHoursEn,
  });
  const [logoUploading, setLogoUploading] = useState(false);

  // Admin add form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');

  useEffect(() => {
    setSettingsForm({
      brandNameBn: siteConfig.brandNameBn,
      brandNameEn: siteConfig.brandNameEn,
      taglineBn: siteConfig.taglineBn,
      taglineEn: siteConfig.taglineEn,
      logoUrl: siteConfig.logoUrl,
      phone: siteConfig.phone,
      whatsapp: siteConfig.whatsapp,
      officeLocationBn: siteConfig.officeLocationBn,
      officeLocationEn: siteConfig.officeLocationEn,
      officeHoursBn: siteConfig.officeHoursBn,
      officeHoursEn: siteConfig.officeHoursEn,
    });
  }, [siteConfig]);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setIsAdmin(false);
      setIsOwner(false);
      setAdminCheckDone(true);
      return;
    }
    let cancelled = false;
    setAdminCheckDone(false);
    checkIsCurrentUserAdmin().then((res) => {
      if (cancelled) return;
      setIsAdmin(res.isAdmin);
      setIsOwner(res.isOwner);
      setAdminCheckDone(true);
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    try {
      const [propsData, visitsData] = await Promise.all([
        fetchAllPropertiesForAdmin(),
        fetchVisitRequests(),
      ]);
      setProperties(propsData);
      setVisitRequests(visitsData);
      if (isOwner) {
        const adminsData = await fetchAdmins();
        setAdmins(adminsData);
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to load admin data.',
      });
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin, isOwner]);

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    }
  }, [isAdmin, loadAdminData]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setProperties([]);
    setVisitRequests([]);
    setAdmins([]);
  };

  const showToast = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const handleSaveProperty = async (input: PropertyInput, existingId?: string) => {
    if (existingId) {
      await updateProperty(existingId, input);
      showToast('ok', lang === 'bn' ? 'তালিকা আপডেট করা হয়েছে।' : 'Property updated.');
    } else {
      await createProperty(input);
      showToast('ok', lang === 'bn' ? 'নতুন জমি যুক্ত করা হয়েছে।' : 'Property created.');
    }
    await loadAdminData();
    onPublicDataChanged();
  };

  const handleTogglePublished = async (prop: Property) => {
    try {
      await setPropertyPublished(prop.id, !prop.published);
      await loadAdminData();
      onPublicDataChanged();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleToggleSold = async (prop: Property) => {
    const nextStatus = prop.status === 'sold' ? 'available' : 'sold';
    try {
      await setPropertyStatus(prop.id, nextStatus);
      await loadAdminData();
      onPublicDataChanged();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDeleteProperty = async (propertyId: string) => {
    try {
      await deletePropertyById(propertyId);
      setPendingDeleteId(null);
      showToast('ok', lang === 'bn' ? 'তালিকা মুছে ফেলা হয়েছে।' : 'Property deleted.');
      await loadAdminData();
      onPublicDataChanged();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleSeedDemo = async () => {
    try {
      const count = await seedDemoPropertiesToFirestore();
      showToast(
        'ok',
        lang === 'bn' ? `${formatNumber(count, lang)}টি DEMO তালিকা যুক্ত হয়েছে।` : `Added ${count} DEMO listings.`,
      );
      await loadAdminData();
      onPublicDataChanged();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to load demo data.');
    }
  };

  const handleRemoveDemo = async () => {
    try {
      const count = await removeAllDemoProperties();
      showToast(
        'ok',
        lang === 'bn' ? `${formatNumber(count, lang)}টি DEMO তালিকা সরানো হয়েছে।` : `Removed ${count} DEMO listings.`,
      );
      await loadAdminData();
      onPublicDataChanged();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to remove demo data.');
    }
  };

  const handleVisitStatus = async (reqId: string, status: VisitRequestStatus) => {
    try {
      await updateVisitRequestStatus(reqId, status);
      await loadAdminData();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const handleDeleteVisit = async (reqId: string) => {
    try {
      await deleteVisitRequest(reqId);
      await loadAdminData();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      const url = await uploadImageToStorage(file, 'branding');
      setSettingsForm((prev) => ({ ...prev, logoUrl: url }));
      showToast('ok', lang === 'bn' ? 'লোগো আপলোড হয়েছে। সংরক্ষণ করুন।' : 'Logo uploaded. Click Save.');
    } catch (err) {
      showToast(
        'err',
        err instanceof Error
          ? `${err.message} (You can also paste an https:// logo URL.)`
          : 'Logo upload failed.',
      );
    } finally {
      setLogoUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveSiteConfig(settingsForm);
      onSiteConfigUpdated({ ...settingsForm, updatedAt: null });
      showToast('ok', lang === 'bn' ? 'সাইট ও যোগাযোগ তথ্য সংরক্ষিত হয়েছে।' : 'Site settings saved.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addAdminUser(newAdminUid, newAdminEmail, newAdminName);
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      showToast('ok', lang === 'bn' ? 'নতুন অ্যাডমিন যুক্ত হয়েছে।' : 'Admin user added.');
      await loadAdminData();
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to add admin.');
    }
  };

  // Auth loading
  if (!authReady || (user && !adminCheckDone)) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center text-sm text-slate-600">
        {t.loadingText}
      </div>
    );
  }

  // Login gate
  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mx-auto mb-4">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 mb-2">{t.adminTitle}</h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-6">{t.adminSignInSub}</p>
          {authError && <p className="text-xs text-red-600 mb-4">{authError}</p>}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="w-full py-3 px-4 rounded-xl bg-brand-700 text-white text-sm font-semibold hover:bg-brand-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {signingIn ? t.loadingText : t.adminSignInBtn}
          </button>
        </div>
      </div>
    );
  }

  // Signed in but unauthorized
  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900 mb-2">{t.adminAccessDenied}</h1>
          <p className="text-xs text-slate-500 mb-6 break-all">{user.email}</p>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {t.adminSignOut}
          </button>
        </div>
      </div>
    );
  }

  const totalCount = properties.length;
  const publishedCount = properties.filter((p) => p.published).length;
  const availableCount = properties.filter((p) => p.status === 'available').length;
  const soldCount = properties.filter((p) => p.status === 'sold').length;
  const demoCount = properties.filter((p) => p.isDemo).length;
  const pendingVisitsCount = visitRequests.filter((v) => v.status === 'pending').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{t.adminTitle}</h1>
          <p className="text-xs text-slate-500 mt-1">{user.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setEditingProperty(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-700 text-white text-xs sm:text-sm font-semibold hover:bg-brand-800 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.addProperty}
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs sm:text-sm font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            {t.adminSignOut}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl text-sm font-medium border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* KPI Row (flat hairline divider layout, tabular numerals) */}
      <div className="bg-white border border-slate-200 rounded-2xl grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
        {[
          { label: t.statTotal, value: totalCount },
          { label: t.statPublished, value: publishedCount },
          { label: t.statAvailable, value: availableCount },
          { label: t.statSold, value: soldCount },
          { label: t.statPendingVisits, value: pendingVisitsCount },
          { label: t.statDemo, value: demoCount },
        ].map((stat) => (
          <div key={stat.label} className="p-4 sm:p-5">
            <div className="text-xs text-slate-500">{stat.label}</div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {formatNumber(stat.value, lang)}
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl w-fit">
        {(
          [
            { key: 'properties', label: t.adminTabProperties },
            { key: 'visits', label: `${t.adminTabVisits} (${pendingVisitsCount})` },
            { key: 'settings', label: t.adminTabSettings },
            ...(isOwner ? [{ key: 'admins' as const, label: t.adminTabAdmins }] : []),
          ] as { key: AdminTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.key
                ? 'bg-white text-brand-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Properties */}
      {activeTab === 'properties' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSeedDemo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-xs font-semibold hover:bg-amber-100 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              {t.loadDemoToDb}
            </button>
            {demoCount > 0 && (
              <button
                type="button"
                onClick={handleRemoveDemo}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-800 text-xs font-semibold hover:bg-red-100 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.removeDemoFromDb}
              </button>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
            {loadingData ? (
              <div className="p-10 text-center text-sm text-slate-500">{t.loadingText}</div>
            ) : properties.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-sm text-slate-600 mb-4">{t.emptyCatalogTitle}</p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProperty(null);
                    setModalOpen(true);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-semibold hover:bg-brand-800 cursor-pointer"
                >
                  {t.addProperty}
                </button>
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">{lang === 'bn' ? 'জমি' : 'Property'}</th>
                    <th className="py-3 px-4">{t.areaLabel}</th>
                    <th className="py-3 px-4">{t.detailLandSize}</th>
                    <th className="py-3 px-4 text-right">{t.detailPrice}</th>
                    <th className="py-3 px-4">{t.statusLabel}</th>
                    <th className="py-3 px-4 text-right">{lang === 'bn' ? 'কার্যক্রম' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {properties.map((prop) => {
                    const isSold = prop.status === 'sold';
                    return (
                      <tr key={prop.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-9 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                              {prop.photos[0] && (
                                <img
                                  src={prop.photos[0]}
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 truncate max-w-[260px]">
                                {lang === 'bn' ? prop.titleBn : prop.titleEn}
                              </div>
                              <div className="text-xs text-slate-500">
                                {getCategoryLabel(prop.category, lang)}
                                {prop.isDemo ? ' · DEMO' : ''}
                                {!prop.published ? (lang === 'bn' ? ' · খসড়া' : ' · Draft') : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{getAreaLabel(prop.area, lang)}</td>
                        <td className="py-3 px-4 text-slate-700 tabular-nums">
                          {lang === 'bn' ? prop.landSizeTextBn : prop.landSizeTextEn}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-slate-900 tabular-nums">
                          {formatPrice(prop, lang)}
                        </td>
                        <td className="py-3 px-4">
                          <span className={isSold ? 'text-red-600 font-semibold text-xs' : 'text-emerald-700 font-semibold text-xs'}>
                            {isSold ? t.soldBadge : t.availableBadge}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleTogglePublished(prop)}
                              title={prop.published ? t.unpublish : t.publish}
                              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                              {prop.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleSold(prop)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                            >
                              {isSold ? t.restoreAvailable : t.markSold}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProperty(prop);
                                setModalOpen(true);
                              }}
                              title={t.editProperty}
                              className="p-2 rounded-lg border border-slate-200 text-brand-700 hover:bg-brand-50 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {pendingDeleteId === prop.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProperty(prop.id)}
                                  className="px-2 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                                >
                                  OK
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPendingDeleteId(null)}
                                  className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs cursor-pointer"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(prop.id)}
                                title={t.deleteProperty}
                                className="p-2 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Visit Requests */}
      {activeTab === 'visits' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          {visitRequests.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              {lang === 'bn' ? 'এখনো কোনো ভিজিট অনুরোধ আসেনি।' : 'No visit requests yet.'}
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">{lang === 'bn' ? 'ক্রেতা' : 'Visitor'}</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'জমি' : 'Property'}</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'পছন্দের সময়' : 'Preferred Visit'}</th>
                  <th className="py-3 px-4">{lang === 'bn' ? 'বার্তা' : 'Note'}</th>
                  <th className="py-3 px-4">{t.statusLabel}</th>
                  <th className="py-3 px-4 text-right">{lang === 'bn' ? 'কার্যক্রম' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {visitRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{req.visitorName}</div>
                      <a
                        href={buildTelHref(req.phone)}
                        className="inline-flex items-center gap-1 text-xs text-brand-700 hover:underline tabular-nums mt-0.5"
                      >
                        <Phone className="w-3 h-3" />
                        {req.phone}
                      </a>
                    </td>
                    <td className="py-3 px-4 max-w-[200px] truncate text-slate-700">
                      {req.propertyTitle}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 tabular-nums">
                      <div>{req.preferredDate}</div>
                      <div className="text-slate-500 capitalize">{req.preferredTime}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 max-w-[200px]">
                      {req.message || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={req.status}
                        onChange={(e) => handleVisitStatus(req.id, e.target.value as VisitRequestStatus)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium"
                      >
                        <option value="pending">Pending</option>
                        <option value="contacted">Contacted</option>
                        <option value="completed">Completed</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteVisit(req.id)}
                        className="p-2 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        title={t.deleteProperty}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab 3: Site & Contact Settings */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-slate-200 rounded-2xl p-6 max-w-3xl space-y-5"
        >
          <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
            <BrandLogo logoUrl={settingsForm.logoUrl} brandName={settingsForm.brandNameEn} />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-slate-900">
                {lang === 'bn' ? 'ওয়েবসাইট লোগো' : 'Website Logo'}
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 border border-brand-200 text-xs font-semibold text-brand-800 cursor-pointer hover:bg-brand-100">
                  <Upload className="w-3.5 h-3.5" />
                  {logoUploading ? 'Uploading...' : 'Upload Logo'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {settingsForm.logoUrl && (
                  <button
                    type="button"
                    onClick={() => setSettingsForm((prev) => ({ ...prev, logoUrl: '' }))}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    Remove Logo
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Logo URL (https://...)
              </label>
              <input
                type="url"
                maxLength={600}
                value={settingsForm.logoUrl}
                onChange={(e) => setSettingsForm((prev) => ({ ...prev, logoUrl: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Brand Name (BN)</label>
              <input
                type="text"
                required
                maxLength={100}
                value={settingsForm.brandNameBn}
                onChange={(e) => setSettingsForm((prev) => ({ ...prev, brandNameBn: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Brand Name (EN)</label>
              <input
                type="text"
                required
                maxLength={100}
                value={settingsForm.brandNameEn}
                onChange={(e) => setSettingsForm((prev) => ({ ...prev, brandNameEn: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number *</label>
              <input
                type="tel"
                required
                maxLength={24}
                value={settingsForm.phone}
                onChange={(e) => setSettingsForm((prev) => ({ ...prev, phone: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">WhatsApp Number *</label>
              <input
                type="tel"
                required
                maxLength={24}
                value={settingsForm.whatsapp}
                onChange={(e) => setSettingsForm((prev) => ({ ...prev, whatsapp: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tagline (BN)</label>
              <input
                type="text"
                maxLength={180}
                value={settingsForm.taglineBn}
                onChange={(e) => setSettingsForm((prev) => ({ ...prev, taglineBn: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tagline (EN)</label>
              <input
                type="text"
                maxLength={180}
                value={settingsForm.taglineEn}
                onChange={(e) => setSettingsForm((prev) => ({ ...prev, taglineEn: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Location (BN)</label>
              <input
                type="text"
                maxLength={200}
                value={settingsForm.officeLocationBn}
                onChange={(e) => setSettingsForm((prev) => ({ ...prev, officeLocationBn: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Location (EN)</label>
              <input
                type="text"
                maxLength={200}
                value={settingsForm.officeLocationEn}
                onChange={(e) => setSettingsForm((prev) => ({ ...prev, officeLocationEn: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Office Hours (BN)</label>
              <input
                type="text"
                maxLength={120}
                value={settingsForm.officeHoursBn}
                onChange={(e) => setSettingsForm((prev) => ({ ...prev, officeHoursBn: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Office Hours (EN)</label>
              <input
                type="text"
                maxLength={120}
                value={settingsForm.officeHoursEn}
                onChange={(e) => setSettingsForm((prev) => ({ ...prev, officeHoursEn: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-700 text-white text-sm font-semibold hover:bg-brand-800 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            {t.save}
          </button>
        </form>
      )}

      {activeTab === 'settings' && (
        <div className="pt-2">
          <FirebaseStorageSetupCard lang={lang} />
        </div>
      )}

      {/* Tab 4: Admin Registry (Owner only) */}
      {activeTab === 'admins' && isOwner && (
        <div className="space-y-6 max-w-3xl">
          <form onSubmit={handleAddAdmin} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              {lang === 'bn' ? 'অতিরিক্ত অ্যাডমিন যুক্ত করুন' : 'Add Authorized Admin'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Firebase User UID"
                value={newAdminUid}
                onChange={(e) => setNewAdminUid(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
              <input
                type="text"
                required
                placeholder="Display Name"
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-brand-700 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer"
            >
              {t.save}
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            <div className="px-5 py-3.5 flex items-center justify-between text-sm">
              <div>
                <div className="font-semibold text-slate-900">{user.email}</div>
                <div className="text-xs text-slate-500">Owner (Primary)</div>
              </div>
              <span className="text-xs font-semibold text-brand-700">Active</span>
            </div>
            {admins.map((admin) => (
              <div key={admin.id} className="px-5 py-3.5 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate">{admin.displayName}</div>
                  <div className="text-xs text-slate-500 truncate">
                    {admin.email} · {formatShortDate(admin.createdAt?.toDate() ?? null, lang)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await removeAdminUser(admin.id);
                    await loadAdminData();
                  }}
                  className="p-2 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50 cursor-pointer"
                  title="Remove admin"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {modalOpen && (
        <AdminPropertyModal
          lang={lang}
          initialProperty={editingProperty}
          onClose={() => {
            setModalOpen(false);
            setEditingProperty(null);
          }}
          onSave={handleSaveProperty}
        />
      )}
    </div>
  );
}
