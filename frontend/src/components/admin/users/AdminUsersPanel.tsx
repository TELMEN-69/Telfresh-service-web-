import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  AlertCircle,
  ArrowDownWideNarrow,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Power,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { useAppContext } from '../../../context/AppContext';
import { adminApi } from '../../../services/adminApi';
import {
  AdminUserFilter,
  AdminUserRow,
  DEFAULT_ADMIN_USER_FILTERS,
  canModifyUser,
  filterUsers,
  formatAdminDate,
  getRelativeTime,
  getRoleLabel,
  getRoleTone,
  getStatusLabel,
  getStatusTone,
  isCurrentAdmin,
  sortUsers,
} from './userUtils';
import type { UserRole } from '../../../types';

type UserDetails = AdminUserRow & {
  updatedAt?: string | Date | null;
};

type PendingAction =
  | {
      kind: 'status';
      user: AdminUserRow;
      nextIsActive: boolean;
    }
  | {
      kind: 'delete';
      user: AdminUserRow;
    };

type EditUserFormState = {
  name: string;
  phone: string;
  avatar: string;
  role: UserRole;
  isActive: boolean;
};

type EditUserFormErrors = Partial<Record<'name' | 'phone' | 'avatar' | 'role' | 'isActive', string>>;

function toneClasses(tone: 'emerald' | 'slate' | 'rose' | 'cyan' | 'violet' | 'amber') {
  switch (tone) {
    case 'emerald':
      return 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300';
    case 'cyan':
      return 'border-cyan-400/30 bg-cyan-500/10 text-cyan-300';
    case 'violet':
      return 'border-violet-400/30 bg-violet-500/10 text-violet-300';
    case 'amber':
      return 'border-amber-400/30 bg-amber-500/10 text-amber-300';
    case 'rose':
      return 'border-rose-400/30 bg-rose-500/10 text-rose-300';
    default:
      return 'border-slate-700 bg-slate-900/80 text-slate-300';
  }
}

function EmptyState({
  title,
  description,
  icon,
}: {
  title: string;
  description: string;
  icon: ReactNode;
}) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center rounded-[2rem] border border-dashed border-slate-700 bg-slate-950/60 p-8 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-700 bg-slate-900 text-slate-300 shadow-[0_12px_0_0_rgba(0,0,0,0.35)]">
        {icon}
      </div>
      <h3 className="mt-5 text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">{description}</p>
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="overflow-hidden rounded-[2rem] border border-slate-800/90 bg-slate-950/90">
      <div className="overflow-x-auto">
        <table className="min-w-[980px] w-full">
          <thead className="sticky top-0 z-10 bg-slate-950/95">
            <tr className="border-b border-slate-800">
              {Array.from({ length: 6 }).map((_, index) => (
                <th key={index} className="p-4 text-left">
                  <div className="h-4 w-24 animate-pulse rounded-full bg-slate-800" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 6 }).map((_, rowIndex) => (
              <tr key={rowIndex} className="border-b border-slate-800/50">
                {Array.from({ length: 6 }).map((__, colIndex) => (
                  <td key={colIndex} className="p-4">
                    <div className="h-4 w-full animate-pulse rounded-full bg-slate-800/80" />
                    {colIndex === 0 ? <div className="mt-2 h-3 w-32 animate-pulse rounded-full bg-slate-800/60" /> : null}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ConfirmDialog({
  title,
  description,
  confirmLabel,
  confirmTone = 'emerald',
  loading,
  onCancel,
  onConfirm,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  confirmTone?: 'emerald' | 'rose';
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-[2rem] border border-slate-800 bg-slate-950 p-6 shadow-2xl shadow-black/50">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">Баталгаажуулалт</p>
            <h3 className="mt-3 text-2xl font-semibold tracking-tight text-white">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-slate-700 p-2 text-slate-400 transition hover:border-slate-500 hover:text-white"
            aria-label="Хаах"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-6 text-slate-400">{description}</p>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800"
          >
            Болих
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={[
              'inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold text-slate-950 transition disabled:cursor-not-allowed disabled:opacity-60',
              confirmTone === 'rose' ? 'bg-rose-400 hover:bg-rose-300' : 'bg-emerald-400 hover:bg-emerald-300',
            ].join(' ')}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function DetailsModal({
  user,
  loading,
  error,
  onClose,
  onEdit,
  onToggleStatus,
  onDelete,
  onRefresh,
  currentAdminId,
}: {
  user: UserDetails | null;
  loading: boolean;
  error: string;
  onClose: () => void;
  onEdit: () => void;
  onToggleStatus: () => void;
  onDelete: () => void;
  onRefresh: () => void;
  currentAdminId?: string;
}) {
  const self = user ? isCurrentAdmin(currentAdminId, user.id) : false;
  const canDelete = user ? !self : false;
  const canToggle = user ? !self : false;
  const roleLabel = getRoleLabel(user?.role);
  const statusLabel = getStatusLabel(user?.isActive);
  const statusTone = getStatusTone(user?.isActive);
  const roleTone = getRoleTone(user?.role);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl overflow-hidden rounded-[2rem] border border-slate-800 bg-slate-950 shadow-2xl shadow-black/50">
        <div className="border-b border-slate-800 bg-slate-950/95 px-6 py-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">Хэрэглэгчийн дэлгэрэнгүй</p>
              <h3 className="mt-3 text-2xl font-semibold tracking-tight text-white">
                {user?.name?.trim() || 'Нэргүй хэрэглэгч'}
              </h3>
              <p className="mt-2 text-sm text-slate-400">{user?.email || 'Имэйл байхгүй'}</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRefresh}
                className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Шинэчлэх
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-slate-700 p-2 text-slate-400 transition hover:border-slate-500 hover:text-white"
                aria-label="Хаах"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-6 px-6 py-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-4">
            <div className="rounded-[1.5rem] border border-slate-800 bg-slate-900/70 p-5">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-700 bg-slate-950 text-2xl font-bold text-emerald-300">
                  {user?.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user?.name || 'User avatar'}
                      className="h-full w-full rounded-2xl object-cover"
                    />
                  ) : (
                    (user?.name?.trim()?.charAt(0) || 'U').toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-slate-400">Төлөв</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${toneClasses(statusTone)}`}>
                      {statusLabel}
                    </span>
                    <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${toneClasses(roleTone)}`}>
                      {roleLabel}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-3 text-sm">
                <RowValue icon={<Mail className="h-4 w-4" />} label="Имэйл" value={user?.email || 'Имэйл байхгүй'} />
                <RowValue icon={<Phone className="h-4 w-4" />} label="Утас" value={user?.phone || 'Мэдээлэл байхгүй'} />
                <RowValue icon={<Users className="h-4 w-4" />} label="Системийн үүрэг" value={roleLabel} />
              </div>
            </div>

            <div className="rounded-[1.5rem] border border-slate-800 bg-slate-900/70 p-5">
              <p className="text-sm font-semibold text-white">Хурдан статистик</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <MiniStat label="Захиалга" value={String(user?.bookingsCount ?? 0)} />
                <MiniStat label="Сэтгэгдэл" value={String(user?.reviewsCount ?? 0)} />
                <MiniStat label="Бизнес" value={String(user?.businessesCount ?? 0)} />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <InfoCard label="Бүртгүүлсэн огноо" value={formatAdminDate(user?.createdAt)} subtitle={getRelativeTime(user?.createdAt)} />
              <InfoCard label="Сүүлд шинэчилсэн" value={formatAdminDate(user?.updatedAt)} subtitle={getRelativeTime(user?.updatedAt)} />
              <InfoCard label="Дэлгэрэнгүй статус" value={statusLabel} />
              <InfoCard label="Үүрэг" value={roleLabel} />
            </div>

            <div className="rounded-[1.5rem] border border-slate-800 bg-slate-900/70 p-5">
              <p className="text-sm font-semibold text-white">Нэмэлт мэдээлэл</p>
              <div className="mt-4 grid gap-3">
                <RowValue icon={<Shield className="h-4 w-4" />} label="Сүүлд нэвтэрсэн" value="Мэдээлэл байхгүй" />
                <RowValue icon={<UserCircle2 className="h-4 w-4" />} label="Хот / байршил" value="Мэдээлэл байхгүй" />
                <RowValue icon={<Users className="h-4 w-4" />} label="Хадгалсан / идэвхийн тоо" value="Мэдээлэл байхгүй" />
              </div>
            </div>

            {error ? (
              <div className="rounded-[1.5rem] border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  <span>{error}</span>
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onEdit}
                disabled={!user || loading}
                className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-4 py-3 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Pencil className="h-4 w-4" />
                Засах
              </button>
              <button
                type="button"
                onClick={onToggleStatus}
                disabled={!canToggle || loading}
                className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Power className="h-4 w-4" />
                {user?.isActive === false ? 'Идэвхжүүлэх' : 'Идэвхгүй болгох'}
              </button>
              <button
                type="button"
                onClick={onDelete}
                disabled={!canDelete || loading}
                className="inline-flex items-center gap-2 rounded-full border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                Устгах
              </button>
              {self ? (
                <p className="w-full text-sm text-amber-300">
                  Өөрийн бүртгэлийг идэвхгүй болгох боломжгүй. Өөрийн бүртгэлийг устгах боломжгүй.
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EditUserModal({
  user,
  form,
  errors,
  loading,
  onClose,
  onChange,
  onSubmit,
}: {
  user: UserDetails;
  form: EditUserFormState;
  errors: EditUserFormErrors;
  loading: boolean;
  onClose: () => void;
  onChange: (updater: EditUserFormState) => void;
  onSubmit: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl overflow-hidden rounded-[2rem] border border-slate-800 bg-slate-950 shadow-2xl shadow-black/50">
        <div className="border-b border-slate-800 bg-slate-950/95 px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">Хэрэглэгч засах</p>
              <h3 className="mt-3 text-2xl font-semibold tracking-tight text-white">
                {user.name?.trim() || 'Нэргүй хэрэглэгч'}
              </h3>
              <p className="mt-2 text-sm text-slate-400">{user.email || 'Имэйл байхгүй'}</p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-700 p-2 text-slate-400 transition hover:border-slate-500 hover:text-white"
              aria-label="Хаах"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4 px-6 py-6">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200">Нэр</label>
            <input
              value={form.name}
              onChange={(e) => onChange({ ...form, name: e.target.value })}
              className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
              placeholder="Хэрэглэгчийн нэр"
            />
            {errors.name ? <p className="mt-2 text-sm text-rose-300">{errors.name}</p> : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">Утас</label>
              <input
                value={form.phone}
                onChange={(e) => onChange({ ...form, phone: e.target.value })}
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                placeholder="+976 9999 9999"
              />
              {errors.phone ? <p className="mt-2 text-sm text-rose-300">{errors.phone}</p> : null}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">Зураг URL</label>
              <input
                value={form.avatar}
                onChange={(e) => onChange({ ...form, avatar: e.target.value })}
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                placeholder="https://..."
              />
              {errors.avatar ? <p className="mt-2 text-sm text-rose-300">{errors.avatar}</p> : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">Role</label>
              <select
                value={form.role}
                onChange={(e) => onChange({ ...form, role: e.target.value as UserRole })}
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none focus:border-emerald-400"
              >
                <option value="user">Хэрэглэгч</option>
                <option value="businessman">Бизнес эрхлэгч</option>
                <option value="admin">Админ</option>
              </select>
              {errors.role ? <p className="mt-2 text-sm text-rose-300">{errors.role}</p> : null}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">Статус</label>
              <button
                type="button"
                onClick={() => onChange({ ...form, isActive: !form.isActive })}
                className={[
                  'inline-flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition',
                  form.isActive
                    ? 'border-emerald-400 bg-emerald-500/10 text-white'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500',
                ].join(' ')}
              >
                <span className="font-medium">{form.isActive ? 'Идэвхтэй' : 'Идэвхгүй'}</span>
                <span
                  className={[
                    'relative inline-flex h-7 w-12 items-center rounded-full border transition',
                    form.isActive
                      ? 'justify-end border-emerald-300 bg-emerald-400/30'
                      : 'justify-start border-slate-600 bg-slate-800',
                  ].join(' ')}
                  aria-hidden="true"
                >
                  <span className="mx-1 h-5 w-5 rounded-full bg-white shadow-sm" />
                </span>
              </button>
              {errors.isActive ? <p className="mt-2 text-sm text-rose-300">{errors.isActive}</p> : null}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800"
            >
              Болих
            </button>
            <button
              type="button"
              onClick={onSubmit}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}
              Хадгалах
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RowValue({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3">
      <div className="mt-0.5 text-slate-400">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-[0.22em] text-slate-500">{label}</p>
        <p className="mt-1 text-sm font-medium text-white">{value}</p>
      </div>
    </div>
  );
}

function InfoCard({ label, value, subtitle }: { label: string; value: string; subtitle?: string }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
      <p className="text-xs uppercase tracking-[0.22em] text-slate-500">{label}</p>
      <p className="mt-2 text-sm font-semibold text-white">{value}</p>
      {subtitle ? <p className="mt-1 text-xs text-slate-400">{subtitle}</p> : null}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
      <p className="text-xs uppercase tracking-[0.22em] text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}

function ToolbarButton({
  active,
  onClick,
  label,
  className = '',
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'inline-flex items-center justify-center rounded-full border px-4 py-2 text-sm font-semibold transition',
        active
          ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
          : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-500 hover:bg-slate-800/70',
        className,
      ].join(' ')}
    >
      {label}
    </button>
  );
}

function UsersToolbar({
  filters,
  onChange,
  onRefresh,
  isRefreshing,
  totalUsers,
  filteredUsers,
  selectedRowsPerPage,
  onRowsPerPageChange,
}: {
  filters: AdminUserFilter;
  onChange: (updater: (prev: AdminUserFilter) => AdminUserFilter) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  totalUsers: number;
  filteredUsers: number;
  selectedRowsPerPage: number;
  onRowsPerPageChange: (value: number) => void;
}) {
  const roleOptions: Array<{ label: string; value: 'all' | UserRole }> = [
    { label: 'Бүгд', value: 'all' },
    { label: 'Хэрэглэгч', value: 'user' },
    { label: 'Бизнес эрхлэгч', value: 'businessman' },
    { label: 'Админ', value: 'admin' },
  ];

  const statusOptions: Array<{ label: string; value: 'all' | 'active' | 'inactive' }> = [
    { label: 'Бүгд', value: 'all' },
    { label: 'Идэвхтэй', value: 'active' },
    { label: 'Идэвхгүй', value: 'inactive' },
  ];

  const sortOptions: Array<{ label: string; value: 'latest' | 'name' | 'role' }> = [
    { label: 'Хамгийн сүүлд бүртгэгдсэн', value: 'latest' },
    { label: 'Нэрээр', value: 'name' },
    { label: 'Үүргээр', value: 'role' },
  ];

  return (
    <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-5 shadow-xl shadow-slate-950/20">
      <div className="grid gap-4 xl:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                value={filters.query}
                onChange={(e) => onChange((prev) => ({ ...prev, query: e.target.value }))}
                placeholder="Нэр, имэйлээр хайх..."
                className="h-12 w-full rounded-full border border-slate-700 bg-slate-900/70 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-400"
              />
            </div>

            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-slate-700 bg-slate-900/70 px-4 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800/80"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              Шинэчлэх
            </button>
          </div>

          <div className="grid gap-3 lg:grid-cols-3">
            <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-4">
              <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                <Filter className="h-3.5 w-3.5" />
                Үүрэг
              </p>
              <div className="flex flex-wrap gap-2">
                {roleOptions.map((option) => (
                  <div key={option.value}>
                    <ToolbarButton
                      active={filters.role === option.value}
                      onClick={() => onChange((prev) => ({ ...prev, role: option.value }))}
                      label={option.label}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-4">
              <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                <Shield className="h-3.5 w-3.5" />
                Статус
              </p>
              <div className="flex flex-wrap gap-2">
                {statusOptions.map((option) => (
                  <div key={option.value}>
                    <ToolbarButton
                      active={filters.status === option.value}
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          status: option.value,
                          onlyActive: option.value === 'active' ? true : prev.onlyActive,
                          onlyInactive: option.value === 'inactive' ? true : prev.onlyInactive,
                        }))
                      }
                      label={option.label}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-4">
              <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
                <ArrowDownWideNarrow className="h-3.5 w-3.5" />
                Эрэмбэлэх
              </p>
              <select
                value={filters.sort}
                onChange={(e) => onChange((prev) => ({ ...prev, sort: e.target.value as AdminUserFilter['sort'] }))}
                className="h-11 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-emerald-400"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <ToolbarButton
              active={filters.onlyActive}
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  onlyActive: !prev.onlyActive,
                  onlyInactive: false,
                  status: !prev.onlyActive ? 'active' : 'all',
                }))
              }
              label="Зөвхөн идэвхтэй"
            />
            <ToolbarButton
              active={filters.onlyInactive}
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  onlyInactive: !prev.onlyInactive,
                  onlyActive: false,
                  status: !prev.onlyInactive ? 'inactive' : 'all',
                }))
              }
              label="Зөвхөн идэвхгүй"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Нийт хэрэглэгчийн тоо</p>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{totalUsers.toLocaleString()}</p>
            <p className="mt-2 text-sm text-slate-400">Шүүлтүүр: {filteredUsers.toLocaleString()} / {totalUsers.toLocaleString()}</p>
          </div>

          <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Харах тохиргоо</p>
            <div className="mt-3">
              <label className="block text-sm text-slate-400">Rows per page</label>
              <select
                value={selectedRowsPerPage}
                onChange={(e) => onRowsPerPageChange(Number(e.target.value))}
                className="mt-2 h-11 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:border-emerald-400"
              >
                {[10, 20, 50].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminUserCard({
  user,
  onDetail,
  onToggleStatus,
  onDelete,
  actionLoadingId,
  currentAdminId,
}: {
  user: AdminUserRow;
  onDetail: (user: AdminUserRow) => void;
  onToggleStatus: (user: AdminUserRow) => void;
  onDelete: (user: AdminUserRow) => void;
  actionLoadingId: string | null;
  currentAdminId?: string;
}) {
  const roleTone = getRoleTone(user.role);
  const statusTone = getStatusTone(user.isActive);
  const self = isCurrentAdmin(currentAdminId, user.id);
  const canEdit = canModifyUser(currentAdminId, user.id);
  const statusLabel = getStatusLabel(user.isActive);
  const roleLabel = getRoleLabel(user.role);

  return (
    <div className="users-table-grid users-table-row border-b border-slate-800/50 transition hover:bg-slate-900/50 hover:shadow-[inset_0_0_0_1px_rgba(45,212,191,0.08)]">
      <div className="users-table-cell px-4 py-[14px]">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 flex-none items-center justify-center overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-lg font-semibold text-emerald-300">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name || 'User avatar'} className="h-full w-full object-cover" />
            ) : (
              <span>{(user.name?.trim()?.charAt(0) || 'U').toUpperCase()}</span>
            )}
          </div>

          <div className="min-w-0">
            <p className="truncate font-semibold text-white">{user.name?.trim() || 'Нэргүй хэрэглэгч'}</p>
            <p className="mt-1 truncate text-xs text-slate-500">{user.phone ? user.phone : 'Нэмэлт мэдээлэлгүй'}</p>
          </div>
        </div>
      </div>

      <div className="users-table-cell px-4 py-[14px] text-sm text-slate-300">
        <div className="flex min-w-0 items-center gap-2">
          <Mail className="h-4 w-4 flex-none text-slate-500" />
          <span className="min-w-0 truncate">{user.email || 'Имэйл байхгүй'}</span>
        </div>
      </div>

      <div className="users-table-cell px-4 py-[14px]">
        <span className={`inline-flex h-7 items-center rounded-full border px-3 text-xs font-semibold leading-none ${toneClasses(roleTone)}`}>
          {roleLabel}
        </span>
      </div>

      <div className="users-table-cell px-4 py-[14px]">
        <div className="flex min-w-0 flex-col">
          <p className="truncate text-sm text-slate-300">{formatAdminDate(user.createdAt)}</p>
          <p className="truncate text-xs text-slate-500">{getRelativeTime(user.createdAt)}</p>
        </div>
      </div>

      <div className="users-table-cell px-4 py-[14px]">
        <span className={`inline-flex h-7 items-center rounded-full border px-3 text-xs font-semibold leading-none ${toneClasses(statusTone)}`}>
          {statusLabel}
        </span>
      </div>

      <div className="users-table-cell justify-end px-4 py-[14px]">
        <div className="users-table-actions flex min-w-0 flex-nowrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => onDetail(user)}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
          >
            <Eye className="h-4 w-4" />
            Дэлгэрэнгүй
          </button>

          <button
            type="button"
            onClick={() => onToggleStatus(user)}
            disabled={!canEdit || actionLoadingId === user.id}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {actionLoadingId === user.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Power className="h-4 w-4" />}
            {user.isActive === false ? 'Идэвхжүүлэх' : 'Идэвхгүй болгох'}
          </button>

          <button
            type="button"
            onClick={() => onDelete(user)}
            disabled={!canEdit || actionLoadingId === user.id}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-full border border-rose-400/30 bg-rose-500/10 px-3 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            Устгах
          </button>
        </div>

        {self ? <p className="mt-2 text-xs text-amber-300">Өөрийн бүртгэлийг идэвхгүй болгох боломжгүй. Өөрийн бүртгэлийг устгах боломжгүй.</p> : null}
      </div>
    </div>
  );
}

export default function AdminUsersPanel() {
  const { user: currentUser } = useAppContext();
  const currentAdminId = currentUser?.id;

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [filters, setFilters] = useState<AdminUserFilter>(DEFAULT_ADMIN_USER_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [selectedRowsPerPage, setSelectedRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedUser, setSelectedUser] = useState<UserDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [editingUser, setEditingUser] = useState<UserDetails | null>(null);
  const [editForm, setEditForm] = useState<EditUserFormState>({
    name: '',
    phone: '',
    avatar: '',
    role: 'user',
    isActive: true,
  });
  const [editErrors, setEditErrors] = useState<EditUserFormErrors>({});
  const [editLoadingId, setEditLoadingId] = useState<string | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const payload = await adminApi.fetchUsers();
      setUsers(Array.isArray(payload) ? payload : []);
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      setError(message || 'Хэрэглэгчдийн мэдээлэл ачааллах үед алдаа гарлаа.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [filters.query, filters.role, filters.status, filters.sort, filters.onlyActive, filters.onlyInactive, selectedRowsPerPage]);

  const processedUsers = useMemo(() => sortUsers(filterUsers(users, filters), filters.sort), [users, filters]);

  const totalUsers = users.length;
  const filteredUsers = processedUsers.length;
  const totalPages = Math.max(1, Math.ceil(filteredUsers / selectedRowsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * selectedRowsPerPage;
  const visibleUsers = processedUsers.slice(startIndex, startIndex + selectedRowsPerPage);

  useEffect(() => {
    if (currentPage !== safePage) setCurrentPage(safePage);
  }, [currentPage, safePage]);

  const summary = useMemo(
    () => ({
      active: users.filter((item) => item.isActive === true).length,
      inactive: users.filter((item) => item.isActive === false).length,
      admins: users.filter((item) => item.role === 'admin').length,
      businessmen: users.filter((item) => item.role === 'businessman').length,
    }),
    [users]
  );

  const openDetails = async (row: AdminUserRow) => {
    setSelectedUser({
      ...row,
      updatedAt: row.updatedAt ?? null,
    });

    setDetailsLoading(true);
    setDetailsError('');
    try {
      const detail = await adminApi.fetchUserById(row.id);
      setSelectedUser(detail);
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      setDetailsError(message || 'Хэрэглэгчийн дэлгэрэнгүй мэдээлэл ачааллах үед алдаа гарлаа.');
    } finally {
      setDetailsLoading(false);
    }
  };

  const refreshDetails = async () => {
    if (!selectedUser?.id) return;
    setDetailsLoading(true);
    setDetailsError('');
    try {
      const detail = await adminApi.fetchUserById(selectedUser.id);
      setSelectedUser(detail);
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      setDetailsError(message || 'Хэрэглэгчийн дэлгэрэнгүй мэдээлэл ачааллах үед алдаа гарлаа.');
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeDetails = () => {
    setSelectedUser(null);
    setDetailsError('');
    setDetailsLoading(false);
  };

  const openEditModal = (user?: UserDetails | null) => {
    const target = user ?? selectedUser;
    if (!target) return;

    setEditingUser(target);
    setEditForm({
      name: target.name ?? '',
      phone: target.phone ?? '',
      avatar: target.avatar ?? '',
      role: (target.role as UserRole) || 'user',
      isActive: target.isActive !== false,
    });
    setEditErrors({});
    setDetailsError('');
  };

  const closeEditModal = () => {
    setEditingUser(null);
    setEditErrors({});
    setEditLoadingId(null);
  };

  const validateEditForm = (): boolean => {
    const nextErrors: EditUserFormErrors = {};

    if (!editForm.name.trim()) nextErrors.name = 'Нэр оруулна уу.';
    if (editForm.phone && !/^[+()0-9\s-]{6,20}$/.test(editForm.phone.trim())) nextErrors.phone = 'Утасны дугаар буруу байна.';
    if (editForm.avatar && !/^https?:\/\/.+/i.test(editForm.avatar.trim())) nextErrors.avatar = 'Зурагны холбоос буруу байна.';

    setEditErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const submitEdit = async () => {
    if (!editingUser) return;
    if (!validateEditForm()) return;

    setEditLoadingId(editingUser.id);
    setError('');
    setSuccess('');

    try {
      const updated = await adminApi.updateUser(editingUser.id, {
        name: editForm.name.trim(),
        phone: editForm.phone.trim() || null,
        avatar: editForm.avatar.trim() || null,
        role: editForm.role,
        isActive: editForm.isActive,
      });

      setUsers((prev) => prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)));
      setSelectedUser((prev) => (prev && prev.id === updated.id ? { ...prev, ...updated } : prev));
      setEditingUser((prev) => (prev && prev.id === updated.id ? { ...prev, ...updated } : prev));
      setSuccess('Хэрэглэгчийн мэдээлэл амжилттай шинэчлэгдлээ.');
      await refreshDetails();
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      setError(message || 'Хэрэглэгчийн мэдээлэл хадгалах үед алдаа гарлаа.');
    } finally {
      setEditLoadingId(null);
    }
  };

  const requestToggleStatus = (row: AdminUserRow) => {
    if (!canModifyUser(currentAdminId, row.id) && isCurrentAdmin(currentAdminId, row.id)) return;
    setPendingAction({
      kind: 'status',
      user: row,
      nextIsActive: !(row.isActive ?? true),
    });
  };

  const requestDelete = (row: AdminUserRow) => {
    if (!canModifyUser(currentAdminId, row.id)) return;
    setPendingAction({ kind: 'delete', user: row });
  };

  const executeAction = async () => {
    if (!pendingAction) return;

    setActionLoadingId(pendingAction.user.id);
    setError('');
    setSuccess('');

    try {
      if (pendingAction.kind === 'status') {
        await adminApi.updateUserStatus(pendingAction.user.id, pendingAction.nextIsActive);
        setSuccess('Хэрэглэгчийн төлөв амжилттай шинэчлэгдлээ.');
      } else {
        await adminApi.deleteUser(pendingAction.user.id);
        setSuccess('Хэрэглэгч амжилттай устгагдлаа.');
        if (selectedUser?.id === pendingAction.user.id) {
          closeDetails();
        }
      }

      await loadUsers();

      if (selectedUser?.id === pendingAction.user.id) {
        await refreshDetails();
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      setError(
        message ||
          (pendingAction.kind === 'status'
            ? 'Хэрэглэгчийн төлөв өөрчлөх үед алдаа гарлаа.'
            : 'Хэрэглэгч устгах үед алдаа гарлаа.')
      );
    } finally {
      setPendingAction(null);
      setActionLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-6 shadow-xl shadow-slate-950/20">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">Admin хэрэглэгчийн удирдлага</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">Хэрэглэгчид</h2>
            <p className="mt-3 text-base leading-7 text-slate-400">
              Системд бүртгэлтэй хэрэглэгчдийг хайх, дэлгэрэнгүй харах, төлөв өөрчлөх болон удирдах боломжтой.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:min-w-[360px] xl:grid-cols-1">
            <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Нийт хэрэглэгчийн тоо</p>
              <p className="mt-3 text-4xl font-semibold tracking-tight text-white">{totalUsers.toLocaleString()}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1 text-emerald-300">
                  Идэвхтэй {summary.active}
                </span>
                <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-slate-300">
                  Идэвхгүй {summary.inactive}
                </span>
                <span className="rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1 text-violet-300">
                  Админ {summary.admins}
                </span>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-5">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Үзүүлэлтийн хураангуй</p>
              <div className="mt-3 grid gap-2 text-sm text-slate-300">
                <p>Бизнес эрхлэгч: {summary.businessmen.toLocaleString()}</p>
                <p>Шүүлтүүртэй үр дүн: {filteredUsers.toLocaleString()}</p>
                <p>Нийт хуудсууд: {totalPages.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {success ? (
        <div className="rounded-[2rem] border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span>{success}</span>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-[2rem] border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
          </div>
        </div>
      ) : null}

      <UsersToolbar
        filters={filters}
        onChange={(updater) => setFilters((prev) => updater(prev))}
        onRefresh={() => void loadUsers()}
        isRefreshing={loading}
        totalUsers={totalUsers}
        filteredUsers={filteredUsers}
        selectedRowsPerPage={selectedRowsPerPage}
        onRowsPerPageChange={setSelectedRowsPerPage}
      />

      {loading ? (
        <TableSkeleton />
      ) : filteredUsers === 0 ? (
        totalUsers === 0 ? (
          <EmptyState title="Одоогоор хэрэглэгчийн мэдээлэл алга." description="Системд бүртгэлтэй хэрэглэгч хараахан байхгүй байна." icon={<Users className="h-6 w-6" />} />
        ) : (
          <EmptyState
            title="Хайлтад тохирох хэрэглэгч олдсонгүй."
            description="Нэр, имэйл, үүрэг эсвэл статусын шүүлтүүрээ өөрчилж дахин оролдоно уу."
            icon={<Search className="h-6 w-6" />}
          />
        )
      ) : (
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 shadow-xl shadow-slate-950/20">
          <div className="max-h-[72vh] overflow-x-auto rounded-[2rem]">
            <div className="min-w-[1200px]">
              <div className="users-table-grid users-table-header border-b border-slate-800/90 bg-slate-950/95 backdrop-blur-sm">
                <div className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Хэрэглэгч</div>
                <div className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Имэйл</div>
                <div className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Үүрэг</div>
                <div className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Бүртгүүлсэн огноо</div>
                <div className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Статус</div>
                <div className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Үйлдлүүд</div>
              </div>

              <div>
                {visibleUsers.map((entry) => (
                  <div key={entry.id}>
                    <AdminUserCard
                      user={entry}
                      onDetail={(row) => void openDetails(row)}
                      onToggleStatus={requestToggleStatus}
                      onDelete={requestDelete}
                      actionLoadingId={actionLoadingId}
                      currentAdminId={currentAdminId}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 border-t border-slate-800 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-slate-400">
              {filteredUsers === 0 ? <span>Илэрц олдсонгүй.</span> : <span>{startIndex + 1}-{Math.min(startIndex + selectedRowsPerPage, filteredUsers)} / {filteredUsers}</span>}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={safePage <= 1}
                className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/70 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800/80 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
                Өмнөх
              </button>

              <div className="rounded-full border border-slate-700 bg-slate-900/70 px-4 py-2 text-sm font-semibold text-white">
                {safePage} / {totalPages}
              </div>

              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={safePage >= totalPages}
                className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/70 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800/80 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Дараах
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedUser ? (
        <DetailsModal
          user={selectedUser}
          loading={detailsLoading}
          error={detailsError}
          onClose={closeDetails}
          onEdit={() => openEditModal(selectedUser)}
          onToggleStatus={() => requestToggleStatus(selectedUser)}
          onDelete={() => requestDelete(selectedUser)}
          onRefresh={() => void refreshDetails()}
          currentAdminId={currentAdminId}
        />
      ) : null}

      {editingUser ? (
        <EditUserModal
          user={editingUser}
          form={editForm}
          errors={editErrors}
          loading={editLoadingId === editingUser.id}
          onClose={closeEditModal}
          onChange={(next) => setEditForm(next)}
          onSubmit={() => void submitEdit()}
        />
      ) : null}

      {pendingAction ? (
        <ConfirmDialog
          title={pendingAction.kind === 'status' ? 'Хэрэглэгчийн төлөв өөрчлөх үү?' : 'Хэрэглэгчийг устгах уу?'}
          description={pendingAction.kind === 'status' ? 'Энэ хэрэглэгчийн хандалтын төлөв шинэчлэгдэнэ.' : 'Энэ үйлдлийг буцаах боломжгүй.'}
          confirmLabel={pendingAction.kind === 'status' ? 'Тийм, шинэчлэх' : 'Устгах'}
          confirmTone={pendingAction.kind === 'status' ? 'emerald' : 'rose'}
          loading={actionLoadingId === pendingAction.user.id}
          onCancel={() => setPendingAction(null)}
          onConfirm={() => void executeAction()}
        />
      ) : null}
    </div>
  );
}
