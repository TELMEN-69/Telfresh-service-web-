import api, { promotionApi } from './api';
import {
  AdminAdvertisement,
  AdminDashboardResponse,
  AdminServicePlace,
  AdminSetting,
  Category,
  Promotion,
  User,
} from '../types';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('telfresh_auth_token') || window.localStorage.getItem('telfresh_token');
}

function authHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function mapPromotionToAdminAdvertisement(promotion: Promotion): AdminAdvertisement {
  return {
    id: promotion.id,
    title: promotion.title,
    description: promotion.description,
    imageUrl: promotion.imageUrl ?? null,
    targetUrl: promotion.targetLink ?? promotion.targetUrl ?? null,
    status: promotion.status as AdminAdvertisement['status'],
    viewsCount: promotion.views ?? promotion.reachCount ?? 0,
    createdBy: promotion.createdBy ?? promotion.ownerId ?? null,
    createdAt: promotion.createdAt ?? new Date(),
    updatedAt: promotion.updatedAt ?? new Date(),
  };
}

function buildPromotionInput(payload: Pick<AdminAdvertisement, 'title' | 'description' | 'imageUrl' | 'targetUrl' | 'status' | 'viewsCount'> & { businessId: string }) {
  const validUntil = new Date();
  validUntil.setFullYear(validUntil.getFullYear() + 1);

  return {
    businessId: payload.businessId,
    title: payload.title,
    description: payload.description,
    imageUrl: payload.imageUrl ?? null,
    redirectUrl: payload.targetUrl ?? null,
    targetUrl: payload.targetUrl ?? null,
    status: payload.status,
    budget: null,
    discountPercent: null,
    startDate: null,
    endDate: null,
    validUntil,
    targetSegments: ['all'] as Promotion['targetSegments'],
    createdByRole: 'admin' as const,
  };
}

type AdminUser = User & {
  isActive?: boolean;
  bookingsCount?: number;
  reviewsCount?: number;
  businessesCount?: number;
};

export type AdminCategory = Category & {
  serviceCount?: number;
  createdAt?: string | Date;
};

export const adminApi = {
  fetchDashboard: async (): Promise<AdminDashboardResponse> => {
    const response = await api.get<{ success: boolean; data: AdminDashboardResponse }>('/admin/dashboard', {
      headers: authHeaders(),
    });
    return response.data.data;
  },

  fetchReports: async (params?: { days?: number; from?: string; to?: string }): Promise<AdminDashboardResponse> => {
    const query = new URLSearchParams();

    if (typeof params?.days === 'number') {
      query.set('days', String(params.days));
    }

    if (params?.from) {
      query.set('from', params.from);
    }

    if (params?.to) {
      query.set('to', params.to);
    }

    const url = query.toString() ? `/admin/reports?${query.toString()}` : '/admin/reports';
    const response = await api.get<{ success: boolean; data: AdminDashboardResponse }>(url, {
      headers: authHeaders(),
    });
    return response.data.data;
  },

  fetchServicePlaces: async (): Promise<AdminServicePlace[]> => {
    const response = await api.get<{ success: boolean; data: { servicePlaces: AdminServicePlace[] } }>(
      '/admin/service-places',
      { headers: authHeaders() }
    );
    return response.data.data.servicePlaces || [];
  },

  fetchCategories: async (): Promise<AdminCategory[]> => {
    const response = await api.get<{ success: boolean; data: { categories: AdminCategory[] } }>(
      '/admin/categories',
      { headers: authHeaders() }
    );
    return response.data.data.categories || [];
  },

  createCategory: async (
    payload: {
      name: string;
      description?: string | null;
      icon?: string | null;
      slug?: string | null;
      status?: 'active' | 'inactive';
      isActive?: boolean;
    }
  ): Promise<AdminCategory> => {
    const response = await api.post<{ success: boolean; data: { category: AdminCategory } }>(
      '/admin/categories',
      payload,
      { headers: authHeaders() }
    );
    return response.data.data.category;
  },

  updateCategory: async (
    id: string,
    payload: {
      name: string;
      description?: string | null;
      icon?: string | null;
      slug?: string | null;
      status?: 'active' | 'inactive';
      isActive?: boolean;
    }
  ): Promise<AdminCategory> => {
    const response = await api.put<{ success: boolean; data: { category: AdminCategory } }>(
      `/admin/categories/${id}`,
      payload,
      { headers: authHeaders() }
    );
    return response.data.data.category;
  },

  deleteCategory: async (id: string): Promise<void> => {
    await api.delete(`/admin/categories/${id}`, { headers: authHeaders() });
  },

  createServicePlace: async (payload: Partial<AdminServicePlace> & {
    name: string;
    address: string;
    city: string;
  }): Promise<AdminServicePlace> => {
    const response = await api.post<{ success: boolean; data: { servicePlace: AdminServicePlace } }>(
      '/admin/service-places',
      payload,
      { headers: authHeaders() }
    );
    return response.data.data.servicePlace;
  },

  updateServicePlace: async (
    id: string,
    payload: Partial<AdminServicePlace>
  ): Promise<AdminServicePlace> => {
    const response = await api.put<{ success: boolean; data: { servicePlace: AdminServicePlace } }>(
      `/admin/service-places/${id}`,
      payload,
      { headers: authHeaders() }
    );
    return response.data.data.servicePlace;
  },

  deleteServicePlace: async (id: string): Promise<void> => {
    await api.delete(`/admin/service-places/${id}`, { headers: authHeaders() });
  },

  updateServicePlaceStatus: async (
    id: string,
    status: AdminServicePlace['status']
  ): Promise<AdminServicePlace> => {
    const response = await api.patch<{ success: boolean; data: { servicePlace: AdminServicePlace } }>(
      `/admin/service-places/${id}/status`,
      { status },
      { headers: authHeaders() }
    );
    return response.data.data.servicePlace;
  },

  updateServicePlaceFlag: async (id: string, flagged: boolean): Promise<AdminServicePlace> => {
    const response = await api.patch<{ success: boolean; data: { servicePlace: AdminServicePlace } }>(
      `/admin/service-places/${id}/flag`,
      { flagged },
      { headers: authHeaders() }
    );
    return response.data.data.servicePlace;
  },

  fetchUsers: async (): Promise<AdminUser[]> => {
    const response = await api.get<{ success: boolean; data: { users: AdminUser[] } }>('/admin/users', {
      headers: authHeaders(),
    });
    return response.data.data.users || [];
  },

  fetchUserById: async (id: string): Promise<AdminUser> => {
    const response = await api.get<{ success: boolean; data: { user: AdminUser } }>(
      `/admin/users/detail/${id}`,
      { headers: authHeaders() }
    );
    return response.data.data.user;
  },

  updateUserStatus: async (id: string, isActive: boolean): Promise<AdminUser> => {
    const response = await api.patch<{ success: boolean; data: { user: AdminUser } }>(
      `/admin/users/${id}/status`,
      { isActive },
      { headers: authHeaders() }
    );
    return response.data.data.user;
  },

  updateUser: async (
    id: string,
    payload: Partial<Pick<AdminUser, 'name' | 'phone' | 'avatar' | 'role' | 'isActive'>>
  ): Promise<AdminUser> => {
    const response = await api.put<{ success: boolean; data: { user: AdminUser } }>(
      `/admin/users/${id}`,
      payload,
      { headers: authHeaders() }
    );
    return response.data.data.user;
  },

  deleteUser: async (id: string): Promise<void> => {
    await api.delete(`/admin/users/${id}`, { headers: authHeaders() });
  },

  fetchAdvertisements: async (params?: { q?: string; status?: string }): Promise<AdminAdvertisement[]> => {
    const promotions = await promotionApi.getAdminPromotions({
      q: params?.q,
      status: params?.status as Promotion['status'] | 'all' | undefined,
    });

    return promotions.map(mapPromotionToAdminAdvertisement);
  },

  createAdvertisement: async (
    payload: Pick<AdminAdvertisement, 'title' | 'description' | 'imageUrl' | 'targetUrl' | 'status' | 'viewsCount'> & {
      businessId: string;
    }
  ): Promise<AdminAdvertisement> => {
    const promotion = await promotionApi.adminCreatePromotion(buildPromotionInput(payload));
    return mapPromotionToAdminAdvertisement(promotion);
  },

  updateAdvertisement: async (
    id: string,
    payload: Partial<
      Pick<AdminAdvertisement, 'title' | 'description' | 'imageUrl' | 'targetUrl' | 'status' | 'viewsCount'> & {
        businessId?: string;
      }
    >
  ): Promise<AdminAdvertisement> => {
    const promotion = await promotionApi.adminUpdatePromotion(id, {
      businessId: payload.businessId ?? '',
      title: payload.title ?? '',
      description: payload.description ?? '',
      imageUrl: payload.imageUrl ?? null,
      redirectUrl: payload.targetUrl ?? null,
      targetUrl: payload.targetUrl ?? null,
      status: payload.status,
      budget: null,
      discountPercent: null,
      startDate: null,
      endDate: null,
      validUntil: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
      targetSegments: ['all'] as Promotion['targetSegments'],
      createdByRole: 'admin',
    });
    return mapPromotionToAdminAdvertisement(promotion);
  },

  updateAdvertisementStatus: async (
    id: string,
    status: AdminAdvertisement['status']
  ): Promise<AdminAdvertisement> => {
    const promotion = await promotionApi.adminUpdatePromotion(id, {
      businessId: '',
      title: '',
      description: '',
      status,
      imageUrl: null,
      targetUrl: null,
      redirectUrl: null,
      budget: null,
      discountPercent: null,
      startDate: null,
      endDate: null,
      validUntil: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
      targetSegments: ['all'] as Promotion['targetSegments'],
      createdByRole: 'admin',
    });
    return mapPromotionToAdminAdvertisement(promotion);
  },

  approveAdvertisement: async (id: string): Promise<AdminAdvertisement> => {
    const promotion = await promotionApi.approvePromotion(id);
    return mapPromotionToAdminAdvertisement(promotion);
  },

  deleteAdvertisement: async (id: string): Promise<void> => {
    await promotionApi.adminDeletePromotion(id);
  },

  fetchSettings: async (): Promise<AdminSetting[]> => {
    const response = await api.get<{ success: boolean; data: { settings: AdminSetting[] } }>(
      '/admin/settings',
      { headers: authHeaders() }
    );
    return response.data.data.settings || [];
  },

  updateSettings: async (
    settings: Array<Pick<AdminSetting, 'key' | 'value' | 'description'>>
  ): Promise<AdminSetting[]> => {
    const response = await api.put<{ success: boolean; data: { settings: AdminSetting[] } }>(
      '/admin/settings',
      { settings },
      { headers: authHeaders() }
    );
    return response.data.data.settings || [];
  },
};
