import { Service } from '../types';
import { MarketplaceService, CATEGORY_INFO } from '../marketplace';
import { inferServiceCategoryKey } from './serviceType';
import { ImageSourceLike, getBestServiceImage, getCategoryFallbackImage, getServiceIntentKey } from './serviceImages';

export type CategoryKey = 'gym' | 'spa' | 'hair-salon' | 'nail-salon' | 'massage' | 'yoga' | 'pilates' | 'barber';

export const CATEGORY_LABEL_MN: Record<CategoryKey, string> = {
  gym: 'Биеийн тамир',
  spa: 'Спа',
  'hair-salon': 'Үс засалт',
  'nail-salon': 'Хумс, гоо сайхан',
  massage: 'Массаж',
  yoga: 'Иог',
  pilates: 'Пилатес',
  barber: 'Үс засалт',
};

export interface CardLocationLike {
  address?: unknown;
  city?: unknown;
  name?: unknown;
}

export interface ServiceDisplayMeta {
  categoryKey: CategoryKey | null;
  categoryLabel: string;
  image: string;
  fallbackImage: string;
  title: string;
  description: string;
  locationText: string;
}

export interface ServiceImageCandidate extends ImageSourceLike {
  businessImageUrl?: string | null;
  businessCoverImage?: string | null;
  businessThumbnail?: string | null;
  businessGallery?: Array<string | null | undefined> | null;
  businessImages?: Array<string | null | undefined> | null;
}

type BusinessLike = {
  imageUrl?: string | null;
  coverImage?: string | null;
  thumbnail?: string | null;
  gallery?: Array<string | null | undefined> | null;
  images?: Array<string | null | undefined> | null;
  category?: string | { name?: string };
  name?: string;
  address?: string;
  city?: string;
};

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
}

function mapIntentToCategoryKey(intent: ReturnType<typeof getServiceIntentKey>): CategoryKey | null {
  if (intent === 'default') return null;
  if (intent === 'gym') return 'gym';
  if (intent === 'spa') return 'spa';
  if (intent === 'hair-salon') return 'hair-salon';
  if (intent === 'nail-salon') return 'nail-salon';
  if (intent === 'massage') return 'massage';
  if (intent === 'yoga') return 'yoga';
  if (intent === 'barber') return 'barber';
  return null;
}

function toCategoryKey(value: unknown): CategoryKey | null {
  const directIntent = inferServiceCategoryKey({
    category: value,
    title: typeof value === 'string' ? value : undefined,
    name: typeof value === 'string' ? value : undefined,
  });
  return mapIntentToCategoryKey(directIntent);
}

export function normalizeCategoryKey(raw: unknown): CategoryKey | null {
  if (typeof raw !== 'string') return null;
  return toCategoryKey(raw);
}

export function resolveCategoryKey(category: unknown, title?: string, name?: string): CategoryKey | null {
  const intent = inferServiceCategoryKey({
    category,
    title,
    name,
  });

  return mapIntentToCategoryKey(intent);
}

export function formatLocationText(value: unknown): string | null {
  if (typeof value === 'string') return toText(value);

  if (isPlainRecord(value)) {
    const loc = value as CardLocationLike;
    return toText(loc.address) || toText(loc.city) || toText(loc.name);
  }

  return null;
}

export function normalizeWorkingHours(value: unknown): string | null {
  if (typeof value === 'string') return value;

  if (!isPlainRecord(value)) return null;

  const entries = Object.entries(value);
  const formatted = entries
    .map(([day, hoursValue]) => {
      if (!isPlainRecord(hoursValue)) {
        if (typeof hoursValue === 'string' || typeof hoursValue === 'number') {
          return `${day}: ${String(hoursValue)}`;
        }
        return null;
      }

      const open = hoursValue.open;
      const close = hoursValue.close;

      if (typeof open === 'string' && typeof close === 'string') {
        return `${day}: ${open} - ${close}`;
      }

      return null;
    })
    .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0);

  return formatted.length > 0 ? formatted.join(' • ') : null;
}

function toServiceImageSourceLike(service: Service): ServiceImageCandidate {
  const directImage = (service as Partial<ServiceImageCandidate> & { imageUrl?: string | null; coverImage?: string | null; photo?: string | null }).imageUrl;
  const coverImage = (service as Partial<ServiceImageCandidate> & { coverImage?: string | null }).coverImage;
  const photo = (service as Partial<ServiceImageCandidate> & { photo?: string | null }).photo;

  return {
    id: service.id,
    businessId: service.businessId ?? undefined,
    category: typeof service.category === 'string' ? service.category : service.category?.name,
    categoryName: typeof service.category === 'string' ? service.category : service.category?.name,
    title: service.title,
    name: service.name,
    description: service.description,
    tags: (service as { tags?: unknown }).tags as string[] | string | null | undefined,
    image: service.image ?? directImage ?? photo ?? coverImage ?? null,
    imageUrl: directImage ?? service.image ?? photo ?? coverImage ?? null,
    coverImage: coverImage ?? null,
    photo: photo ?? null,
    thumbnail: service.thumbnail ?? null,
    gallery: service.gallery,
    photos: service.photos,
    images: Array.isArray(service.photos) ? service.photos : undefined,
  };
}


function toBusinessImageSourceLike(service: BusinessLike): ServiceImageCandidate {
  return {
    id: service.name,
    category: service.category,
    categoryName: typeof service.category === 'string' ? service.category : service.category?.name,
    name: service.name,
    description: service.address || service.city,
    tags: (service as { tags?: unknown }).tags as string[] | string | null | undefined,
    imageUrl: service.imageUrl,
    coverImage: service.coverImage,
    thumbnail: service.thumbnail,
    gallery: service.gallery,
    images: service.images,
    businessImageUrl: service.imageUrl,
    businessCoverImage: service.coverImage,
    businessThumbnail: service.thumbnail,
    businessGallery: service.gallery,
    businessImages: service.images,
  };
}

export function getMarketplaceCategoryLabel(service: MarketplaceService): string {
  const categoryInfo = CATEGORY_INFO[service.category as keyof typeof CATEGORY_INFO];
  return `${categoryInfo?.icon ? `${categoryInfo.icon} ` : ''}${categoryInfo?.name || service.category || 'Service'}`;
}

function getCategoryLabel(categoryKey: CategoryKey | null, rawCategory?: unknown): string {
  if (categoryKey) return CATEGORY_LABEL_MN[categoryKey];
  return typeof rawCategory === 'string' ? rawCategory : 'Үйлчилгээ';
}

export function getServiceCardImage(service: ImageSourceLike | Service | MarketplaceService, business?: BusinessLike): string {
  const cardSource = service as Service & Partial<ServiceImageCandidate>;
  const serviceSource = toServiceImageSourceLike(cardSource);
  const businessSource = business ? toBusinessImageSourceLike(business) : undefined;
  const intent = getServiceIntentKey(serviceSource, serviceSource.category);

  return getBestServiceImage(serviceSource, businessSource, intent);
}

export function getServiceDisplayMeta(
  service: Service | MarketplaceService | ImageSourceLike,
  business?: BusinessLike,
): ServiceDisplayMeta {
  const categoryKey = resolveCategoryKey(
    (service as Service).category ?? (service as MarketplaceService).category ?? (service as ImageSourceLike).category,
    (service as Service).title ?? (service as MarketplaceService).name,
    (service as Service).name ?? (service as MarketplaceService).name,
  );

  const title =
    (service as Service).title ||
    (service as MarketplaceService).name ||
    (service as Service).name ||
    'Үйлчилгээ';

  const description =
    (service as Service).description ||
    (service as MarketplaceService).description ||
    'Үйлчилгээний дэлгэрэнгүй мэдээлэл удахгүй нэмэгдэнэ.';

  const locationText =
    formatLocationText((service as Service).location) ||
    formatLocationText((service as Service).address) ||
    formatLocationText((service as { district?: unknown }).district) ||
    formatLocationText((business as BusinessLike | undefined)?.address) ||
    formatLocationText((business as BusinessLike | undefined)?.city) ||
    'Байршлын мэдээлэл алга';

  const image = getServiceCardImage(service as Service, business);
  const rawCategory = (service as Service).category ?? (service as MarketplaceService).category;
  const fallbackImage = getCategoryFallbackImage(
    typeof rawCategory === 'string' ? rawCategory : rawCategory?.name,
    `${title}|${(service as Service).name || (service as MarketplaceService).name || 'service'}`,
  );

  return {
    categoryKey,
    categoryLabel: getCategoryLabel(categoryKey, (service as Service).category ?? (service as MarketplaceService).category),
    image,
    fallbackImage,
    title,
    description,
    locationText,
  };
}

export function getServiceDisplayTitle(service: Service | MarketplaceService | ImageSourceLike): string {
  return (
    (service as Service).title ||
    (service as MarketplaceService).name ||
    (service as Service).name ||
    'Үйлчилгээ'
  );
}

export function getServiceCardLocationText(service: Service): string {
  return (
    formatLocationText(service.location) ||
    formatLocationText(service.address) ||
    formatLocationText((service as { district?: unknown }).district) ||
    'Байршлын мэдээлэл алга'
  );
}

export function getServiceCardImageFromService(service: Service): string {
  return getServiceCardImage(service);
}

export function getServiceCardLabel(service: Service): string {
  const categoryKey = resolveCategoryKey(service.category, service.title, service.name);
  return getCategoryLabel(categoryKey, service.category);
}
