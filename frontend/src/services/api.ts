import axios, { AxiosError, AxiosInstance, AxiosRequestConfig } from 'axios';
import {
  ApiResponse,
  AdminRequest,
  AdminRequestType,
  AuthResponse,
  SupportRequest,
  SupportRequestCategory,
  SupportRequestListResponse,
  SupportRequestPriority,
  SupportRequestResponse,
  SupportRequestStatus,
  SupportRequestUserRole,
  Booking,
  BookingCreatePayload,
  BookingCancelPayload,
  BookingReschedulePayload,
  BookingResponse,
  Category,
  Service,
  ServiceDetailResponse,
  Review,
  User,
  Business,
  PublicBusiness,
  TeamMember,
  TeamMemberCreatePayload,
  TeamMemberUpdatePayload,
  WorkShift,
  WorkShiftCreatePayload,
  WorkShiftUpdatePayload,
  BusinessSegmentsCounts,
  Promotion,
  AvailableSlotsResponse,
  PromotionsNotificationsMeResponse,
  ServiceApprovalsNotificationsMeResponse,
  NotificationsMeResponse,
  UserInterestItem,
  BookingEntityStatus,
} from '../types';

const DEFAULT_API_BASE_URL = 'http://localhost:3001/api';

function normalizeApiBaseUrl(value: unknown): string {
  if (typeof value !== 'string') return DEFAULT_API_BASE_URL;

  const trimmed = value.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return DEFAULT_API_BASE_URL;

  const withProtocol = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed) ? trimmed : `http://${trimmed}`;

  try {
    return new URL(withProtocol).toString().replace(/\/$/, '');
  } catch {
    return DEFAULT_API_BASE_URL;
  }
}

const API_BASE_URL = normalizeApiBaseUrl(process.env.REACT_APP_API_URL);

export interface ApiErrorResponse {
  success?: boolean;
  message?: string;
  error?: string;
  data?: unknown;
}

const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token =
    window.localStorage.getItem('telfresh_auth_token') ||
    window.localStorage.getItem('telfresh_token');
  if (token) {
    const headers = config.headers ?? {};
    config.headers = headers as typeof config.headers;
    if (typeof (config.headers as any)?.set === 'function') {
      (config.headers as any).set('Authorization', `Bearer ${token}`);
    } else {
      (config.headers as any).Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

const getErrorMessage = (error: unknown): string => {
  const fallbackBusinessUpgradeMessage = 'Серверийн тохиргооны алдаа гарлаа. Дахин оролдоно уу.';

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiErrorResponse & { errors?: Array<{ message?: string }> }>;
    const data = axiosError.response?.data;

    const backendErrors = data?.errors;
    if (Array.isArray(backendErrors) && backendErrors.length > 0) {
      const firstMsg = backendErrors[0]?.message;
      const restMsgs = backendErrors
        .slice(1)
        .map((e) => e?.message)
        .filter((m): m is string => typeof m === 'string' && m.trim().length > 0);

      const base = data?.message || 'Request failed';
      const message = [base, firstMsg, ...restMsgs].filter(Boolean).join(': ');
      if (message.includes('No metadata for "SupportRequest" was found')) {
        return fallbackBusinessUpgradeMessage;
      }
      return message;
    }

    const message = data?.message || data?.error || axiosError.message || 'Request failed';
    if (message.includes('No metadata for "SupportRequest" was found')) {
      return fallbackBusinessUpgradeMessage;
    }
    return message;
  }

  if (error instanceof Error) {
    if (error.message.includes('No metadata for "SupportRequest" was found')) {
      return fallbackBusinessUpgradeMessage;
    }
    return error.message;
  }

  return 'Request failed';
};

const unwrapData = <T>(response: { data: ApiResponse<T> }): T => response.data.data;

async function request<T>(config: AxiosRequestConfig): Promise<T> {
  try {
    const response = await api.request<ApiResponse<T>>(config);
    return unwrapData(response);
  } catch (error) {
    const e = new Error(getErrorMessage(error)) as Error & { status?: number };
    if (axios.isAxiosError(error)) {
      e.status = error.response?.status;
    }
    throw e;
  }
}

export const authApi = {
  register: async (name: string, email: string, password: string, role?: string): Promise<AuthResponse['data']> => {
    return request<AuthResponse['data']>({
      method: 'POST',
      url: '/auth/register',
      data: { name, email, password, role },
    });
  },

  login: async (email: string, password: string): Promise<AuthResponse['data']> => {
    return request<AuthResponse['data']>({
      method: 'POST',
      url: '/auth/login',
      data: { email, password },
    });
  },

  logout: async (): Promise<void> => {
    await request<void>({
      method: 'POST',
      url: '/auth/logout',
    });
  },

  forgotPassword: async (email: string): Promise<{ resetToken: string | null; expiresInMinutes: number | null }> => {
    return request<{ resetToken: string | null; expiresInMinutes: number | null }>({
      method: 'POST',
      url: '/auth/forgot-password',
      data: { email },
    });
  },

  resetPassword: async (resetToken: string, newPassword: string, confirmPassword: string): Promise<User> => {
    const payload = await request<{ user: User }>({
      method: 'POST',
      url: '/auth/reset-password',
      data: { resetToken, newPassword, confirmPassword },
    });

    return payload.user;
  },

  googleAuth: async (): Promise<void> => {
    await request<void>({
      method: 'GET',
      url: '/auth/google',
    });
  },

  googleCallback: async (): Promise<void> => {
    await request<void>({
      method: 'GET',
      url: '/auth/google/callback',
    });
  },

  refreshSession: async (): Promise<{ user: User; token: string }> => {
    return request<{ user: User; token: string }>({
      method: 'GET',
      url: '/auth/refresh-session',
    });
  },

  updateProfile: async (profileData: { name?: string; phone?: string; avatar?: string }): Promise<User> => {
    const response = await api.put<ApiResponse<{ user: User }>>('/profile', profileData);
    return response.data.data.user;
  },
};

export const serviceApi = {
  fetchServices: async (): Promise<Service[]> => {
    const payload = await request<{ services: Service[] }>({
      method: 'GET',
      url: '/services',
    });
    return payload.services || [];
  },

  fetchBusinessServices: async (businessId: string): Promise<Service[]> => {
    const payload = await request<{ services: Service[] }>({
      method: 'GET',
      url: '/services',
      params: { businessId },
    });
    return payload.services || [];
  },

  fetchServiceById: async (serviceId: string): Promise<Service> => {
    const payload = await request<ServiceDetailResponse['data']>({
      method: 'GET',
      url: `/services/${serviceId}`,
    });
    return payload.service;
  },

  createService: async (businessId: string, serviceData: Omit<Service, 'id'>): Promise<Service> => {
    const looksLikeUuid = (value: string): boolean =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

    const resolveBackendCategoryId = async (categoryKey: string): Promise<string> => {
      const categories = await categoryApi.fetchCategories();

      const normalized = categoryKey.trim().toLowerCase();

      const hints: Record<string, string[]> = {
        gym: ['sports', 'fitness'],
        spa: ['beauty', 'wellness', 'spa'],
        salon: ['beauty', 'wellness', 'salon'],
        repair: ['repair'],
        'hair-salon': ['beauty', 'wellness', 'hair', 'salon'],
        'nail-salon': ['beauty', 'wellness', 'nail'],
      };

      const targetHints = hints[normalized] ?? [];

      if (targetHints.length > 0) {
        const found = categories.find((c) =>
          targetHints.some((h) => c.name.toLowerCase().includes(h))
        );
        if (found) return found.id;
      }

      // Fallback: try direct substring match
      const foundBySubstring = categories.find((c) =>
        c.name.toLowerCase().includes(normalized)
      );
      if (foundBySubstring) return foundBySubstring.id;

      throw new Error(`Unknown category key: "${categoryKey}" (cannot map to backend category)`);
    };

    const categoryFromData = (serviceData as any).category;
    const categoryIdFromData = (serviceData as any).categoryId;

    const resolvedCategoryId =
      typeof categoryIdFromData === 'string' && looksLikeUuid(categoryIdFromData)
        ? categoryIdFromData
        : typeof categoryFromData === 'string'
          ? looksLikeUuid(categoryFromData)
            ? categoryFromData
            : await resolveBackendCategoryId(categoryFromData)
          : typeof categoryFromData === 'object' && categoryFromData && typeof categoryFromData.id === 'string'
            ? categoryFromData.id
            : (() => {
                throw new Error('Category is required to create a service');
              })();

    const {
      category: _category,
      categoryId: _categoryId,
      location: _location,
      district: _district,
      status: _status,
      ...rest
    } = serviceData as any;

    const payload = {
      ...rest,
      categoryId: resolvedCategoryId,
      // Legacy (backend still supports it via OR filtering)
      locationId: businessId,
      // New explicit link to businesses
      businessId,
    };

    const response = await api.post<ApiResponse<{ service: Service }>>('/services', payload);
    return response.data.data.service;
  },

  updateService: async (serviceId: string, updates: Partial<Service>): Promise<Service> => {
    const response = await api.put<ApiResponse<{ service: Service }>>(`/services/${serviceId}`, updates);
    return response.data.data.service;
  },

  deleteService: async (serviceId: string): Promise<void> => {
    await request<void>({
      method: 'DELETE',
      url: `/services/${serviceId}`,
    });
  },
};

export const bookingApi = {
  createBooking: async (payload: BookingCreatePayload): Promise<Booking> => {
    const response = await api.post<BookingResponse>('/bookings', payload);
    return response.data.data.booking;
  },

  fetchBookingById: async (bookingId: string): Promise<Booking> => {
    const payload = await request<{ booking: Booking }>({
      method: 'GET',
      url: `/bookings/${bookingId}`,
    });
    return payload.booking;
  },

  fetchAvailableSlots: async (serviceId: string, date: string): Promise<AvailableSlotsResponse> => {
    return request<AvailableSlotsResponse>({
      method: 'GET',
      url: `/bookings/slots/${serviceId}`,
      params: { date },
    });
  },

  rescheduleBooking: async (bookingId: string, payload: BookingReschedulePayload): Promise<Booking> => {
    const response = await api.patch<BookingResponse>(`/bookings/${bookingId}/reschedule`, payload);
    return response.data.data.booking;
  },

  cancelBooking: async (bookingId: string, payload?: BookingCancelPayload): Promise<Booking> => {
    const response = await api.put<BookingResponse>(`/bookings/${bookingId}/cancel`, payload ?? {});
    return response.data.data.booking;
  },

  updateBookingStatusForBusinessOwner: async (
    bookingId: string,
    status: BookingEntityStatus
  ): Promise<Booking> => {
    const response = await api.patch<BookingResponse>(`/bookings/${bookingId}/status`, { status });
    return response.data.data.booking;
  },

  fetchUserBookings: async (status?: string): Promise<Booking[]> => {
    const payload = await request<{ bookings: Booking[] }>({
      method: 'GET',
      url: '/bookings',
      params: status ? { status } : undefined,
    });
    return payload.bookings || [];
  },

  fetchServiceBookings: async (serviceId: string, date?: string): Promise<Booking[]> => {
    const payload = await request<{ bookings: Booking[] }>({
      method: 'GET',
      url: `/bookings/service/${serviceId}`,
      params: date ? { date } : undefined,
    });
    return payload.bookings || [];
  },
};


export interface BusinessDetail extends Omit<Business, 'services'> {
  services: Service[];
  serviceCount?: number;
  ratingAvg?: number;
  reviewsCountTotal?: number;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function extractBusinessPayload(payload: unknown): Record<string, unknown> | null {
  if (!isPlainObject(payload)) return null;

  const candidates: unknown[] = [
    payload.business,
    isPlainObject(payload.data) ? payload.data.business : undefined,
    payload.item,
    payload.result,
    payload.payload,
    payload,
  ];

  for (const candidate of candidates) {
    if (isPlainObject(candidate) && typeof candidate.id === 'string') {
      return candidate;
    }
  }

  return null;
}

function isServiceLike(value: unknown): value is Service {
  if (!isPlainObject(value)) return false;

  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.price !== 'undefined' &&
    typeof value.duration !== 'undefined'
  );
}

function normalizeBusinessServices(value: unknown): Service[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isServiceLike);
}

export const businessApi = {
  fetchMyBusinesses: async (): Promise<Business[]> => {
    const payload = await request<{ businesses: Business[] }>({
      method: 'GET',
      url: '/businesses/me',
    });

    return Array.isArray(payload.businesses) ? payload.businesses : [];
  },

  fetchPublicBusinesses: async (): Promise<PublicBusiness[]> => {
    const payload = await request<{ businesses: PublicBusiness[] }>({
      method: 'GET',
      url: '/businesses',
    });

    return Array.isArray(payload.businesses) ? payload.businesses : [];
  },

  fetchPublicBusinessesForMap: async (): Promise<PublicBusiness[]> => {
    const payload = await request<{ businesses?: PublicBusiness[] } | PublicBusiness[]>({
      method: 'GET',
      url: '/businesses/map',
    });

    if (Array.isArray(payload)) return payload;
    return Array.isArray(payload.businesses) ? payload.businesses : [];
  },

  fetchBusinessById: async (businessId: string): Promise<BusinessDetail> => {
    const payload = await request<unknown>({
      method: 'GET',
      url: `/businesses/${businessId}`,
    });

    const record = extractBusinessPayload(payload);

    if (!record) {
      throw new Error('Business not found');
    }

    const services = normalizeBusinessServices(record.services);

    return {
      ...(record as Omit<BusinessDetail, 'services'>),
      services,
      serviceCount: typeof record.serviceCount === 'number' ? record.serviceCount : services.length,
      ratingAvg: typeof record.ratingAvg === 'number' ? record.ratingAvg : undefined,
      reviewsCountTotal:
        typeof record.reviewsCountTotal === 'number' ? record.reviewsCountTotal : 0,
    };
  },
};

export const segmentApi = {
  fetchBusinessSegments: async (businessId: string): Promise<BusinessSegmentsCounts> => {
    const payload = await request<{ segments: BusinessSegmentsCounts }>({
      method: 'GET',
      url: `/businesses/${businessId}/segments`,
    });

    return payload.segments;
  },
};

export const categoryApi = {
  fetchCategories: async (): Promise<Category[]> => {
    const payload = await request<{ categories: Category[] }>({
      method: 'GET',
      url: '/public/categories',
    });
    return payload.categories || [];
  },
};

type MaybeRecord = Record<string, unknown>;

function isRecord(value: unknown): value is MaybeRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

function getNullableString(value: unknown): string | null | undefined {
  if (value === null) return null;
  return getString(value);
}

function getBoolean(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined;
}

function getDateLike(value: unknown): string | Date | undefined {
  return typeof value === 'string' || value instanceof Date ? value : undefined;
}

function normalizeCategory(value: unknown, fallbackId: string): Category {
  const category = isRecord(value) ? value : {};
  const id = getString(category.id) ?? fallbackId;
  const name = getString(category.name) ?? fallbackId;
  const status =
    category.status === 'active' || category.status === 'inactive'
      ? category.status
      : undefined;

  return {
    id,
    name,
    slug: getString(category.slug),
    description: getNullableString(category.description),
    icon: getNullableString(category.icon),
    status,
    isActive: getBoolean(category.isActive),
    createdAt: getDateLike(category.createdAt),
    serviceCount: typeof category.serviceCount === 'number' ? category.serviceCount : undefined,
  };
}

function normalizeUserInterestItem(value: unknown): UserInterestItem | null {
  if (!isRecord(value)) {
    return null;
  }

  const rawCategoryId =
    typeof value.categoryId === 'string' && value.categoryId.trim().length > 0
      ? value.categoryId.trim()
      : typeof value.category === 'object' && value.category !== null && !Array.isArray(value.category) && typeof (value.category as MaybeRecord).id === 'string'
        ? String((value.category as MaybeRecord).id).trim()
        : '';

  if (!rawCategoryId) {
    return null;
  }

  const category = normalizeCategory(value.category, rawCategoryId);
  const categoryName =
    typeof value.categoryName === 'string' && value.categoryName.trim().length > 0
      ? value.categoryName
      : category.name;

  return {
    id:
      typeof value.id === 'string' && value.id.trim().length > 0
        ? value.id
        : rawCategoryId,
    categoryId: rawCategoryId,
    category: {
      ...category,
      name: categoryName,
    },
    createdAt: typeof value.createdAt === 'string' || value.createdAt instanceof Date ? value.createdAt : undefined,
  };
}

function normalizeUserInterestList(value: unknown): UserInterestItem[] {
  if (Array.isArray(value)) {
    return value.map(normalizeUserInterestItem).filter((item): item is UserInterestItem => item !== null);
  }

  if (!isRecord(value)) {
    return [];
  }

  if ('interests' in value) {
    return normalizeUserInterestList(value.interests);
  }

  if ('items' in value) {
    return normalizeUserInterestList(value.items);
  }

  if ('data' in value) {
    return normalizeUserInterestList(value.data);
  }

  if ('categoryId' in value || 'category' in value) {
    const item = normalizeUserInterestItem(value);
    return item ? [item] : [];
  }

  return [];
}

async function requestUserInterests(config: AxiosRequestConfig): Promise<UserInterestItem[]> {
  const payload = await request<unknown>(config);
  return normalizeUserInterestList(payload);
}

export const userApi = {
  getMyInterests: async (): Promise<UserInterestItem[]> => {
    const routes: Array<AxiosRequestConfig> = [
      {
        method: 'GET',
        url: '/users/me/interests',
      },
      {
        method: 'GET',
        url: '/user-interests',
      },
    ];

    for (const route of routes) {
      try {
        const interests = await requestUserInterests(route);
        return Array.isArray(interests) ? interests : [];
      } catch (error) {
        const status = (error as Error & { status?: number }).status;
        if (route.url === '/users/me/interests' && status === 404) {
          continue;
        }

        throw error;
      }
    }

    return [];
  },

  updateMyInterests: async (categoryIds: string[]): Promise<UserInterestItem[]> => {
    const routes: Array<AxiosRequestConfig> = [
      {
        method: 'PUT',
        url: '/users/me/interests',
        data: { categoryIds },
      },
      {
        method: 'POST',
        url: '/user-interests',
        data: { categoryIds },
      },
    ];

    for (const route of routes) {
      try {
        const interests = await requestUserInterests(route);
        return Array.isArray(interests) ? interests : [];
      } catch (error) {
        const status = (error as Error & { status?: number }).status;
        if (route.url === '/users/me/interests' && status === 404) {
          continue;
        }

        if (route.url === '/user-interests' && status === 404) {
          continue;
        }

        throw error;
      }
    }

    return [];
  },
};

export const userActivityApi = {
  fetchUserActivity: async (
    limit: number = 50,
    offset: number = 0,
    options?: { month?: string; from?: string; to?: string }
  ) => {
    const params: Record<string, unknown> = { limit, offset };

    if (options?.month) params.month = options.month;
    if (options?.from) params.from = options.from;
    if (options?.to) params.to = options.to;

    return request<{ activities: unknown[]; total: number }>({
      method: 'GET',
      url: '/user-activity',
      params,
    });
  },

  logUserActivity: async (payload: {
    action: 'view_service' | 'click_category' | 'search' | 'favorite' | 'unfavorite' | 'book' | 'review' | 'share';
    entityType: string;
    entityId: string;
    metadata?: Record<string, unknown>;
  }) => {
    return request<unknown>({
      method: 'POST',
      url: '/user-activity',
      data: payload,
    });
  },
};

export interface RecommendationApiItem {
  id: string;
  serviceId?: string;
  name: string;
  description: string;
  price: number;
  category?: { id?: string; name?: string } | null;
  categoryName?: string;
  categoryId?: string;
  businessName?: string;
  imageUrl?: string | null;
  location?: {
    id?: string;
    name?: string;
    address?: string;
    city?: string;
    latitude?: number | null;
    longitude?: number | null;
  } | null;
  rating?: number;
  score: number;
  scoreMax?: number;
  reason?: string;
  reasons?: string[];
  breakdown?: {
    interest?: number;
    activity?: number;
    location?: number;
    rating?: number;
    trending?: number;
  };
  averageRating?: string;
  reviewCount?: number;
  favoriteCount?: number;
}

export interface RecommendationApiQuery {
  limit?: number;
  location?: string;
  locationText?: string;
  lat?: number;
  lng?: number;
  category?: string;
}

function normalizeRecommendationParams(params: RecommendationApiQuery = {}): Record<string, unknown> {
  const query: Record<string, unknown> = {};

  if (typeof params.limit === 'number' && Number.isFinite(params.limit)) {
    query.limit = params.limit;
  }

  const locationValue =
    typeof params.location === 'string' && params.location.trim().length > 0
      ? params.location.trim()
      : typeof params.locationText === 'string' && params.locationText.trim().length > 0
        ? params.locationText.trim()
        : '';

  if (locationValue.length > 0) {
    query.location = locationValue;
  }

  if (typeof params.lat === 'number' && Number.isFinite(params.lat)) {
    query.lat = params.lat;
  }

  if (typeof params.lng === 'number' && Number.isFinite(params.lng)) {
    query.lng = params.lng;
  }

  if (typeof params.category === 'string' && params.category.trim().length > 0) {
    query.category = params.category.trim();
  }

  return query;
}

export const recommendationApi = {
  getRecommendations: async (params: RecommendationApiQuery = {}): Promise<RecommendationApiItem[]> => {
    const payload = await request<RecommendationApiItem[]>({
      method: 'GET',
      url: '/recommendations',
      params: normalizeRecommendationParams(params),
    });

    return Array.isArray(payload) ? payload : [];
  },

  getRecommendationsByCategory: async (category: string): Promise<Service[]> => {
    const payload = await request<{ recommendations: Service[] } | Service[]>({
      method: 'GET',
      url: `/recommendations/category/${encodeURIComponent(category)}`,
    });

    if (Array.isArray(payload)) return payload;
    return Array.isArray(payload.recommendations) ? payload.recommendations : [];
  },
};

export const reviewApi = {
  addReview: async (payload: { serviceId: string; rating: number; comment?: string }): Promise<Review> => {
    return request<Review>({
      method: 'POST',
      url: '/reviews',
      data: payload,
    });
  },
};

export type FavoriteServiceApiItem = {
  id: string;
  type: 'service';
  serviceId: string;
  service: Service;
  createdAt: string | Date;
};

export type FavoriteBusinessApiItem = {
  id: string;
  type: 'business';
  businessId: string;
  business: {
    id: string;
    ownerId: string;
    name: string;
    description?: string | null;
    category: string;
    address: string;
    city: string;
    phone?: string | null;
    imageUrl?: string | null;
    serviceCount: number;
    ratingAvg?: number;
    reviewsCountTotal: number;
    createdAt?: string | Date;
    updatedAt?: string | Date;
  };
  createdAt: string | Date;
};

export interface FavoriteListResponse {
  favorites: Array<FavoriteServiceApiItem | FavoriteBusinessApiItem>;
  count: number;
  serviceCount: number;
  businessCount: number;
}

export const favoriteApi = {
  fetchMyServiceFavorites: async (): Promise<{ favorites: Service[]; count: number }> => {
    const payload = await request<{ favorites: Service[]; count: number }>({
      method: 'GET',
      url: '/favorites',
    });
    return payload;
  },

  fetchMyFavorites: async (): Promise<FavoriteListResponse> => {
    try {
      const payload = await request<FavoriteListResponse>({
        method: 'GET',
        url: '/favorites/me',
      });

      return {
        favorites: Array.isArray(payload.favorites) ? payload.favorites : [],
        count: typeof payload.count === 'number' ? payload.count : 0,
        serviceCount: typeof payload.serviceCount === 'number' ? payload.serviceCount : 0,
        businessCount: typeof payload.businessCount === 'number' ? payload.businessCount : 0,
      };
    } catch (error) {
      const status = (error as Error & { status?: number }).status;

      if (status !== 404) {
        throw error;
      }

      const legacyPayload = await request<{ favorites: FavoriteServiceApiItem[]; count: number }>({
        method: 'GET',
        url: '/favorites',
      });

      return {
        favorites: Array.isArray(legacyPayload.favorites) ? legacyPayload.favorites : [],
        count: typeof legacyPayload.count === 'number' ? legacyPayload.count : 0,
        serviceCount: Array.isArray(legacyPayload.favorites) ? legacyPayload.favorites.length : 0,
        businessCount: 0,
      };
    }
  },

  addFavorite: async (serviceId: string): Promise<void> => {
    await request<unknown>({
      method: 'POST',
      url: '/favorites',
      data: { serviceId },
    });
  },

  removeFavorite: async (serviceId: string): Promise<void> => {
    await request<unknown>({
      method: 'DELETE',
      url: `/favorites/${serviceId}`,
    });
  },

  addBusinessFavorite: async (businessId: string): Promise<void> => {
    await request<unknown>({
      method: 'POST',
      url: `/favorites/business/${businessId}`,
    });
  },

  removeBusinessFavorite: async (businessId: string): Promise<void> => {
    await request<unknown>({
      method: 'DELETE',
      url: `/favorites/business/${businessId}`,
    });
  },

  checkFavorite: async (serviceId: string): Promise<boolean> => {
    const payload = await request<{ isFavorited: boolean; serviceId: string }>({
      method: 'GET',
      url: `/favorites/check/${serviceId}`,
    });
    return payload.isFavorited;
  },

  checkBusinessFavorite: async (businessId: string): Promise<boolean> => {
    const payload = await request<{ isFavorited: boolean; businessId: string }>({
      method: 'GET',
      url: `/favorites/business/${businessId}/check`,
    });
    return payload.isFavorited;
  },
};

export const supportRequestApi = {
  submitRequest: async (payload: {
    requestType?: 'support' | 'business_upgrade';
    category: SupportRequestCategory;
    message: string;
    subject?: string | null;
    priority?: SupportRequestPriority;
    businessName?: string;
    businessCategory?: string;
    suggestedCategory?: string;
    phone?: string;
    businessEmail?: string;
    address?: string;
    description?: string;
  }): Promise<SupportRequest> => {
    if (payload.requestType === 'business_upgrade') {
      return supportRequestApi.createBusinessUpgradeRequest({
        businessName: payload.businessName ?? '',
        businessCategory: payload.businessCategory ?? '',
        suggestedCategory: payload.suggestedCategory ?? '',
        phone: payload.phone ?? '',
        businessEmail: payload.businessEmail ?? '',
        address: payload.address ?? '',
        description: payload.description ?? '',
        message: payload.message,
        priority: payload.priority,
      });
    }

    const response = await api.post<ApiResponse<SupportRequest>>('/support/requests', payload);
    return response.data.data;
  },

  createBusinessUpgradeRequest: async (payload: {
    businessName: string;
    businessCategory: string;
    suggestedCategory?: string;
    phone: string;
    businessEmail: string;
    address: string;
    description: string;
    message: string;
    priority?: SupportRequestPriority;
  }): Promise<SupportRequest> => {
    return request<SupportRequest>({
      method: 'POST',
      url: '/support/requests/business-upgrade',
      data: {
        requestType: 'business_upgrade',
        category: 'business',
        subject: 'Бизнес эрхлэгч болох хүсэлт',
        ...payload,
      },
    });
  },

  fetchMyRequests: async (): Promise<SupportRequest[]> => {
    const payload = await request<SupportRequestListResponse>({
      method: 'GET',
      url: '/support/my-requests',
    });

    return Array.isArray(payload.requests) ? payload.requests : [];
  },

  fetchMyRequestById: async (id: string): Promise<SupportRequest> => {
    const payload = await request<SupportRequestResponse>({
      method: 'GET',
      url: `/support/requests/${id}`,
    });

    return payload.request;
  },

  markMyRequestRead: async (id: string): Promise<SupportRequest> => {
    const payload = await request<SupportRequestResponse>({
      method: 'PATCH',
      url: `/support/requests/${id}/read`,
    });

    return payload.request;
  },

  fetchAdminRequests: async (filters?: {
    status?: SupportRequestStatus | 'all';
    category?: SupportRequestCategory | 'all';
    role?: SupportRequestUserRole | 'all';
    search?: string;
    unread?: boolean;
  }): Promise<SupportRequest[]> => {
    const query = new URLSearchParams();

    if (filters?.status && filters.status !== 'all') query.set('status', filters.status);
    if (filters?.category && filters.category !== 'all') query.set('category', filters.category);
    if (filters?.role && filters.role !== 'all') query.set('role', filters.role);
    if (filters?.search) query.set('search', filters.search);
    if (filters?.unread) query.set('unread', 'true');

    const url = query.toString() ? `/admin/support/requests?${query.toString()}` : '/admin/support/requests';
    const payload = await request<SupportRequestListResponse>({
      method: 'GET',
      url,
    });

    return Array.isArray(payload.requests) ? payload.requests : [];
  },

  fetchAdminRequestById: async (id: string): Promise<SupportRequest> => {
    const payload = await request<SupportRequestResponse>({
      method: 'GET',
      url: `/admin/support/requests/${id}`,
    });

    return payload.request;
  },

  replyToAdminRequest: async (id: string, payloadBody: { reply: string; status?: SupportRequestStatus }): Promise<SupportRequest> => {
    const payload = await request<SupportRequestResponse>({
      method: 'PATCH',
      url: `/admin/support/requests/${id}/reply`,
      data: payloadBody,
    });

    return payload.request;
  },

  approveBusinessUpgradeRequest: async (id: string, adminReply?: string): Promise<SupportRequest> => {
    const payload = await request<SupportRequestResponse>({
      method: 'PATCH',
      url: `/admin/support/requests/${id}/approve`,
      data: adminReply ? { adminReply } : {},
    });

    return payload.request;
  },

  rejectBusinessUpgradeRequest: async (id: string, adminReply?: string): Promise<SupportRequest> => {
    const payload = await request<SupportRequestResponse>({
      method: 'PATCH',
      url: `/admin/support/requests/${id}/reject`,
      data: adminReply ? { adminReply } : {},
    });

    return payload.request;
  },

  updateAdminRequestStatus: async (id: string, status: SupportRequestStatus): Promise<SupportRequest> => {
    const payload = await request<SupportRequestResponse>({
      method: 'PATCH',
      url: `/admin/support/requests/${id}/status`,
      data: { status },
    });

    return payload.request;
  },

  markAdminRequestRead: async (id: string): Promise<SupportRequest> => {
    const payload = await request<SupportRequestResponse>({
      method: 'PATCH',
      url: `/admin/support/requests/${id}/read`,
    });

    return payload.request;
  },

  deleteAdminRequest: async (id: string): Promise<void> => {
    await request<void>({
      method: 'DELETE',
      url: `/admin/support/requests/${id}`,
    });
  },
};

// Legacy admin-request API kept for backward compatibility with become_businessman flow.
export const adminRequestsApi = {
  submitRequest: async (type: AdminRequestType, message: string): Promise<AdminRequest> => {
    const payload = await request<{ request: AdminRequest }>({
      method: 'POST',
      url: '/admin-requests',
      data: { type, message },
    });

    return payload.request;
  },

  fetchMyRequests: async (): Promise<AdminRequest[]> => {
    const payload = await request<{ requests: AdminRequest[] }>({
      method: 'GET',
      url: '/me/admin-requests',
    });

    return Array.isArray(payload.requests) ? payload.requests : [];
  },
};

const formatDateOnly = (value: string | Date): string => {
  if (typeof value === 'string') return value;
  return value.toISOString().slice(0, 10);
};

export const teamApi = {
  getMyTeam: async (businessId?: string): Promise<TeamMember[]> => {
    const payload = await request<{ team: TeamMember[] }>({
      method: 'GET',
      url: businessId ? '/team/my-business' : '/team/my-business',
      params: businessId ? { businessId } : undefined,
    });

    return Array.isArray(payload.team) ? payload.team : [];
  },

  fetchTeamMembers: async (businessId: string): Promise<TeamMember[]> => {
    return teamApi.getMyTeam(businessId);
  },

  createMember: async (data: TeamMemberCreatePayload): Promise<TeamMember> => {
    const payload = await request<{ teamMember: TeamMember }>({
      method: 'POST',
      url: '/team',
      data,
    });

    return payload.teamMember;
  },

  createTeamMember: async (data: TeamMemberCreatePayload): Promise<TeamMember> => {
    return teamApi.createMember(data);
  },

  updateMember: async (id: string, updates: TeamMemberUpdatePayload): Promise<TeamMember> => {
    const payload = await request<{ teamMember: TeamMember }>({
      method: 'PUT',
      url: `/team/${id}`,
      data: updates,
    });

    return payload.teamMember;
  },

  updateTeamMember: async (id: string, updates: TeamMemberUpdatePayload): Promise<TeamMember> => {
    return teamApi.updateMember(id, updates);
  },

  deleteMember: async (id: string): Promise<void> => {
    await request<void>({
      method: 'DELETE',
      url: `/team/${id}`,
    });
  },

  deleteTeamMember: async (id: string): Promise<void> => {
    return teamApi.deleteMember(id);
  },
};

export const shiftsApi = {
  getMyShifts: async (businessId?: string): Promise<WorkShift[]> => {
    const payload = await request<{ shifts: WorkShift[] }>({
      method: 'GET',
      url: businessId ? '/shifts/my-business' : '/shifts/my-business',
      params: businessId ? { businessId } : undefined,
    });

    return Array.isArray(payload.shifts) ? payload.shifts : [];
  },

  fetchShiftsForWeek: async (businessId: string, weekStartDate: string | Date): Promise<WorkShift[]> => {
    const payload = await request<{ shifts: WorkShift[] }>({
      method: 'GET',
      url: '/shifts/my-business',
      params: { businessId, date: formatDateOnly(weekStartDate) },
    });

    return Array.isArray(payload.shifts) ? payload.shifts : [];
  },

  createShift: async (data: WorkShiftCreatePayload): Promise<WorkShift> => {
    const payload = await request<{ shift: WorkShift }>({
      method: 'POST',
      url: '/shifts',
      data,
    });

    return payload.shift;
  },

  updateShift: async (id: string, updates: WorkShiftUpdatePayload): Promise<WorkShift> => {
    const payload = await request<{ shift: WorkShift }>({
      method: 'PUT',
      url: `/shifts/${id}`,
      data: updates,
    });

    return payload.shift;
  },

  deleteShift: async (id: string): Promise<void> => {
    await request<void>({
      method: 'DELETE',
      url: `/shifts/${id}`,
    });
  },
};

export const followingApi = {
  followBusiness: async (businessId: string): Promise<void> => {
    await request<void>({
      method: 'POST',
      url: `/businesses/${businessId}/follow`,
    });
  },

  unfollowBusiness: async (businessId: string): Promise<void> => {
    await request<void>({
      method: 'DELETE',
      url: `/businesses/${businessId}/follow`,
    });
  },

  checkFollowing: async (businessId: string): Promise<boolean> => {
    const payload = await request<{ isFollowing: boolean; businessId: string }>({
      method: 'GET',
      url: `/businesses/${businessId}/follow/check`,
    });

    return payload.isFollowing;
  },
};

type PromotionUpsertInput = {
  businessId?: string;
  serviceId?: string | null;
  title: string;
  description: string;
  imageUrl?: string | null;
  redirectUrl?: string | null;
  targetUrl?: string | null;
  discountPercent?: number | null;
  budget?: number | string | null;
  startDate?: string | Date | null;
  endDate?: string | Date | null;
  validUntil: string | Date;
  targetSegments?: Promotion['targetSegments'];
  status?: Promotion['status'];
  createdByRole?: string | null;
};

type PromotionQuery = {
  q?: string;
  status?: Promotion['status'] | 'all';
  businessId?: string;
};

function normalizePromotionSegments(segments?: Promotion['targetSegments']): Promotion['targetSegments'] {
  const allowed: Promotion['targetSegments'][number][] = ['all', 'new', 'loyal', 'lapsed'];
  const safe = Array.isArray(segments) ? segments.map((segment) => String(segment) as Promotion['targetSegments'][number]) : [];
  const filtered = safe.filter((segment) => allowed.includes(segment));
  return filtered.length > 0 ? filtered : ['all'];
}

function buildPromotionPayload(input: PromotionUpsertInput): Record<string, unknown> {
  return {
    businessId: input.businessId,
    serviceId: input.serviceId ?? null,
    title: input.title,
    description: input.description,
    imageUrl: input.imageUrl ?? null,
    redirectUrl: input.redirectUrl ?? null,
    targetUrl: input.targetUrl ?? null,
    discountPercent: input.discountPercent ?? null,
    budget: input.budget ?? null,
    startDate: input.startDate ?? null,
    endDate: input.endDate ?? null,
    validUntil: input.validUntil,
    targetSegments: normalizePromotionSegments(input.targetSegments),
    status: input.status ?? 'pending',
    createdByRole: input.createdByRole ?? null,
  };
}

export const promotionApi = {
  getMyPromotions: async (): Promise<Promotion[]> => {
    const payload = await request<{ promotions: Promotion[] }>({
      method: 'GET',
      url: '/promotions/my',
    });

    return payload.promotions || [];
  },

  createPromotion: async (
    businessIdOrInput: string | PromotionUpsertInput,
    maybeInput?: PromotionUpsertInput
  ): Promise<Promotion> => {
    const input =
      typeof businessIdOrInput === 'string'
        ? { ...(maybeInput ?? ({} as PromotionUpsertInput)), businessId: businessIdOrInput }
        : businessIdOrInput;

    if (!input.businessId) {
      throw new Error('businessId is required');
    }

    const payload = await request<{ promotion: Promotion }>({
      method: 'POST',
      url: '/promotions',
      data: buildPromotionPayload(input),
    });

    return payload.promotion;
  },

  listBusinessPromotions: async (businessId: string): Promise<Promotion[]> => {
    const payload = await request<{ promotions: Promotion[] }>({
      method: 'GET',
      url: `/businesses/${businessId}/promotions`,
    });

    return payload.promotions || [];
  },

  fetchPublicBusinessPromotions: async (businessId: string): Promise<Promotion[]> => {
    const payload = await request<{ promotions: Promotion[] }>({
      method: 'GET',
      url: `/businesses/${businessId}/promotions/public`,
    });

    return payload.promotions || [];
  },

  updatePromotion: async (
    businessIdOrPromotionId: string,
    promotionIdOrInput: string | PromotionUpsertInput,
    maybeInput?: PromotionUpsertInput
  ): Promise<Promotion> => {
    const isLegacySignature = typeof promotionIdOrInput === 'string';

    const promotionId = isLegacySignature ? promotionIdOrInput : businessIdOrPromotionId;
    const input = isLegacySignature
      ? (maybeInput ?? ({} as PromotionUpsertInput))
      : (promotionIdOrInput as PromotionUpsertInput);

    const payload = await request<{ promotion: Promotion }>({
      method: 'PUT',
      url: isLegacySignature
        ? `/businesses/${businessIdOrPromotionId}/promotions/${promotionId}`
        : `/promotions/${promotionId}`,
      data: buildPromotionPayload({
        ...input,
        businessId: input.businessId ?? (isLegacySignature ? businessIdOrPromotionId : input.businessId),
      }),
    });

    return payload.promotion;
  },

  deletePromotion: async (businessIdOrPromotionId: string, maybePromotionId?: string): Promise<void> => {
    const isLegacySignature = typeof maybePromotionId === 'string';

    await request<void>({
      method: 'DELETE',
      url: isLegacySignature
        ? `/businesses/${businessIdOrPromotionId}/promotions/${maybePromotionId}`
        : `/promotions/${businessIdOrPromotionId}`,
    });
  },

  getAdminPromotions: async (query?: PromotionQuery): Promise<Promotion[]> => {
    const params = new URLSearchParams();

    if (query?.q) params.set('q', query.q);
    if (query?.status && query.status !== 'all') params.set('status', query.status);
    if (query?.businessId) params.set('businessId', query.businessId);

    const payload = await request<{ promotions: Promotion[] }>({
      method: 'GET',
      url: params.toString() ? `/admin/promotions?${params.toString()}` : '/admin/promotions',
    });

    return payload.promotions || [];
  },

  adminCreatePromotion: async (input: PromotionUpsertInput): Promise<Promotion> => {
    const payload = await request<{ promotion: Promotion }>({
      method: 'POST',
      url: '/admin/promotions',
      data: buildPromotionPayload(input),
    });

    return payload.promotion;
  },

  adminUpdatePromotion: async (promotionId: string, input: PromotionUpsertInput): Promise<Promotion> => {
    const payload = await request<{ promotion: Promotion }>({
      method: 'PUT',
      url: `/admin/promotions/${promotionId}`,
      data: buildPromotionPayload(input),
    });

    return payload.promotion;
  },

  approvePromotion: async (promotionId: string): Promise<Promotion> => {
    const payload = await request<{ promotion: Promotion }>({
      method: 'PATCH',
      url: `/admin/promotions/${promotionId}/approve`,
    });

    return payload.promotion;
  },

  rejectPromotion: async (promotionId: string, reason?: string): Promise<Promotion> => {
    const payload = await request<{ promotion: Promotion }>({
      method: 'PATCH',
      url: `/admin/promotions/${promotionId}/reject`,
      data: reason ? { reason } : {},
    });

    return payload.promotion;
  },

  adminDeletePromotion: async (promotionId: string): Promise<void> => {
    await request<void>({
      method: 'DELETE',
      url: `/admin/promotions/${promotionId}`,
    });
  },
};

export const notificationApi = {
  getMyNotifications: async (): Promise<NotificationsMeResponse> => {
    return request<NotificationsMeResponse>({
      method: 'GET',
      url: '/notifications/me',
    });
  },

  getUnreadCount: async (): Promise<number> => {
    const payload = await request<{ unreadCount: number }>({
      method: 'GET',
      url: '/notifications/unread-count',
    });

    return typeof payload.unreadCount === 'number' ? payload.unreadCount : 0;
  },

  fetchNotificationsMe: async (): Promise<NotificationsMeResponse> => {
    return notificationApi.getMyNotifications();
  },

  markAsRead: async (notificationId: string): Promise<void> => {
    await request<{ notificationId: string; affected: number }>({
      method: 'PATCH',
      url: `/notifications/${notificationId}/read`,
    });
  },

  markNotificationAsRead: async (notificationId: string): Promise<void> => {
    await notificationApi.markAsRead(notificationId);
  },

  markAllAsRead: async (): Promise<number> => {
    const payload = await request<{ affected: number }>({
      method: 'PATCH',
      url: '/notifications/read-all',
    });

    return payload.affected;
  },

  markAllNotificationsAsRead: async (): Promise<number> => {
    return notificationApi.markAllAsRead();
  },

  fetchPromotionNotificationsMe: async (): Promise<PromotionsNotificationsMeResponse> => {
    return request<PromotionsNotificationsMeResponse>({
      method: 'GET',
      url: '/notifications/promotions/me',
    });
  },

  markPromotionNotificationAsRead: async (notificationId: string): Promise<void> => {
    await request<{ notificationId: string }>({
      method: 'PUT',
      url: `/notifications/promotions/${notificationId}/read`,
    });
  },

  markAllPromotionNotificationsAsRead: async (): Promise<number> => {
    const payload = await request<{ affected: number }>({
      method: 'PUT',
      url: '/notifications/promotions/read-all',
    });

    return payload.affected;
  },

  fetchServiceApprovalNotificationsMe: async (): Promise<ServiceApprovalsNotificationsMeResponse> => {
    return request<ServiceApprovalsNotificationsMeResponse>({
      method: 'GET',
      url: '/notifications/services/me',
    });
  },

  markServiceApprovalNotificationAsRead: async (notificationId: string): Promise<void> => {
    await request<{ notificationId: string }>({
      method: 'PUT',
      url: `/notifications/services/${notificationId}/read`,
    });
  },

  markAllServiceApprovalNotificationsAsRead: async (): Promise<number> => {
    const payload = await request<{ affected: number }>({
      method: 'PUT',
      url: '/notifications/services/read-all',
    });

    return payload.affected;
  },
};

export default api;
