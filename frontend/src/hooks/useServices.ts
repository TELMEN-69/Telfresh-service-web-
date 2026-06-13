import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { serviceApi } from '../services/api';
import { Service } from '../types';
import { fallbackServices } from '../data/fallbackServices';

// Query keys for cache management
export const serviceKeys = {
  all: ['services'] as const,
  lists: () => [...serviceKeys.all, 'list'] as const,
  list: (filters?: Record<string, any>) => [...serviceKeys.lists(), { ...filters }] as const,
  details: () => [...serviceKeys.all, 'detail'] as const,
  detail: (id: string) => [...serviceKeys.details(), id] as const,
  byBusiness: (businessId: string) => [...serviceKeys.all, 'business', businessId] as const,
};

const MIN_PRICE = 50000;
const MAX_PRICE = 1000000;

const clampPrice = (value: unknown): number | undefined => {
  const numericValue =
    typeof value === 'number'
      ? value
      : typeof value === 'string'
        ? Number(value)
        : undefined;

  if (!Number.isFinite(numericValue)) return undefined;
  return Math.min(MAX_PRICE, Math.max(MIN_PRICE, numericValue));
};

const normalizePackage = (packageItem: any) => ({
  ...packageItem,
  price: clampPrice(packageItem?.price) ?? MIN_PRICE,
});

  // Normalize service data
  const normalizeService = (service: any): Service => {
    const location = service?.location as
      | { latitude?: unknown; longitude?: unknown; lat?: unknown; lng?: unknown }
      | undefined;

    const lat =
      typeof service?.lat === 'number'
        ? service.lat
        : typeof service?.lat === 'string'
          ? Number.isFinite(Number(service.lat))
            ? Number(service.lat)
            : undefined
          : typeof location?.latitude === 'number'
            ? location.latitude
            : typeof location?.latitude === 'string'
              ? Number.isFinite(Number(location.latitude))
                ? Number(location.latitude)
                : undefined
              : typeof location?.lat === 'number'
                ? location.lat
                : typeof location?.lat === 'string'
                  ? Number.isFinite(Number(location.lat))
                    ? Number(location.lat)
                    : undefined
                  : undefined;

    const lng =
      typeof service?.lng === 'number'
        ? service.lng
        : typeof service?.lng === 'string'
          ? Number.isFinite(Number(service.lng))
            ? Number(service.lng)
            : undefined
          : typeof location?.longitude === 'number'
            ? location.longitude
            : typeof location?.longitude === 'string'
              ? Number.isFinite(Number(location.longitude))
                ? Number(location.longitude)
                : undefined
              : typeof location?.lng === 'number'
                ? location.lng
                : typeof location?.lng === 'string'
                  ? Number.isFinite(Number(location.lng))
                    ? Number(location.lng)
                    : undefined
                  : undefined;

    const price = clampPrice(service?.price);

    const duration =
      typeof service?.duration === 'number'
        ? service.duration
        : typeof service?.duration === 'string'
          ? Number(service.duration)
          : service?.duration;

    return {
      ...service,
      category: service.category || service.categoryId || service.categoryName,
      categoryId: service.categoryId || service.category,
      businessId: service.businessId || service.locationId || service.id,
      locationId: service.locationId || service.businessId,
      lat,
      lng,
      price: price ?? MIN_PRICE,
      duration,
      image: service.image || service.thumbnail,
      thumbnail: service.thumbnail || service.thumbnail,
      amenities: Array.isArray(service.amenities) ? service.amenities : [],
      photos: Array.isArray(service.photos) ? service.photos : service.image ? [service.image] : undefined,
      packages: Array.isArray(service.packages) ? service.packages.map(normalizePackage) : [],
    };
  };

const isServiceValid = (service: any): service is Service => {
  return (
    service &&
    typeof service.id === 'string' &&
    typeof service.price === 'number' &&
    typeof service.duration === 'number'
  );
};

/**
 * Fetch all services
 */
export const useServices = () => {
  const queryClient = useQueryClient();
  const queryKey = serviceKeys.lists();
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handler = () => {
      queryClient.invalidateQueries({ queryKey });
    };

    window.addEventListener('telfresh_services_updated', handler);
    return () => window.removeEventListener('telfresh_services_updated', handler);
  }, [queryClient, queryKey]);

  const query = useQuery({
    queryKey,
    queryFn: async () => {
      try {
        const services = await serviceApi.fetchServices();
        setFetchError(null);
        return services.map(normalizeService).filter(isServiceValid);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Үйлчилгээний мэдээлэл ачааллах үед алдаа гарлаа.';
        console.warn('Service fetch failed, using fallback services:', error);
        setFetchError(message);
        return fallbackServices;
      }
    },
    retry: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes (formerly cacheTime)
  });

  return { ...query, fetchError };
};

/**
 * Fetch services by business ID
 */
export const useBusinessServices = (businessId: string | undefined) => {
  return useQuery({
    queryKey: businessId ? serviceKeys.byBusiness(businessId) : serviceKeys.lists(),
    queryFn: async () => {
      if (!businessId) return [];
      const services = await serviceApi.fetchBusinessServices(businessId);
      return services.map((s) => ({ ...normalizeService(s), businessId })).filter(isServiceValid);
    },
    enabled: !!businessId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};

/**
 * Fetch a single service by ID
 */
export const useServiceDetail = (serviceId: string | undefined) => {
  return useQuery({
    queryKey: serviceId ? serviceKeys.detail(serviceId) : serviceKeys.details(),
    queryFn: async () => {
      if (!serviceId) return null;
      const service = await serviceApi.fetchServiceById(serviceId);
      const normalized = normalizeService(service);
      if (!isServiceValid(normalized)) {
        throw new Error('Invalid service data');
      }
      return normalized;
    },
    enabled: !!serviceId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};

/**
 * Create a new service mutation
 */
export const useCreateService = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ businessId, service }: { businessId: string; service: Omit<Service, 'id'> }) =>
      serviceApi.createService(businessId, service),
    onSuccess: (newService, { businessId }) => {
      // Invalidate the services lists to trigger a refresh
      queryClient.invalidateQueries({ queryKey: serviceKeys.lists() });
      queryClient.invalidateQueries({ queryKey: serviceKeys.byBusiness(businessId) });
    },
  });
};

/**
 * Update a service mutation
 */
export const useUpdateService = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ serviceId, updates }: { serviceId: string; updates: Partial<Service> }) =>
      serviceApi.updateService(serviceId, updates),
    onSuccess: (updatedService) => {
      // Update the cache for this specific service
      queryClient.setQueryData(serviceKeys.detail(updatedService.id), normalizeService(updatedService));
      // Invalidate lists to trigger refresh
      queryClient.invalidateQueries({ queryKey: serviceKeys.lists() });
    },
  });
};

/**
 * Delete a service mutation
 */
export const useDeleteService = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (serviceId: string) => serviceApi.deleteService(serviceId),
    onSuccess: () => {
      // Invalidate all service queries
      queryClient.invalidateQueries({ queryKey: serviceKeys.all });
    },
  });
};
