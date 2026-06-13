import api from './api';

interface AuthResponseData {
  token: string;
  user: any;
}

interface UserInterest {
  id: string;
  categoryId: string;
  category: {
    id: string;
    name: string;
    description?: string;
  };
  createdAt: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  description?: string;
  icon?: string;
}

export async function getCategories(): Promise<CategoryItem[]> {
  const response = await api.get<
    | { success: boolean; data: { categories: CategoryItem[] }; message?: string }
    | { success: boolean; data: CategoryItem[]; message?: string }
  >('/categories');

  const payload = response.data.data;
  if (Array.isArray(payload)) {
    return payload || [];
  }

  return payload?.categories || [];
}

export async function login(email: string, password: string): Promise<AuthResponseData> {
  const response = await api.post<{ success: boolean; data: AuthResponseData; message?: string }>('/auth/login', {
    email,
    password,
  });
  return response.data.data;
}

export async function register(name: string, email: string, password: string, role: 'user' | 'businessman' | 'admin' = 'user'): Promise<AuthResponseData> {
  const response = await api.post<{ success: boolean; data: AuthResponseData; message?: string }>('/auth/register', {
    name,
    email,
    password,
    role,
  });
  return response.data.data;
}

// User Interests API functions
export async function getUserInterests(): Promise<UserInterest[]> {
  const response = await api.get<{ success: boolean; data: UserInterest[]; message?: string }>('/user-interests');
  return response.data.data || [];
}

export async function setUserInterests(categoryIds: string[]): Promise<UserInterest[]> {
  const response = await api.post<{ success: boolean; data: UserInterest[]; message?: string }>('/user-interests', {
    categoryIds,
  });
  return response.data.data || [];
}

export async function addUserInterest(categoryId: string): Promise<UserInterest> {
  const response = await api.post<{ success: boolean; data: UserInterest; message?: string }>(`/user-interests/${categoryId}`);
  return response.data.data;
}

export async function removeUserInterest(categoryId: string): Promise<void> {
  await api.delete(`/user-interests/${categoryId}`);
}
