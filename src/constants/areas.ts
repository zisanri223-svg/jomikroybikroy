import type { LandCategory, SiteConfig } from '../types';

export interface AreaOption {
  value: string;
  labelBn: string;
  labelEn: string;
  aliases: string[];
}

export const KISHOREGANJ_AREAS: AreaOption[] = [
  {
    value: 'Kishoreganj Sadar',
    labelBn: 'কিশোরগঞ্জ সদর',
    labelEn: 'Kishoreganj Sadar',
    aliases: ['কিশোরগঞ্জ সদর', 'কিশোরগঞ্জ সদরে', 'সদর', 'সদরে', 'kishoreganj sadar', 'sadar'],
  },
  {
    value: 'Gaital',
    labelBn: 'গাইটাল',
    labelEn: 'Gaital',
    aliases: ['গাইটাল', 'গাইটালে', 'gaital'],
  },
  {
    value: 'Batra',
    labelBn: 'বত্রিশ',
    labelEn: 'Botrish',
    aliases: ['বত্রিশ', 'বত্রিশে', 'botrish', 'batra'],
  },
  {
    value: 'Harua',
    labelBn: 'হারুয়া',
    labelEn: 'Harua',
    aliases: ['হারুয়া', 'হারুয়া', 'harua'],
  },
  {
    value: 'Chawddoshata',
    labelBn: 'চৌদ্দশত',
    labelEn: 'Chawddoshata',
    aliases: ['চৌদ্দশত', 'চৌদ্দশতে', 'chawddoshata', 'chouddosoto'],
  },
  {
    value: 'Binnati',
    labelBn: 'বিন্নাটি',
    labelEn: 'Binnati',
    aliases: ['বিন্নাটি', 'বিন্নাটিতে', 'binnati'],
  },
  {
    value: 'Jasodal',
    labelBn: 'যশোদল',
    labelEn: 'Jasodal',
    aliases: ['যশোদল', 'যশোদলে', 'jasodal', 'jashodal'],
  },
  {
    value: 'Maijkhapan',
    labelBn: 'মাইজখাপন',
    labelEn: 'Maijkhapan',
    aliases: ['মাইজখাপন', 'maijkhapan'],
  },
  {
    value: 'Latiabazar',
    labelBn: 'লতিবাবাদ',
    labelEn: 'Latibabad',
    aliases: ['লতিবাবাদ', 'লতিয়াবাজার', 'latibabad', 'latiabazar'],
  },
  {
    value: 'Mahinanda',
    labelBn: 'মহিনন্দ',
    labelEn: 'Mahinanda',
    aliases: ['মহিনন্দ', 'মহিনন্দে', 'mahinanda'],
  },
  {
    value: 'Sholakia',
    labelBn: 'শোলাকিয়া',
    labelEn: 'Sholakia',
    aliases: ['শোলাকিয়া', 'শোলাকিয়া', 'sholakia'],
  },
  {
    value: 'Gouripur Road',
    labelBn: 'স্টেশন রোড ও আশেপাশে',
    labelEn: 'Station Road Area',
    aliases: ['স্টেশন রোড', 'station road', 'station'],
  },
];

export interface CategoryOption {
  value: LandCategory;
  labelBn: string;
  labelEn: string;
  descriptionBn: string;
  descriptionEn: string;
  aliases: string[];
}

export const LAND_CATEGORIES: CategoryOption[] = [
  {
    value: 'residential',
    labelBn: 'বাড়ির জমি',
    labelEn: 'Residential Land',
    descriptionBn: 'পরিবারের জন্য নির্জন ও উঁচু বসবাসের উপযোগী জমি',
    descriptionEn: 'Elevated, peaceful land parcels ready for family homes',
    aliases: ['বাড়ির জমি', 'বাড়ির জমি', 'বাড়ি', 'বাড়ি', 'আবাসিক', 'বাসার জমি', 'residential', 'house', 'home'],
  },
  {
    value: 'agricultural',
    labelBn: 'কৃষি জমি',
    labelEn: 'Agricultural Land',
    descriptionBn: 'উর্বর ফসলি জমি ও বাগান করার উপযোগী প্রশস্ত জমি',
    descriptionEn: 'Fertile paddy fields and open farmland in green surroundings',
    aliases: ['কৃষি জমি', 'কৃষি', 'ফসলি', 'ধানি', 'agricultural', 'agro', 'farm', 'farming'],
  },
  {
    value: 'plot',
    labelBn: 'প্লট',
    labelEn: 'Plot',
    descriptionBn: 'সীমানা নির্ধারিত ও প্রশস্ত রাস্তাসংলগ্ন পরিকল্পিত প্লট',
    descriptionEn: 'Demarcated corner and roadside plots with clear boundaries',
    aliases: ['প্লট', 'প্লট জমি', 'plot', 'plots'],
  },
  {
    value: 'commercial',
    labelBn: 'বাণিজ্যিক জমি',
    labelEn: 'Commercial Land',
    descriptionBn: 'মহাসড়ক ও বাজারসংলগ্ন ব্যবসা বা ভবনের উপযোগী জমি',
    descriptionEn: 'Prime highway and market-adjacent parcels for business',
    aliases: ['বাণিজ্যিক জমি', 'বাণিজ্যিক', 'দোকানের জমি', 'ব্যবসার', 'commercial', 'shop', 'market'],
  },
];

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brandNameBn: 'কিশোরগঞ্জ জমি ক্রয় বিক্রয়',
  brandNameEn: 'Kishoreganj Land Buy & Sell',
  taglineBn: 'দালালমুক্ত, সরাসরি মালিকের কাছ থেকে জমি কিনুন',
  taglineEn: 'Direct owner-to-buyer land sales across Kishoreganj Sadar',
  logoUrl: '',
  phone: '+8801700000000',
  whatsapp: '+8801700000000',
  officeLocationBn: 'কিশোরগঞ্জ সদর, কিশোরগঞ্জ, বাংলাদেশ',
  officeLocationEn: 'Kishoreganj Sadar, Kishoreganj, Bangladesh',
  officeHoursBn: 'শনি – বৃহস্পতি, সকাল ৯:০০ – রাত ৮:০০',
  officeHoursEn: 'Sat – Thu, 9:00 AM – 8:00 PM',
  updatedAt: null,
};

export const BOOTSTRAPPED_ADMIN_EMAIL = 'zisanri223@gmail.com';

export const HERO_IMAGE_PATH = '/src/assets/images/hero_kishoreganj_land_1798214007195.jpg';

export const CATEGORY_IMAGES: Record<LandCategory, string> = {
  residential: '/src/assets/images/prop_residential_plot_1798214005153.jpg',
  agricultural: '/src/assets/images/prop_agricultural_land_1798214006509.jpg',
  plot: '/src/assets/images/prop_planned_plot_1798214007810.jpg',
  commercial: '/src/assets/images/prop_commercial_land_1798214008578.jpg',
};
