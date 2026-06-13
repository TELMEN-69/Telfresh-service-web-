import { FALLBACK_IMAGE_SRC, isSafeImageSrc, resolveImageSrc } from './image';
import { inferServiceCategoryKey, ServiceIntentKey } from './serviceType';

export interface ImageSourceLike {
  id?: string;
  businessId?: string;
  category?: string | { name?: string };
  categoryName?: string;
  title?: string;
  name?: string;
  description?: string;
  tags?: string[] | string | null;
  image?: string | null;
  imageUrl?: string | null;
  coverImage?: string | null;
  photo?: string | null;
  thumbnail?: string | null;
  gallery?: Array<string | null | undefined> | null;
  photos?: Array<string | null | undefined> | null;
  images?: Array<string | null | undefined> | null;
  businessImageUrl?: string | null;
  businessCoverImage?: string | null;
  businessPhoto?: string | null;
  businessThumbnail?: string | null;
  businessGallery?: Array<string | null | undefined> | null;
  businessImages?: Array<string | null | undefined> | null;
  businessName?: string | null;
  businessCategory?: string | null;
  businessDescription?: string | null;
}

export const categoryImageMap = {
  fitness: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=80',
  gym: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1200&q=80',
  yoga: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1200&q=80',
  beauty: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=80',
  salon: 'https://images.unsplash.com/photo-1522337660859-02fbefca6192?auto=format&fit=crop&w=1200&q=80',
  barber: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1200&q=80',
  massage: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=1200&q=80',
  spa: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80',
  restaurant: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80',
  cafe: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80',
  food: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80',
  education: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80',
  training: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80',
  repair: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80',
  carwash: 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=1200&q=80',
  hotel: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
  medical: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=1200&q=80',
  shop: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
  business: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=80',
  default: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
} as const;

const CATEGORY_IMAGE_VARIANTS: Record<keyof typeof categoryImageMap, string[]> = {
  fitness: [
    categoryImageMap.fitness,
    'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&w=1200&q=80',
    categoryImageMap.business,
  ],
  gym: [
    categoryImageMap.gym,
    categoryImageMap.fitness,
    'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=1200&q=80',
    categoryImageMap.business,
  ],
  yoga: [
    categoryImageMap.yoga,
    'https://images.unsplash.com/photo-1552196881-acf003cd4165?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1588286840104-8957b019727f?auto=format&fit=crop&w=1200&q=80',
    categoryImageMap.fitness,
  ],
  beauty: [
    categoryImageMap.beauty,
    'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1200&q=80',
    categoryImageMap.salon,
    categoryImageMap.shop,
  ],
  salon: [
    categoryImageMap.salon,
    'https://images.unsplash.com/photo-1503387762519-52582b1d6fb4?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=80',
    categoryImageMap.beauty,
  ],
  barber: [
    categoryImageMap.barber,
    'https://images.unsplash.com/photo-1599351431926-196f87c4b5b2?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1585747860715-cd4628902d4a?auto=format&fit=crop&w=1200&q=80',
    categoryImageMap.salon,
  ],
  massage: [
    categoryImageMap.massage,
    'https://images.unsplash.com/photo-1607619056574-7b8d3ee536b2?auto=format&fit=crop&w=1200&q=80',
    categoryImageMap.spa,
    categoryImageMap.default,
  ],
  spa: [
    categoryImageMap.spa,
    'https://images.unsplash.com/photo-1605788541990-6726a3994d3b?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1573405328772-5251e812993f?auto=format&fit=crop&w=1200&q=80',
    categoryImageMap.massage,
  ],
  restaurant: [
    categoryImageMap.restaurant,
    categoryImageMap.cafe,
    categoryImageMap.food,
    categoryImageMap.business,
  ],
  cafe: [
    categoryImageMap.cafe,
    categoryImageMap.restaurant,
    categoryImageMap.food,
    categoryImageMap.business,
  ],
  food: [
    categoryImageMap.food,
    categoryImageMap.restaurant,
    categoryImageMap.cafe,
    categoryImageMap.business,
  ],
  education: [
    categoryImageMap.education,
    'https://images.unsplash.com/photo-1513258496099-48168024aec0?auto=format&fit=crop&w=1200&q=80',
    categoryImageMap.training,
    categoryImageMap.business,
  ],
  training: [
    categoryImageMap.training,
    categoryImageMap.education,
    'https://images.unsplash.com/photo-1516321497487-e288fb19713f?auto=format&fit=crop&w=1200&q=80',
    categoryImageMap.business,
  ],
  repair: [
    categoryImageMap.repair,
    'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=1200&q=80',
    categoryImageMap.business,
    categoryImageMap.shop,
  ],
  carwash: [
    categoryImageMap.carwash,
    'https://images.unsplash.com/photo-1553440569-bcc63803a83d?auto=format&fit=crop&w=1200&q=80',
    categoryImageMap.repair,
    categoryImageMap.business,
  ],
  hotel: [
    categoryImageMap.hotel,
    'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=80',
    categoryImageMap.business,
  ],
  medical: [
    categoryImageMap.medical,
    'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1551190822-a9333d879b1f?auto=format&fit=crop&w=1200&q=80',
    categoryImageMap.business,
  ],
  shop: [
    categoryImageMap.shop,
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
    categoryImageMap.business,
    categoryImageMap.default,
  ],
  business: [
    categoryImageMap.business,
    'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
    categoryImageMap.default,
  ],
  default: [
    categoryImageMap.default,
    categoryImageMap.business,
    'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
  ],
};

type DirectImageRecord = {
  image?: unknown;
  imageUrl?: unknown;
  coverImage?: unknown;
  photo?: unknown;
  thumbnail?: unknown;
  images?: unknown;
  gallery?: unknown;
  photos?: unknown;
  businessImageUrl?: unknown;
  businessCoverImage?: unknown;
  businessPhoto?: unknown;
  businessThumbnail?: unknown;
  businessImages?: unknown;
  businessGallery?: unknown;
};

function normalize(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[_/|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hashString(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function collectStrings(values: unknown[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    if (!isSafeImageSrc(value)) continue;

    const resolved = resolveImageSrc(String(value), '');
    if (!resolved) continue;

    if (seen.has(resolved)) continue;

    seen.add(resolved);
    result.push(resolved);
  }

  return result;
}

function flattenCandidateImages(record?: DirectImageRecord | null): string[] {
  if (!record) return [];

  return collectStrings([
    record.image,
    record.imageUrl,
    record.coverImage,
    record.photo,
    record.thumbnail,
    ...(Array.isArray(record.images) ? record.images : []),
    ...(Array.isArray(record.gallery) ? record.gallery : []),
    ...(Array.isArray(record.photos) ? record.photos : []),
    record.businessImageUrl,
    record.businessCoverImage,
    record.businessPhoto,
    record.businessThumbnail,
    ...(Array.isArray(record.businessImages) ? record.businessImages : []),
    ...(Array.isArray(record.businessGallery) ? record.businessGallery : []),
  ]);
}

function scoreKeywords(text: string, keywords: string[]): number {
  let score = 0;
  for (const keyword of keywords) {
    const normalizedKeyword = normalize(keyword);
    if (!normalizedKeyword) continue;
    if (text.includes(normalizedKeyword)) score += normalizedKeyword.length >= 10 ? 3 : 1;
  }
  return score;
}

function inferImageIntent(src: string): ServiceIntentKey {
  const text = normalize(src);
  if (!text) return 'default';

  const scored: Array<{ key: Exclude<ServiceIntentKey, 'default'>; score: number }> = [
    { key: 'massage', score: scoreKeywords(text, ['massage', 'массаж', 'therapy', 'recovery']) },
    { key: 'spa', score: scoreKeywords(text, ['spa', 'wellness', 'sauna', 'relaxation', 'facial']) },
    { key: 'yoga', score: scoreKeywords(text, ['yoga', 'йог', 'meditation', 'mindfulness', 'asana']) },
    { key: 'gym', score: scoreKeywords(text, ['gym', 'fitness', 'workout', 'trainer', 'training', 'strength']) },
    { key: 'hair-salon', score: scoreKeywords(text, ['hair', 'haircut', 'barber', 'salon', 'styling', 'beard']) },
    { key: 'nail-salon', score: scoreKeywords(text, ['nail', 'manicure', 'pedicure', 'gel', 'makeup', 'beauty']) },
    { key: 'barber', score: scoreKeywords(text, ['barber', 'fade', 'shave', 'grooming', 'beard']) },
  ];

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.score ? scored[0].key : 'default';
}

function isPreferredImageForIntent(src: string, intent: ServiceIntentKey): boolean {
  if (intent === 'default') return true;

  const text = normalize(src);
  if (!text) return true;

  const imageIntent = inferImageIntent(text);
  return imageIntent === 'default' || imageIntent === intent;
}

function getIntent(
  service?: ImageSourceLike | null,
  business?: ImageSourceLike | null,
  category?: unknown,
): ServiceIntentKey {
  const source = service ?? business ?? null;
  const categoryValue =
    category ?? source?.category ?? source?.categoryName ?? business?.category ?? service?.category;

  return inferServiceCategoryKey({
    category: categoryValue,
    title: source?.title,
    name: source?.name ?? source?.businessName,
    description: source?.description ?? source?.businessDescription,
    tags: source?.tags,
    businessCategory: source?.businessCategory,
    businessName: source?.businessName,
    businessDescription: source?.businessDescription,
  });
}

function buildSeed(
  service?: ImageSourceLike | null,
  business?: ImageSourceLike | null,
  category?: unknown,
): string {
  const source = service ?? business ?? null;
  return [
    source?.id ?? '',
    source?.businessId ?? '',
    category ?? source?.category ?? source?.categoryName ?? source?.businessCategory ?? '',
    source?.title ?? '',
    source?.name ?? '',
    source?.description ?? '',
    source?.businessName ?? '',
    source?.businessDescription ?? '',
  ].join('|');
}

function rankImages(images: string[], intent: ServiceIntentKey, seed: string): string[] {
  return [...images].sort((left, right) => {
    const leftPreferred = isPreferredImageForIntent(left, intent) ? 1 : 0;
    const rightPreferred = isPreferredImageForIntent(right, intent) ? 1 : 0;

    if (leftPreferred !== rightPreferred) return rightPreferred - leftPreferred;

    const leftHash = hashString(`${seed}|${left}`);
    const rightHash = hashString(`${seed}|${right}`);
    return leftHash - rightHash;
  });
}

function pickDeterministic<T>(items: T[], seed: string): T | undefined {
  if (items.length === 0) return undefined;
  return items[hashString(seed) % items.length];
}

function getFallbackVariants(intent: ServiceIntentKey, seed: string): string[] {
  const pool = CATEGORY_IMAGE_VARIANTS[intent] || CATEGORY_IMAGE_VARIANTS.default;
  const ordered = [...pool].sort((left, right) => hashString(`${seed}|${left}`) - hashString(`${seed}|${right}`));
  return Array.from(new Set(ordered));
}

function resolveServiceImages(
  service?: ImageSourceLike | null,
  business?: ImageSourceLike | null,
): { serviceImages: string[]; businessImages: string[] } {
  return {
    serviceImages: flattenCandidateImages(service),
    businessImages: flattenCandidateImages(business ?? service),
  };
}

function getFallbackImageForIntent(intent: ServiceIntentKey, seed: string): string {
  const variants = getFallbackVariants(intent, seed);
  return pickDeterministic(variants, seed) ?? variants[0] ?? categoryImageMap.default;
}

export function getCategoryFallbackImage(category?: string | null, seed?: string): string {
  const intent = inferServiceCategoryKey({
    category: category ?? undefined,
    title: category ?? undefined,
    name: category ?? undefined,
    description: category ?? undefined,
  });

  return getFallbackImageForIntent(intent, seed ?? category ?? intent);
}

export function getBestImage(
  item?: ImageSourceLike | DirectImageRecord | null,
  category?: unknown,
): string {
  const record = (item ?? null) as ImageSourceLike | null;
  const intent = getIntent(record, record, category);
  const seed = buildSeed(record, record, category);
  const directImages = flattenCandidateImages(record);

  const rankedDirectImages = rankImages(directImages, intent, seed);
  if (rankedDirectImages.length > 0) {
    return pickDeterministic(rankedDirectImages, seed) ?? rankedDirectImages[0] ?? getFallbackImageForIntent(intent, seed);
  }

  return getFallbackImageForIntent(intent, seed);
}

export function getServiceImage(
  service?: ImageSourceLike | null,
  business?: ImageSourceLike | null,
  category?: unknown,
): string {
  const intent = getIntent(service, business, category);
  const seed = buildSeed(service, business, category);
  const { serviceImages, businessImages } = resolveServiceImages(service, business);

  const rankedServiceImages = rankImages(serviceImages, intent, seed);
  if (rankedServiceImages.length > 0) {
    return pickDeterministic(rankedServiceImages, seed) ?? rankedServiceImages[0] ?? getFallbackImageForIntent(intent, seed);
  }

  const rankedBusinessImages = rankImages(businessImages, intent, seed);
  if (rankedBusinessImages.length > 0) {
    return pickDeterministic(rankedBusinessImages, seed) ?? rankedBusinessImages[0] ?? getFallbackImageForIntent(intent, seed);
  }

  return getFallbackImageForIntent(intent, seed);
}

export function getServiceGalleryImages(
  service?: ImageSourceLike | null,
  business?: ImageSourceLike | null,
  category?: unknown,
): string[] {
  const intent = getIntent(service, business, category);
  const seed = buildSeed(service, business, category);
  const { serviceImages, businessImages } = resolveServiceImages(service, business);

  const rankedServiceImages = rankImages(serviceImages, intent, seed);
  if (rankedServiceImages.length > 0) return rankedServiceImages;

  const rankedBusinessImages = rankImages(businessImages, intent, seed);
  if (rankedBusinessImages.length > 0) return rankedBusinessImages;

  return getFallbackVariants(intent, seed);
}

export function getServiceImageSet(
  service?: ImageSourceLike | null,
  business?: ImageSourceLike | null,
  category?: unknown,
): { heroImage: string; gallery: string[] } {
  const gallery = getServiceGalleryImages(service, business, category);
  const seed = buildSeed(service, business, category);

  return {
    heroImage: pickDeterministic(gallery, seed) ?? gallery[0] ?? FALLBACK_IMAGE_SRC,
    gallery,
  };
}

export function getBestServiceImage(
  service?: ImageSourceLike | null,
  business?: ImageSourceLike | null,
  category?: unknown,
): string {
  return getServiceImage(service, business, category);
}

export function getServiceIntentKey(service?: ImageSourceLike | null, category?: unknown): ServiceIntentKey {
  return getIntent(service, undefined, category);
}
