import type { Timestamp } from 'firebase/firestore';

export type Language = 'bn' | 'en';

export type LandCategory = 'residential' | 'agricultural' | 'plot' | 'commercial';

export type PropertyStatus = 'available' | 'sold';

export type SortOption = 'newest' | 'priceLow' | 'priceHigh' | 'priority';

export type VisitTimeSlot = 'morning' | 'afternoon' | 'evening';

export type VisitRequestStatus = 'pending' | 'contacted' | 'completed';

export interface Property {
  id: string;
  titleBn: string;
  titleEn: string;
  category: LandCategory;
  area: string;
  addressBn: string;
  addressEn: string;
  landSizeShotok: number;
  landSizeTextBn: string;
  landSizeTextEn: string;
  priceBdt: number;
  isNegotiable: boolean;
  roadAccessBn: string;
  roadAccessEn: string;
  roadWidthFt: number;
  surroundingsBn: string;
  surroundingsEn: string;
  descriptionBn: string;
  descriptionEn: string;
  photos: string[];
  videoUrl: string;
  status: PropertyStatus;
  published: boolean;
  popular: boolean;
  priority: number;
  isDemo: boolean;
  createdBy: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface PropertyInput {
  titleBn: string;
  titleEn: string;
  category: LandCategory;
  area: string;
  addressBn: string;
  addressEn: string;
  landSizeShotok: number;
  landSizeTextBn: string;
  landSizeTextEn: string;
  priceBdt: number;
  isNegotiable: boolean;
  roadAccessBn: string;
  roadAccessEn: string;
  roadWidthFt: number;
  surroundingsBn: string;
  surroundingsEn: string;
  descriptionBn: string;
  descriptionEn: string;
  photos: string[];
  videoUrl: string;
  status: PropertyStatus;
  published: boolean;
  popular: boolean;
  priority: number;
  isDemo: boolean;
}

export interface SiteConfig {
  brandNameBn: string;
  brandNameEn: string;
  taglineBn: string;
  taglineEn: string;
  logoUrl: string;
  phone: string;
  whatsapp: string;
  officeLocationBn: string;
  officeLocationEn: string;
  officeHoursBn: string;
  officeHoursEn: string;
  updatedAt: Timestamp | null;
}

export interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  role: 'owner' | 'admin';
  addedBy: string;
  createdAt: Timestamp | null;
}

export interface VisitRequest {
  id: string;
  propertyId: string;
  propertyTitle: string;
  visitorName: string;
  phone: string;
  preferredDate: string;
  preferredTime: VisitTimeSlot;
  message: string;
  status: VisitRequestStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface SearchFilters {
  query: string;
  category: LandCategory | 'all';
  area: string;
  minPrice: string;
  maxPrice: string;
  minSize: string;
  maxSize: string;
  minRoadWidth: string;
  status: PropertyStatus | 'all';
  sort: SortOption;
}

export interface ParsedSearchHints {
  category?: LandCategory;
  area?: string;
  maxPrice?: number;
  minPrice?: number;
  minSize?: number;
  maxSize?: number;
  keywords: string[];
}
