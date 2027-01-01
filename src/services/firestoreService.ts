import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  DEFAULT_SITE_CONFIG,
} from '../constants/areas';
import { DEMO_PROPERTY_INPUTS } from '../data/demoProperties';
import { auth, db, handleFirestoreError, OperationType, storage } from '../firebase';
import type {
  AdminUser,
  Property,
  PropertyInput,
  PropertyStatus,
  SiteConfig,
  VisitRequest,
  VisitRequestStatus,
  VisitTimeSlot,
} from '../types';
import { isSafeExternalUrl, toEnglishDigits, validatePhoneInput } from '../utils/formatters';

function mapProperty(id: string, data: DocumentData): Property {
  return {
    id,
    titleBn: String(data.titleBn ?? ''),
    titleEn: String(data.titleEn ?? ''),
    category: data.category ?? 'residential',
    area: String(data.area ?? ''),
    addressBn: String(data.addressBn ?? ''),
    addressEn: String(data.addressEn ?? ''),
    landSizeShotok: Number(data.landSizeShotok ?? 0),
    landSizeTextBn: String(data.landSizeTextBn ?? ''),
    landSizeTextEn: String(data.landSizeTextEn ?? ''),
    priceBdt: Number(data.priceBdt ?? 0),
    isNegotiable: Boolean(data.isNegotiable),
    roadAccessBn: String(data.roadAccessBn ?? ''),
    roadAccessEn: String(data.roadAccessEn ?? ''),
    roadWidthFt: Number(data.roadWidthFt ?? 0),
    surroundingsBn: String(data.surroundingsBn ?? ''),
    surroundingsEn: String(data.surroundingsEn ?? ''),
    descriptionBn: String(data.descriptionBn ?? ''),
    descriptionEn: String(data.descriptionEn ?? ''),
    photos: Array.isArray(data.photos) ? data.photos.map(String) : [],
    videoUrl: String(data.videoUrl ?? ''),
    status: data.status === 'sold' ? 'sold' : 'available',
    published: Boolean(data.published),
    popular: Boolean(data.popular),
    priority: Number(data.priority ?? 0),
    isDemo: Boolean(data.isDemo),
    createdBy: String(data.createdBy ?? ''),
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
  };
}

function sanitizePropertyInput(input: PropertyInput): PropertyInput {
  const photos = input.photos
    .map((url) => url.trim())
    .filter((url) => isSafeExternalUrl(url))
    .slice(0, 12);

  const videoTrimmed = input.videoUrl.trim();
  const safeVideo = videoTrimmed && isSafeExternalUrl(videoTrimmed) && videoTrimmed.length <= 300 ? videoTrimmed : '';

  const landSizeShotok = Math.max(0.01, Math.min(100000, Number(input.landSizeShotok) || 0));
  const priceBdt = input.isNegotiable
    ? 0
    : Math.max(0, Math.min(100000000000, Math.round(Number(input.priceBdt) || 0)));
  const roadWidthFt = Math.max(0, Math.min(300, Number(input.roadWidthFt) || 0));
  const priority = Math.max(0, Math.min(999, Math.round(Number(input.priority) || 0)));

  return {
    titleBn: input.titleBn.trim().slice(0, 140),
    titleEn: input.titleEn.trim().slice(0, 140),
    category: input.category,
    area: input.area.trim().slice(0, 80),
    addressBn: input.addressBn.trim().slice(0, 240),
    addressEn: input.addressEn.trim().slice(0, 240),
    landSizeShotok,
    landSizeTextBn: input.landSizeTextBn.trim().slice(0, 80),
    landSizeTextEn: input.landSizeTextEn.trim().slice(0, 80),
    priceBdt,
    isNegotiable: Boolean(input.isNegotiable),
    roadAccessBn: input.roadAccessBn.trim().slice(0, 200),
    roadAccessEn: input.roadAccessEn.trim().slice(0, 200),
    roadWidthFt,
    surroundingsBn: input.surroundingsBn.trim().slice(0, 600),
    surroundingsEn: input.surroundingsEn.trim().slice(0, 600),
    descriptionBn: input.descriptionBn.trim().slice(0, 2000),
    descriptionEn: input.descriptionEn.trim().slice(0, 2000),
    photos,
    videoUrl: safeVideo,
    status: input.status === 'sold' ? 'sold' : 'available',
    published: Boolean(input.published),
    popular: Boolean(input.popular),
    priority,
    isDemo: Boolean(input.isDemo),
  };
}

export async function fetchPublishedProperties(): Promise<Property[]> {
  const path = 'properties';
  try {
    const q = query(
      collection(db, path),
      where('published', '==', true),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapProperty(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllPropertiesForAdmin(): Promise<Property[]> {
  const path = 'properties';
  try {
    const q = query(
      collection(db, path),
      orderBy('updatedAt', 'desc'),
      limit(150),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapProperty(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPropertyById(propertyId: string): Promise<Property | null> {
  const path = `properties/${propertyId}`;
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(propertyId)) return null;
  try {
    const snap = await getDoc(doc(db, 'properties', propertyId));
    if (!snap.exists()) return null;
    return mapProperty(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createProperty(input: PropertyInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');
  const clean = sanitizePropertyInput(input);
  const path = 'properties';
  try {
    const docRef = await addDoc(collection(db, path), {
      ...clean,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProperty(propertyId: string, input: PropertyInput): Promise<void> {
  const clean = sanitizePropertyInput(input);
  const path = `properties/${propertyId}`;
  try {
    await updateDoc(doc(db, 'properties', propertyId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setPropertyPublished(propertyId: string, published: boolean): Promise<void> {
  const path = `properties/${propertyId}`;
  try {
    await updateDoc(doc(db, 'properties', propertyId), {
      published,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setPropertyStatus(propertyId: string, status: PropertyStatus): Promise<void> {
  const path = `properties/${propertyId}`;
  try {
    await updateDoc(doc(db, 'properties', propertyId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePropertyById(propertyId: string): Promise<void> {
  const path = `properties/${propertyId}`;
  try {
    await deleteDoc(doc(db, 'properties', propertyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDemoPropertiesToFirestore(): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');
  const path = 'properties';
  try {
    const batch = writeBatch(db);
    for (const demo of DEMO_PROPERTY_INPUTS) {
      const clean = sanitizePropertyInput(demo);
      const refDoc = doc(collection(db, path));
      batch.set(refDoc, {
        ...clean,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return DEMO_PROPERTY_INPUTS.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeAllDemoProperties(): Promise<number> {
  const path = 'properties';
  try {
    const q = query(collection(db, path), where('isDemo', '==', true), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) return 0;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    return snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchSiteConfig(): Promise<SiteConfig> {
  const path = 'siteConfig/public';
  try {
    const snap = await getDoc(doc(db, 'siteConfig', 'public'));
    if (!snap.exists()) return DEFAULT_SITE_CONFIG;
    const d = snap.data();
    return {
      brandNameBn: String(d.brandNameBn ?? DEFAULT_SITE_CONFIG.brandNameBn),
      brandNameEn: String(d.brandNameEn ?? DEFAULT_SITE_CONFIG.brandNameEn),
      taglineBn: String(d.taglineBn ?? DEFAULT_SITE_CONFIG.taglineBn),
      taglineEn: String(d.taglineEn ?? DEFAULT_SITE_CONFIG.taglineEn),
      logoUrl: String(d.logoUrl ?? ''),
      phone: String(d.phone ?? DEFAULT_SITE_CONFIG.phone),
      whatsapp: String(d.whatsapp ?? DEFAULT_SITE_CONFIG.whatsapp),
      officeLocationBn: String(d.officeLocationBn ?? DEFAULT_SITE_CONFIG.officeLocationBn),
      officeLocationEn: String(d.officeLocationEn ?? DEFAULT_SITE_CONFIG.officeLocationEn),
      officeHoursBn: String(d.officeHoursBn ?? DEFAULT_SITE_CONFIG.officeHoursBn),
      officeHoursEn: String(d.officeHoursEn ?? DEFAULT_SITE_CONFIG.officeHoursEn),
      updatedAt: d.updatedAt ?? null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSiteConfig(config: Omit<SiteConfig, 'updatedAt'>): Promise<void> {
  const path = 'siteConfig/public';
  const safeLogo = config.logoUrl.trim() && isSafeExternalUrl(config.logoUrl.trim())
    ? config.logoUrl.trim().slice(0, 600)
    : '';
  try {
    await setDoc(doc(db, 'siteConfig', 'public'), {
      brandNameBn: config.brandNameBn.trim().slice(0, 100),
      brandNameEn: config.brandNameEn.trim().slice(0, 100),
      taglineBn: config.taglineBn.trim().slice(0, 180),
      taglineEn: config.taglineEn.trim().slice(0, 180),
      logoUrl: safeLogo,
      phone: config.phone.trim().slice(0, 24),
      whatsapp: config.whatsapp.trim().slice(0, 24),
      officeLocationBn: config.officeLocationBn.trim().slice(0, 200),
      officeLocationEn: config.officeLocationEn.trim().slice(0, 200),
      officeHoursBn: config.officeHoursBn.trim().slice(0, 120),
      officeHoursEn: config.officeHoursEn.trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface VisitRequestInput {
  propertyId: string;
  propertyTitle: string;
  visitorName: string;
  phone: string;
  preferredDate: string;
  preferredTime: VisitTimeSlot;
  message: string;
}

export async function submitVisitRequest(input: VisitRequestInput): Promise<string> {
  const normalizedPhone = toEnglishDigits(input.phone).trim();
  if (!validatePhoneInput(normalizedPhone)) {
    throw new Error('Invalid phone number format');
  }
  const path = 'visitRequests';
  try {
    const docRef = await addDoc(collection(db, path), {
      propertyId: input.propertyId.trim().slice(0, 128),
      propertyTitle: input.propertyTitle.trim().slice(0, 160),
      visitorName: input.visitorName.trim().slice(0, 100),
      phone: normalizedPhone.slice(0, 24),
      preferredDate: input.preferredDate.trim().slice(0, 20),
      preferredTime: input.preferredTime,
      message: input.message.trim().slice(0, 500),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchVisitRequests(): Promise<VisitRequest[]> {
  const path = 'visitRequests';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        propertyId: String(data.propertyId ?? ''),
        propertyTitle: String(data.propertyTitle ?? ''),
        visitorName: String(data.visitorName ?? ''),
        phone: String(data.phone ?? ''),
        preferredDate: String(data.preferredDate ?? ''),
        preferredTime: data.preferredTime ?? 'morning',
        message: String(data.message ?? ''),
        status: data.status ?? 'pending',
        createdAt: data.createdAt ?? null,
        updatedAt: data.updatedAt ?? null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateVisitRequestStatus(
  requestId: string,
  status: VisitRequestStatus,
): Promise<void> {
  const path = `visitRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'visitRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVisitRequest(requestId: string): Promise<void> {
  const path = `visitRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'visitRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function checkIsCurrentUserAdmin(): Promise<{ isAdmin: boolean; isOwner: boolean }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return { isAdmin: false, isOwner: false };
  if (user.email === BOOTSTRAPPED_ADMIN_EMAIL) {
    return { isAdmin: true, isOwner: true };
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return { isAdmin: snap.exists(), isOwner: false };
  } catch {
    return { isAdmin: false, isOwner: false };
  }
}

export async function fetchAdmins(): Promise<AdminUser[]> {
  const path = 'admins';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        email: String(data.email ?? ''),
        displayName: String(data.displayName ?? ''),
        role: data.role === 'owner' ? 'owner' : 'admin',
        addedBy: String(data.addedBy ?? ''),
        createdAt: data.createdAt ?? null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminUser(
  uid: string,
  email: string,
  displayName: string,
): Promise<void> {
  const currentUid = auth.currentUser?.uid;
  if (!currentUid) throw new Error('Authentication required');
  const cleanUid = uid.trim();
  if (!/^[a-zA-Z0-9_-]{4,128}$/.test(cleanUid)) {
    throw new Error('Invalid Firebase User UID');
  }
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      email: email.trim().slice(0, 160),
      displayName: displayName.trim().slice(0, 100),
      role: 'admin',
      addedBy: currentUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminUser(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export class StorageUploadError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = 'StorageUploadError';
  }
}

export async function uploadImageToStorage(
  file: File,
  folder: 'properties' | 'branding',
  onProgress?: (percent: number) => void,
): Promise<string> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    throw new StorageUploadError(
      'auth/required',
      'Verified admin sign-in is required before uploading images.',
    );
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new StorageUploadError(
      'validation/type',
      'Only JPG, PNG, or WebP images are allowed.',
    );
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new StorageUploadError(
      'validation/size',
      'Image size must be 5 MB or smaller.',
    );
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const storagePath = `${folder}/${Date.now()}_${safeName}`;
  const fileRef = ref(storage, storagePath);

  return new Promise<string>((resolve, reject) => {
    const task = uploadBytesResumable(fileRef, file, {
      contentType: file.type,
      cacheControl: 'public,max-age=31536000',
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0 && onProgress) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (err: unknown) => {
        if (err instanceof FirebaseError) {
          switch (err.code) {
            case 'storage/unauthorized':
              reject(
                new StorageUploadError(
                  err.code,
                  'Permission denied by Firebase Storage Rules. Open Admin -> Site & Contact to copy & publish storage.rules in Firebase Console.',
                ),
              );
              return;
            case 'storage/bucket-not-found':
            case 'storage/project-not-found':
              reject(
                new StorageUploadError(
                  err.code,
                  'Firebase Storage bucket is not initialized yet. Enable Storage in Firebase Console first.',
                ),
              );
              return;
            case 'storage/retry-limit-exceeded':
              reject(
                new StorageUploadError(
                  err.code,
                  'Upload timed out. Check your internet connection and verify Storage is enabled in Firebase Console.',
                ),
              );
              return;
            case 'storage/quota-exceeded':
              reject(
                new StorageUploadError(
                  err.code,
                  'Firebase Storage quota exceeded for this project.',
                ),
              );
              return;
            default:
              reject(
                new StorageUploadError(
                  err.code,
                  `Firebase Storage error (${err.code}): ${err.message}`,
                ),
              );
              return;
          }
        }
        reject(
          new StorageUploadError(
            'storage/unknown',
            err instanceof Error ? err.message : 'Image upload failed.',
          ),
        );
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(task.snapshot.ref);
          onProgress?.(100);
          resolve(downloadUrl);
        } catch (err) {
          reject(
            new StorageUploadError(
              'storage/url-failed',
              err instanceof Error ? err.message : 'Failed to get uploaded image URL.',
            ),
          );
        }
      },
    );
  });
}
