import { Service } from '../types';
import { ImageSourceLike, getServiceImage } from './serviceImages';
import { FALLBACK_IMAGE_SRC } from './image';

export interface BusinessDisplay {
  id: string;
  name: string;
  address?: string;
  city?: string;
  lat?: number;
  lng?: number;
  ratingAvg?: number;
  reviewsCountTotal?: number;
  servicesCount: number;
  thumbnail: string;
  services: Service[];
}

function isLocationObject(
  value: unknown
): value is { name?: string; city?: string; address?: string; lat?: number; lng?: number } {
  return typeof value === 'object' && value !== null;
}

function toText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeName(value: string): string {
  const compact = value.replace(/\s+/g, ' ').trim();
  if (!compact) return 'Бизнес';

  const separators = [' • ', ' | ', ' / ', ' - ', ' – ', ' — '];
  const candidates = [compact];

  for (const separator of separators) {
    if (compact.includes(separator)) {
      const [first] = compact.split(separator);
      if (first) candidates.push(first.trim());
    }
  }

  const filtered = candidates
    .map((candidate) => candidate.trim())
    .filter((candidate) => candidate.length >= 3)
    .map((candidate) => candidate.replace(/\b(biz|business|service|services|salon|spa|gym|fitness|center|centre)\b/gi, '').trim())
    .map((candidate) => candidate.replace(/\s+/g, ' ').trim())
    .filter((candidate) => candidate.length >= 3);

  return filtered[0] || compact;
}

function normalizeCategoryKey(value: unknown): string {
  if (typeof value === 'string') return value.trim().toLowerCase();
  if (value && typeof value === 'object' && 'name' in value) {
    const maybeName = (value as { name?: unknown }).name;
    if (typeof maybeName === 'string') return maybeName.trim().toLowerCase();
  }
  return '';
}

function hashToIndex(seed: string, length: number): number {
  if (length <= 0) return 0;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash % length;
}

const BUSINESS_NAME_POOL: Record<string, string[]> = {
  gym: [
    'Алтай Фитнес Клуб',
    'Тэнгэр Спорт Клуб',
    'Номад Фитнес Центр',
    'Оргил Фитнес',
    'Эрч Хүч Фитнес',
    'Сансар Спорт Клуб',
    'Платинум Фитнес',
    'Хан Фитнес Лаунж',
    'Атлас Фитнес Центр',
    'Баян Фитнес',
  ],
  spa: [
    'Лотус Спа',
    'Энх Тайван Спа',
    'Хармони Веллнесс Спа',
    'Туяа Спа Лаунж',
    'Нара Спа',
    'Амарлин Веллнесс',
    'Серенити Спа',
    'Оюу Спа Центр',
    'Уянга Спа',
    'Тэнцвэр Спа',
  ],
  'hair-salon': [
    'Чингис Хайр Студио',
    'Хатан Үс Салон',
    'Төгөлдөр Хайр Лаунж',
    'Аура Хайр Студио',
    'Номин Үс Засалт',
    'Сүлд Хайр Салон',
    'Болор Хайр Лоунж',
    'Заяа Хэйр Студио',
    'Мөнх Хайр Салон',
    'Од Үс Студио',
  ],
  'nail-salon': [
    'Кристал Хумс Студио',
    'Вельвет Нейл Лаунж',
    'Гоё Хумс Студио',
    'Номин Нейл Бар',
    'Сувд Хумс Салон',
    'Болор Нейл Студио',
    'Туяа Нейл Лаунж',
    'Солонго Хумс',
    'Альфа Нейл',
    'Элегант Хумс Студио',
  ],
  massage: [
    'Хармони Массаж Центр',
    'Риверстоун Массаж',
    'Тайван Массаж Лаунж',
    'Энх Массаж',
    'Амар Массаж Центр',
    'Сэргэлэн Массаж',
    'Сувдан Массаж',
    'Намуун Терапи',
    'Оюу Массаж Лаунж',
    'Уян Массаж',
  ],
  yoga: [
    'Нарны Урсгал Иог Студио',
    'Дотоод Амгалан Иог',
    'Лотус Урсгал Иог',
    'Тэнцвэр Иог Студио',
    'Сэрэхүй Иог',
    'Зүрхний Урсгал Иог',
    'Анир Иог',
    'Амгалан Иог Центр',
    'Од Иог Студио',
    'Номхон Иог',
  ],
};

function looksLikeGenericTitle(value: string): boolean {
  const normalized = value.toLowerCase();
  const genericHints = [
    'biz',
    'business',
    'service',
    'services',
    'gym',
    'spa',
    'salon',
    'fitness',
    'center',
    'centre',
    'location',
    'photos',
    'smoke',
    'minimal',
    'e2e',
    'curl',
    'month',
    'huge',
  ];

  if (genericHints.some((hint) => normalized.includes(hint))) return true;
  return /^[a-z0-9\s.-]{1,20}$/i.test(value) && !/[а-яөүё]/i.test(value);
}

function getFallbackBusinessName(service: Service): string {
  const categoryKey = normalizeCategoryKey(service.category);
  const pool = BUSINESS_NAME_POOL[categoryKey] || [];

  if (pool.length > 0) {
    const seed = [
      getBusinessId(service),
      toText(service.title),
      toText(service.name),
      toText(service.address),
      toText((service as { district?: unknown }).district),
      categoryKey,
    ]
      .filter(Boolean)
      .join('|');

    return pool[hashToIndex(seed, pool.length)];
  }

  return normalizeName(toText(service.title) || toText(service.name) || 'Бизнес');
}

export function getBusinessId(service: Service): string {
  return service.businessId || service.locationId || service.id;
}

export function getBusinessName(service: Service): string {
  const loc = service.location;
  if (loc && typeof loc === 'object' && isLocationObject(loc)) {
    const locationName = toText(loc.name);
    if (locationName && !looksLikeGenericTitle(locationName)) return normalizeName(locationName);
  }

  const serviceTitle = toText(service.title);
  const serviceName = toText(service.name);

  const preferred =
    serviceTitle && !looksLikeGenericTitle(serviceTitle)
      ? serviceTitle
      : serviceName && !looksLikeGenericTitle(serviceName)
        ? serviceName
        : '';

  if (preferred) return normalizeName(preferred);
  return getFallbackBusinessName(service);
}

export function getBusinessAddress(service: Service): string | undefined {
  const loc = service.location;
  if (loc && typeof loc === 'object' && isLocationObject(loc)) {
    const address = toText(loc.address);
    if (address) return address;

    const city = toText(loc.city);
    if (city) return city;
  }

  const address = toText(service.address);
  return address || undefined;
}

export function getBusinessCity(service: Service): string | undefined {
  const loc = service.location;
  if (loc && typeof loc === 'object' && isLocationObject(loc)) {
    const city = toText(loc.city);
    if (city) return city;
  }

  return undefined;
}

function toImageSourceLike(service: Service): ImageSourceLike {
  return {
    id: service.id,
    category: typeof service.category === 'string' ? service.category : service.category?.name,
    title: service.title,
    name: service.name,
    image: service.image,
    thumbnail: service.thumbnail,
    gallery: service.gallery,
    photos: service.photos,
  };
}

export function getBusinessThumbnail(services: Service[]): string {
  if (!Array.isArray(services) || services.length === 0) return FALLBACK_IMAGE_SRC;

  const preferred = [...services].sort((a, b) => {
    const ar = typeof a.rating === 'number' ? a.rating : -1;
    const br = typeof b.rating === 'number' ? b.rating : -1;
    if (br !== ar) return br - ar;
    const av = typeof a.reviewsCount === 'number' ? a.reviewsCount : 0;
    const bv = typeof b.reviewsCount === 'number' ? b.reviewsCount : 0;
    return bv - av;
  });

  for (const service of preferred) {
    const image = getServiceImage(toImageSourceLike(service));
    if (image !== FALLBACK_IMAGE_SRC) return image;
  }

  return getServiceImage(toImageSourceLike(preferred[0]));
}

export function buildBusinessDisplay(services: Service[]): BusinessDisplay | null {
  if (!Array.isArray(services) || services.length === 0) return null;

  const first = services[0];
  const coordService = services.find((s) => typeof s.lat === 'number' && typeof s.lng === 'number');

  const ratingValues = services
    .map((item) => (typeof item.rating === 'number' ? item.rating : null))
    .filter((value): value is number => value != null);

  const ratingAvg =
    ratingValues.length > 0 ? ratingValues.reduce((sum, value) => sum + value, 0) / ratingValues.length : undefined;

  const reviewsCountTotal = services.reduce(
    (sum, item) => sum + (typeof item.reviewsCount === 'number' ? item.reviewsCount : 0),
    0
  );

  return {
    id: getBusinessId(first),
    name: getBusinessName(first),
    address: getBusinessAddress(first),
    city: getBusinessCity(first),
    lat: coordService?.lat,
    lng: coordService?.lng,
    ratingAvg,
    reviewsCountTotal,
    servicesCount: services.length,
    thumbnail: getBusinessThumbnail(services),
    services,
  };
}
