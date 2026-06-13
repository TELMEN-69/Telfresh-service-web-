// Unified Marketplace Service Interface for all categories
export interface MarketplaceService {
  // Core identification
  id: string;
  category: string;
  name: string;

  // Visual assets
  thumbnail: string;
  gallery: string[];

  // Location information
  address: string;
  district: string;
  lat: number;
  lng: number;

  // Rating and reviews
  rating: number;
  reviewsCount: number;

  // Business details
  description: string;
  workingHours: string;
  openingTime: string;
  closingTime: string;
  workingDays: string[];

  // Contact information
  phone: string;
  email: string;
  website: string;

  // Business metrics
  employeesCount: number;
  languages: string[];

  // Amenities and facilities
  amenities: string[];
  hasParking: boolean;
  hasWifi: boolean;
  hasLockerRoom: boolean;
  hasShower: boolean;
  hasSauna: boolean;

  // Service offerings
  packages: {
    name: string;
    price: number;
    duration: string;
  }[];

  // Staff information
  staff: {
    name: string;
    role: string;
    experience: string;
    image: string;
    specialties: string[];
  }[];
}

// Category type definitions
export type ServiceCategory =
  | 'gym'
  | 'spa'
  | 'hair-salon'
  | 'nail-salon'
  | 'barber'
  | 'massage'
  | 'yoga'
  | 'pilates'
  | 'skin-clinic'
  | 'sports-club'
  | 'shopping-center'
  | 'phone-repair'
  | 'karaoke'
  | 'cinema'
  | 'restaurant'
  | 'cafe'
  | 'hotel'
  | 'tour'
  | 'photography'
  | 'cleaning'
  | 'plumbing'
  | 'electrician'
  | 'car-wash'
  | 'pet-care'
  | 'tutoring'
  | 'music'
  | 'dance'
  | 'art'
  | 'therapy';

// Category display names and icons (NO emoji; plain text only)
export const CATEGORY_INFO: Record<
  ServiceCategory,
  { name: string; icon: string; color: string }
> = {
  gym: { name: 'Fitness Centers', icon: 'G', color: 'from-emerald-600 to-emerald-900' },
  spa: { name: 'Premium Spas', icon: 'S', color: 'from-purple-600 to-purple-900' },
  'hair-salon': { name: 'Hair Salons', icon: 'H', color: 'from-pink-600 to-pink-900' },
  'nail-salon': { name: 'Nail Studios', icon: 'N', color: 'from-rose-600 to-rose-900' },
  barber: { name: 'Barber Shops', icon: 'B', color: 'from-slate-700 to-slate-900' },
  massage: { name: 'Massage Centers', icon: 'M', color: 'from-blue-600 to-blue-900' },
  yoga: { name: 'Yoga Studios', icon: 'Y', color: 'from-amber-600 to-amber-900' },
  pilates: { name: 'Pilates Studios', icon: 'P', color: 'from-teal-600 to-teal-900' },
  'skin-clinic': { name: 'Skin Clinics', icon: 'C', color: 'from-violet-600 to-violet-900' },
  'sports-club': { name: 'Sports Clubs', icon: 'F', color: 'from-orange-600 to-orange-900' },
  'shopping-center': { name: 'Shopping Centers', icon: 'SC', color: 'from-indigo-600 to-indigo-900' },
  'phone-repair': { name: 'Phone Repair', icon: 'R', color: 'from-gray-600 to-gray-900' },
  karaoke: { name: 'Karaoke Bars', icon: 'K', color: 'from-red-600 to-red-900' },
  cinema: { name: 'Cinemas', icon: 'CI', color: 'from-cyan-600 to-cyan-900' },
  restaurant: { name: 'Restaurants', icon: 'RS', color: 'from-green-600 to-green-900' },
  cafe: { name: 'Cafes', icon: 'CF', color: 'from-yellow-600 to-yellow-900' },
  hotel: { name: 'Hotels', icon: 'HI', color: 'from-blue-600 to-blue-900' },
  tour: { name: 'Tours', icon: 'T', color: 'from-lime-600 to-lime-900' },
  photography: { name: 'Photography', icon: 'PH', color: 'from-fuchsia-600 to-fuchsia-900' },
  cleaning: { name: 'Cleaning Services', icon: 'CL', color: 'from-slate-600 to-slate-900' },
  plumbing: { name: 'Plumbing', icon: 'PL', color: 'from-stone-600 to-stone-900' },
  electrician: { name: 'Electricians', icon: 'EL', color: 'from-amber-600 to-amber-900' },
  'car-wash': { name: 'Car Wash', icon: 'CW', color: 'from-sky-600 to-sky-900' },
  'pet-care': { name: 'Pet Care', icon: 'PC', color: 'from-pink-600 to-pink-900' },
  tutoring: { name: 'Tutoring', icon: 'TB', color: 'from-purple-600 to-purple-900' },
  music: { name: 'Music Lessons', icon: 'MU', color: 'from-indigo-600 to-indigo-900' },
  dance: { name: 'Dance Studios', icon: 'D', color: 'from-rose-600 to-rose-900' },
  art: { name: 'Art Classes', icon: 'AR', color: 'from-orange-600 to-orange-900' },
  therapy: { name: 'Therapy', icon: 'TH', color: 'from-teal-600 to-teal-900' },
};
