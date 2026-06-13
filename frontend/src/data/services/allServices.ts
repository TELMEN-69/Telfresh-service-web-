import { MarketplaceService, ServiceCategory } from '../../marketplace';

// Import existing services
import { gyms } from '../gyms';
import { spas } from '../spas';
import { salons } from '../salons';
import { nails } from '../nails';
import { barbers } from '../barbers';
import { massageCenters } from '../massage';
import { yogaStudios } from '../yoga';

// Convert existing data to unified MarketplaceService format
const convertGymToMarketplaceService = (gym: any): MarketplaceService => ({
  id: gym.id,
  category: 'gym',
  name: gym.name,
  thumbnail: gym.thumbnail,
  gallery: gym.gallery,
  address: gym.address,
  district: gym.district,
  lat: gym.lat,
  lng: gym.lng,
  rating: gym.rating,
  reviewsCount: gym.reviewsCount,
  description: gym.description,
  workingHours: gym.workingHours,
  openingTime: '06:00',
  closingTime: '23:00',
  workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  phone: '+976-7011-2233',
  email: `info@${gym.name.toLowerCase().replace(/\s+/g, '')}.mn`,
  website: `https://${gym.name.toLowerCase().replace(/\s+/g, '')}.mn`,
  employeesCount: 15,
  languages: ['Mongolian', 'English'],
  amenities: gym.amenities,
  hasParking: gym.amenities.includes('Free Parking'),
  hasWifi: true,
  hasLockerRoom: true,
  hasShower: gym.amenities.includes('Shower'),
  hasSauna: gym.amenities.includes('Sauna'),
  packages: gym.packages,
  staff: []
});

const convertSpaToMarketplaceService = (spa: any): MarketplaceService => ({
  ...spa,
  id: spa.id,
  category: 'spa'
});

const convertSalonToMarketplaceService = (salon: any): MarketplaceService => ({
  ...salon,
  id: salon.id,
  category: 'hair-salon'
});

const convertNailsToMarketplaceService = (nails: any): MarketplaceService => ({
  ...nails,
  id: nails.id,
  category: 'nail-salon'
});

const convertBarberToMarketplaceService = (barber: any): MarketplaceService => ({
  ...barber,
  id: barber.id,
  category: 'barber'
});

const convertMassageToMarketplaceService = (massage: any): MarketplaceService => ({
  ...massage,
  id: massage.id,
  category: 'massage'
});

const convertYogaToMarketplaceService = (yoga: any): MarketplaceService => ({
  ...yoga,
  id: yoga.id,
  category: 'yoga'
});

// Convert all existing services
const convertedGyms = gyms.map(convertGymToMarketplaceService);
const convertedSpas = spas.map(convertSpaToMarketplaceService);
const convertedSalons = salons.map(convertSalonToMarketplaceService);
const convertedNails = nails.map(convertNailsToMarketplaceService);
const convertedBarbers = barbers.map(convertBarberToMarketplaceService);
const convertedMassage = massageCenters.map(convertMassageToMarketplaceService);
const convertedYoga = yogaStudios.map(convertYogaToMarketplaceService);

// Aggregate all services
export const allServices: MarketplaceService[] = [
  ...convertedGyms,
  ...convertedSpas,
  ...convertedSalons,
  ...convertedNails,
  ...convertedBarbers,
  ...convertedMassage,
  ...convertedYoga
];

// Services by category
export const servicesByCategory: Record<ServiceCategory, MarketplaceService[]> = {
  'gym': convertedGyms,
  'spa': convertedSpas,
  'hair-salon': convertedSalons,
  'nail-salon': convertedNails,
  'barber': convertedBarbers,
  'massage': convertedMassage,
  'yoga': convertedYoga,
  // Placeholder arrays for future categories
  'pilates': [],
  'skin-clinic': [],
  'sports-club': [],
  'shopping-center': [],
  'phone-repair': [],
  'karaoke': [],
  'cinema': [],
  'restaurant': [],
  'cafe': [],
  'hotel': [],
  'tour': [],
  'photography': [],
  'cleaning': [],
  'plumbing': [],
  'electrician': [],
  'car-wash': [],
  'pet-care': [],
  'tutoring': [],
  'music': [],
  'dance': [],
  'art': [],
  'therapy': []
};

// Helper functions
export const getServiceById = (id: string): MarketplaceService | undefined => {
  return allServices.find(service => service.id === id);
};

export const getServicesByCategory = (category: ServiceCategory): MarketplaceService[] => {
  return servicesByCategory[category];
};

export const getServiceByCategoryAndId = (category: ServiceCategory, id: string): MarketplaceService | undefined => {
  return servicesByCategory[category].find(service => service.id === id);
};

export const searchServices = (query: string): MarketplaceService[] => {
  const lowercaseQuery = query.toLowerCase();
  return allServices.filter(service =>
    service.name.toLowerCase().includes(lowercaseQuery) ||
    service.description.toLowerCase().includes(lowercaseQuery) ||
    service.address.toLowerCase().includes(lowercaseQuery) ||
    service.district.toLowerCase().includes(lowercaseQuery) ||
    service.category.toLowerCase().includes(lowercaseQuery)
  );
};