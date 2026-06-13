import type { UserRole } from '../../../types';

export type AdminUserStatus = 'active' | 'inactive' | 'unknown';

export type AdminUserRow = {
  id: string;
  email?: string | null;
  name?: string | null;
  phone?: string | null;
  avatar?: string | null;
  role?: UserRole | string | null;
  isActive?: boolean | null;
  createdAt?: string | Date | null;
  updatedAt?: string | Date | null;
  bookingsCount?: number | null;
  reviewsCount?: number | null;
  businessesCount?: number | null;
};

export type AdminUserSort = 'latest' | 'name' | 'role';

export type AdminUserFilter = {
  query: string;
  role: 'all' | UserRole;
  status: 'all' | 'active' | 'inactive';
  sort: AdminUserSort;
  onlyActive: boolean;
  onlyInactive: boolean;
};

export const DEFAULT_ADMIN_USER_FILTERS: AdminUserFilter = {
  query: '',
  role: 'all',
  status: 'all',
  sort: 'latest',
  onlyActive: false,
  onlyInactive: false,
};

const ROLE_LABELS: Record<UserRole, string> = {
  user: 'Хэрэглэгч',
  businessman: 'Бизнес эрхлэгч',
  admin: 'Админ',
};

const STATUS_LABELS: Record<'active' | 'inactive', string> = {
  active: 'Идэвхтэй',
  inactive: 'Идэвхгүй',
};

export function getRoleLabel(role?: UserRole | string | null): string {
  if (!role) return 'Тодорхойгүй';
  return ROLE_LABELS[role as UserRole] ?? String(role);
}

export function getStatusLabel(isActive?: boolean | null): string {
  if (isActive === true) return STATUS_LABELS.active;
  if (isActive === false) return STATUS_LABELS.inactive;
  return 'Тодорхойгүй';
}

export function getStatusTone(isActive?: boolean | null): 'emerald' | 'slate' | 'rose' {
  if (isActive === true) return 'emerald';
  if (isActive === false) return 'slate';
  return 'rose';
}

export function getRoleTone(role?: UserRole | string | null): 'cyan' | 'violet' | 'amber' | 'slate' {
  if (role === 'admin') return 'violet';
  if (role === 'businessman') return 'amber';
  if (role === 'user') return 'cyan';
  return 'slate';
}

export function formatAdminDate(value?: string | Date | null): string {
  if (!value) return 'Огноо байхгүй';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return 'Огноо байхгүй';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}.${m}.${d} ${hh}:${mm}`;
}

export function getRelativeTime(value?: string | Date | null): string {
  if (!value) return '';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.max(1, Math.floor(diffMs / 60000));

  if (diffMinutes < 60) return `${diffMinutes} минутын өмнө`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} цагийн өмнө`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} өдрийн өмнө`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths} сарын өмнө`;
  const diffYears = Math.floor(diffMonths / 12);
  return `${diffYears} жилийн өмнө`;
}

export function normalizeSearch(value: string): string {
  return value.trim().toLowerCase();
}

export function buildUserSearchText(user: AdminUserRow): string {
  return [user.name, user.email, user.phone, getRoleLabel(user.role), getStatusLabel(user.isActive)]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export function canModifyUser(currentAdminId: string | undefined, userId: string): boolean {
  return Boolean(currentAdminId) && currentAdminId !== userId;
}

export function isCurrentAdmin(currentAdminId: string | undefined, userId: string): boolean {
  return Boolean(currentAdminId) && currentAdminId === userId;
}

export function sortUsers(users: AdminUserRow[], sort: AdminUserSort): AdminUserRow[] {
  const cloned = [...users];

  if (sort === 'name') {
    return cloned.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'mn'));
  }

  if (sort === 'role') {
    return cloned.sort((a, b) => getRoleLabel(a.role).localeCompare(getRoleLabel(b.role), 'mn'));
  }

  return cloned.sort((a, b) => {
    const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return bTime - aTime;
  });
}

export function filterUsers(users: AdminUserRow[], filters: AdminUserFilter): AdminUserRow[] {
  const query = normalizeSearch(filters.query);

  return users.filter((user) => {
    const matchesQuery = !query || buildUserSearchText(user).includes(query);
    const matchesRole = filters.role === 'all' || user.role === filters.role;
    const matchesStatus =
      filters.status === 'all' ||
      (filters.status === 'active' && user.isActive === true) ||
      (filters.status === 'inactive' && user.isActive === false);
    const matchesOnlyActive = !filters.onlyActive || user.isActive === true;
    const matchesOnlyInactive = !filters.onlyInactive || user.isActive === false;

    return matchesQuery && matchesRole && matchesStatus && matchesOnlyActive && matchesOnlyInactive;
  });
}
