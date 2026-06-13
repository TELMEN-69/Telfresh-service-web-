import { recommendationApi, type RecommendationApiItem, type RecommendationApiQuery } from './api';
import { Service } from '../types';

export interface Recommendation {
  id: string;
  serviceId: string;
  name: string;
  description: string;
  price: number;
  category: { id: string; name: string };
  categoryName: string;
  businessName: string;
  imageUrl: string | null;
  location: { latitude: number; longitude: number; address?: string };
  rating: number;
  score: number;
  scoreMax?: number;
  reason: string;
  breakdown: {
    interest: number;
    activity: number;
    location: number;
    rating: number;
    trending: number;
  };
  reasons: string[];
  averageRating: string;
  reviewCount: number;
  favoriteCount: number;
}

function toNumber(value: unknown, fallback: number = 0): number {
  const parsed = typeof value === 'number' ? value : Number.parseFloat(String(value));
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeCategory(item: RecommendationApiItem): { id: string; name: string } {
  const rawCategory = item.category;
  const fallbackId = item.categoryId || item.serviceId || item.id;
  const fallbackName = item.categoryName || 'Үйлчилгээ';

  return {
    id: String(rawCategory?.id ?? fallbackId ?? ''),
    name: String(rawCategory?.name ?? fallbackName),
  };
}

function normalizeLocation(item: RecommendationApiItem): { latitude: number; longitude: number; address?: string } {
  const location = item.location;
  const latitude = toNumber(location?.latitude, 0);
  const longitude = toNumber(location?.longitude, 0);

  return {
    latitude,
    longitude,
    address: location?.address || location?.name || location?.city || item.businessName || undefined,
  };
}

function normalizeBreakdown(item: RecommendationApiItem): Recommendation['breakdown'] {
  const breakdown = item.breakdown ?? {};
  return {
    interest: toNumber(breakdown.interest, 0),
    activity: toNumber(breakdown.activity, 0),
    location: toNumber(breakdown.location, 0),
    rating: toNumber(breakdown.rating, 0),
    trending: toNumber(breakdown.trending, 0),
  };
}

function normalizeReasons(item: RecommendationApiItem): string[] {
  if (Array.isArray(item.reasons) && item.reasons.length > 0) {
    return item.reasons.map((reason) => String(reason));
  }
  if (typeof item.reason === 'string' && item.reason.trim().length > 0) {
    return [item.reason.trim()];
  }
  return [];
}

function mapRecommendation(item: RecommendationApiItem): Recommendation {
  const category = normalizeCategory(item);
  const location = normalizeLocation(item);
  const reasons = normalizeReasons(item);
  const scoreMax = typeof item.scoreMax === 'number' && Number.isFinite(item.scoreMax) ? item.scoreMax : undefined;
  const reason = typeof item.reason === 'string' && item.reason.trim().length > 0 ? item.reason.trim() : reasons[0] || 'Танд тохирсон үйлчилгээ';

  return {
    id: String(item.id),
    serviceId: String(item.serviceId ?? item.id),
    name: String(item.name ?? 'Үйлчилгээ'),
    description: String(item.description ?? ''),
    price: toNumber(item.price, 0),
    category,
    categoryName: String(item.categoryName ?? category.name),
    businessName: String(item.businessName ?? category.name),
    imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : null,
    location,
    rating: toNumber(item.rating ?? item.averageRating, 0),
    score: toNumber(item.score, 0),
    scoreMax,
    reason,
    breakdown: normalizeBreakdown(item),
    reasons,
    averageRating: typeof item.averageRating === 'string' ? item.averageRating : toNumber(item.averageRating, 0).toFixed(1),
    reviewCount: toNumber(item.reviewCount, 0),
    favoriteCount: toNumber(item.favoriteCount, 0),
  };
}

export async function getRecommendations(
  limitOrParams: number | RecommendationApiQuery = 6,
  latitude?: number,
  longitude?: number
): Promise<Recommendation[]> {
  const params: RecommendationApiQuery =
    typeof limitOrParams === 'number'
      ? {
          limit: limitOrParams,
          ...(latitude !== undefined ? { lat: latitude } : {}),
          ...(longitude !== undefined ? { lng: longitude } : {}),
        }
      : limitOrParams;

  const payload = await recommendationApi.getRecommendations(params);
  return Array.isArray(payload) ? payload.map(mapRecommendation) : [];
}

export async function getRecommendationsByCategory(category: string): Promise<Service[]> {
  const data = await recommendationApi.getRecommendationsByCategory(category);
  return Array.isArray(data) ? data : [];
}
