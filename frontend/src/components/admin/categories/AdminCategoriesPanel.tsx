import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { adminApi, type AdminCategory } from '../../../services/adminApi';

type CategorySortKey = 'latest' | 'name' | 'services';

type CategoryFormState = {
  name: string;
  description: string;
  icon: string;
  status: 'active' | 'inactive';
};

type DeleteTarget = {
  id: string;
  name: string;
};

type ToastTone = 'success' | 'error';

const EMPTY_FORM: CategoryFormState = {
  name: '',
  description: '',
  icon: '',
  status: 'active',
};

const SORT_OPTIONS: Array<{ value: CategorySortKey; label: string }> = [
  { value: 'latest', label: 'Сүүлд нэмэгдсэн' },
  { value: 'name', label: 'Нэрээр' },
  { value: 'services', label: 'Үйлчилгээний тоогоор' },
];

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function formatDate(value?: string | Date): string {
  if (!value) return 'Огноо байхгүй';
  const date = typeof value === 'string' ? new Date(value) : value;
  return Number.isNaN(date.getTime())
    ? 'Огноо байхгүй'
    : date.toLocaleDateString('mn-MN', { year: 'numeric', month: 'long', day: 'numeric' });
}

function formatServiceCount(value?: number): string {
  const count = value === undefined || value === null || Number.isNaN(value) ? 0 : value;
  return `${count.toLocaleString('mn-MN')} үйлчилгээ`;
}

function formatCategoryMeta(entry: { serviceCount?: number; createdAt?: string | Date }): string {
  return `${formatServiceCount(entry.serviceCount)} · ${formatDate(entry.createdAt)}`;
}

function categoryInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '•';
}

function categoryIcon(name: string, icon?: string | null): string {
  if (icon?.trim()) return icon.trim();

  const normalized = normalize(name);
  if (!normalized) return '🏷️';
  if (normalized.includes('spa')) return '💆';
  if (normalized.includes('salon') || normalized.includes('үс')) return '✂️';
  if (normalized.includes('gym') || normalized.includes('fit') || normalized.includes('биеийн')) return '💪';
  if (normalized.includes('massage')) return '👐';
  if (normalized.includes('nail')) return '💅';
  if (normalized.includes('yoga')) return '🧘';
  if (normalized.includes('repair') || normalized.includes('засвар')) return '🛠️';
  return '🏷️';
}

function translateMessage(message: string): string {
  const normalized = message.trim().toLowerCase();

  const map: Record<string, string> = {
    unauthorized: 'Энэ үйлдлийг хийх эрхгүй байна.',
    'category name is required': 'Ангиллын нэр оруулна уу',
    'category with this name already exists': 'Ийм нэртэй ангилал бүртгэлтэй байна.',
    'category not found': 'Ангилал олдсонгүй.',
    'cannot delete category with services': 'Энэ ангилалд үйлчилгээ бүртгэлтэй тул устгах боломжгүй.',
    'failed to fetch categories': 'Ангиллын мэдээлэл ачааллах үед алдаа гарлаа.',
    'failed to create category': 'Ангилал хадгалах үед алдаа гарлаа.',
    'failed to update category': 'Ангилал хадгалах үед алдаа гарлаа.',
    'failed to delete category': 'Ангилал устгах үед алдаа гарлаа.',
    'request failed': 'Хүсэлт амжилтгүй боллоо.',
  };

  if (map[normalized]) return map[normalized];
  if (normalized.includes('network')) return 'Ангиллын мэдээлэл ачааллах үед алдаа гарлаа.';
  return message;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    const translated = translateMessage(error.message || fallback);
    return translated || fallback;
  }

  return fallback;
}

function notifyCategoriesUpdated() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event('telfresh_categories_updated'));
}

function SkeletonCard() {
  return (
    <div className="rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-4">
      <div className="grid gap-4 md:grid-cols-[44px_minmax(0,1fr)_auto] md:items-center">
        <div className="h-11 w-11 animate-pulse rounded-[14px] bg-slate-800/80" />
        <div className="min-w-0 space-y-3">
          <div className="h-4 w-44 animate-pulse rounded-full bg-slate-800/80" />
          <div className="h-3 w-full animate-pulse rounded-full bg-slate-800/80" />
          <div className="h-3 w-5/6 animate-pulse rounded-full bg-slate-800/80" />
        </div>
        <div className="hidden h-9 w-36 animate-pulse rounded-full bg-slate-800/80 md:block" />
      </div>
    </div>
  );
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
    <div className="flex min-h-[320px] flex-col items-center justify-center rounded-[2rem] border border-dashed border-slate-700 bg-slate-950/60 px-6 py-10 text-center">
      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl border border-slate-800 bg-slate-900/90 text-slate-300 shadow-[0_14px_0_0_rgba(0,0,0,0.35)]">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">{description}</p>
    </div>
  );
}

function Banner({
  tone,
  message,
  onClear,
}: {
  tone: ToastTone;
  message: string;
  onClear: () => void;
}) {
  return (
    <div
      className={[
        'rounded-[1.75rem] border p-4 text-sm',
        tone === 'success'
          ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300'
          : 'border-rose-500/20 bg-rose-500/10 text-rose-300',
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        {tone === 'success' ? <CheckCircle2 className="mt-0.5 h-4 w-4" /> : <AlertCircle className="mt-0.5 h-4 w-4" />}
        <div className="min-w-0 flex-1">
          <p className="leading-6">{message}</p>
        </div>
        <button type="button" onClick={onClear} className="text-xs text-current/80 transition hover:text-current">
          Хаах
        </button>
      </div>
    </div>
  );
}

function ConfirmDialog({
  title,
  description,
  confirmLabel,
  loading,
  onCancel,
  onConfirm,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4 py-6 backdrop-blur-sm">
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
            className="inline-flex items-center justify-center gap-2 rounded-full bg-rose-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-rose-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminCategoriesPanel() {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<CategorySortKey>('latest');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof CategoryFormState, string>>>({});
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const formRef = useRef<HTMLDivElement | null>(null);
  const loadTimerRef = useRef<number | null>(null);

  const clearMessages = () => {
    setError('');
    setSuccess('');
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingCategoryId(null);
    setFormErrors({});
  };

  const scrollToForm = () => {
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const loadCategories = async () => {
    setLoading(true);
    setError('');

    try {
      const payload = await adminApi.fetchCategories();
      setCategories(Array.isArray(payload) ? payload : []);
    } catch (err) {
      setError(getErrorMessage(err, 'Ангиллын мэдээлэл ачааллах үед алдаа гарлаа.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCategories();
  }, []);

  const filteredCategories = useMemo(() => {
    const query = normalize(searchQuery);

    return [...categories]
      .filter((item) => {
        if (!query) return true;
        return [item.name, item.description ?? '', item.icon ?? ''].join(' ').toLowerCase().includes(query);
      })
      .sort((a, b) => {
        if (sortKey === 'name') return (a.name || '').localeCompare(b.name || '', 'mn');
        if (sortKey === 'services') return (b.serviceCount ?? 0) - (a.serviceCount ?? 0);
        return new Date(b.createdAt as string | Date).getTime() - new Date(a.createdAt as string | Date).getTime();
      });
  }, [categories, searchQuery, sortKey]);

  useEffect(() => {
    if (loadTimerRef.current) window.clearTimeout(loadTimerRef.current);

    loadTimerRef.current = window.setTimeout(() => {
      if (searchQuery.trim()) {
        setError('');
      }
    }, 120);

    return () => {
      if (loadTimerRef.current) window.clearTimeout(loadTimerRef.current);
    };
  }, [searchQuery]);

  const validateForm = () => {
    const nextErrors: Partial<Record<keyof CategoryFormState, string>> = {};

    if (!form.name.trim()) nextErrors.name = 'Ангиллын нэр оруулна уу';
    if (!form.description.trim()) nextErrors.description = 'Ангиллын тайлбар оруулна уу';

    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const populateForm = (entry: AdminCategory) => {
    setEditingCategoryId(entry.id);
    setForm({
      name: entry.name ?? '',
      description: entry.description ?? '',
      icon: entry.icon ?? categoryIcon(entry.name, entry.icon),
      status: entry.status === 'inactive' || entry.isActive === false ? 'inactive' : 'active',
    });
    setFormErrors({});
    clearMessages();
    scrollToForm();
  };

  const startCreateMode = () => {
    resetForm();
    clearMessages();
    scrollToForm();
  };

  const submitForm = async () => {
    if (!validateForm()) return;

    setActionLoadingId(editingCategoryId ?? 'create');
    clearMessages();

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      icon: form.icon.trim() || categoryIcon(form.name),
      status: form.status,
      isActive: form.status === 'active',
    };

    try {
      if (editingCategoryId) {
        await adminApi.updateCategory(editingCategoryId, payload);
        setSuccess('Ангилал амжилттай шинэчлэгдлээ.');
      } else {
        await adminApi.createCategory(payload);
        setSuccess('Ангилал амжилттай нэмэгдлээ.');
      }

      notifyCategoriesUpdated();
      resetForm();
      await loadCategories();
    } catch (err) {
      setError(getErrorMessage(err, 'Ангилал хадгалах үед алдаа гарлаа.'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const deleteCategory = async () => {
    if (!deleteTarget) return;

    setActionLoadingId(deleteTarget.id);
    clearMessages();

    try {
      await adminApi.deleteCategory(deleteTarget.id);
      setSuccess('Ангилал амжилттай устгагдлаа.');
      setDeleteTarget(null);
      notifyCategoriesUpdated();
      await loadCategories();
    } catch (err) {
      setError(getErrorMessage(err, 'Ангилал устгах үед алдаа гарлаа.'));
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-transparent to-teal-500/10 opacity-80"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-10 top-3 h-28 w-28 rounded-full bg-emerald-400/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute bottom-0 left-10 h-20 w-20 rounded-full bg-teal-400/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-emerald-300/80">Админ самбар</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Ангилал</h1>
            <p className="mt-3 max-w-4xl text-sm leading-relaxed text-slate-400">
              Үйлчилгээний ангиллыг нэмэх, засах, устгах болон үйлчилгээтэй холбосон мэдээллийг хянах боломжтой.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void loadCategories()}
              className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-700 hover:bg-slate-800/80"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin text-emerald-300" /> : <RefreshCw className="h-4 w-4 text-emerald-300" />}
              Шинэчлэх
            </button>

            <button
              type="button"
              onClick={startCreateMode}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              + Шинэ ангилал
            </button>
          </div>
        </div>

        <div className="relative mt-5 space-y-3">
          {success ? <Banner tone="success" message={success} onClear={() => setSuccess('')} /> : null}
          {error ? <Banner tone="error" message={error} onClear={() => setError('')} /> : null}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.45fr]">
        <div
          ref={formRef}
          className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
                {editingCategoryId ? 'Засах горим' : 'Шинэ ангилал'}
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">
                {editingCategoryId ? 'Ангилал засах' : 'Шинэ ангилал'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Мэдээллээ оруулаад хадгална уу. Хадгалсны дараа жагсаалт автоматаар шинэчлэгдэнэ.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3 text-slate-300">
              <Sparkles className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">
                Нэр <span className="text-emerald-300">*</span>
              </label>
              <input
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Ангиллын нэр оруулна уу"
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
              />
              {formErrors.name ? <p className="mt-2 text-sm text-rose-300">{formErrors.name}</p> : null}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">
                Тайлбар <span className="text-emerald-300">*</span>
              </label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Ангиллын тайлбар оруулна уу"
                className="min-h-[120px] w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
              />
              {formErrors.description ? <p className="mt-2 text-sm text-rose-300">{formErrors.description}</p> : null}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">Дүрс</label>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3">
                <span className="text-2xl">{categoryIcon(form.name, form.icon)}</span>
                <input
                  value={form.icon}
                  onChange={(e) => setForm((prev) => ({ ...prev, icon: e.target.value }))}
                  placeholder="Жишээ: 🏷️"
                  className="w-full bg-transparent text-white outline-none placeholder:text-slate-500"
                />
              </div>
              <p className="mt-2 text-xs text-slate-500">Хэрэв дүрсийн мэдээлэл байхгүй бол ангиллын нэрнээс автоматаар санал болгоно.</p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">Статус</label>
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, status: prev.status === 'active' ? 'inactive' : 'active' }))}
                className={[
                  'inline-flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition',
                  form.status === 'active'
                    ? 'border-emerald-400 bg-emerald-500/10 text-white'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500',
                ].join(' ')}
              >
                <span className="font-medium">{form.status === 'active' ? 'Идэвхтэй' : 'Идэвхгүй'}</span>
                <span
                  className={[
                    'relative inline-flex h-7 w-12 items-center rounded-full border transition',
                    form.status === 'active'
                      ? 'justify-end border-emerald-300 bg-emerald-400/30'
                      : 'justify-start border-slate-600 bg-slate-800',
                  ].join(' ')}
                  aria-hidden="true"
                >
                  <span className="mx-1 h-5 w-5 rounded-full bg-white shadow-sm" />
                </span>
              </button>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={submitForm}
                disabled={actionLoadingId === (editingCategoryId ?? 'create')}
                className="inline-flex min-w-[180px] items-center justify-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionLoadingId === (editingCategoryId ?? 'create') ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : editingCategoryId ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {actionLoadingId === (editingCategoryId ?? 'create')
                  ? 'Хадгалж байна...'
                  : editingCategoryId
                    ? 'Өөрчлөлт хадгалах'
                    : 'Ангилал нэмэх'}
              </button>

              {editingCategoryId ? (
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-700 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-600 hover:bg-slate-800/80"
                >
                  Болих
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Жагсаалт</p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">Ангиллын хяналт</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Хайлт, эрэмбээр шүүж, мөр бүр дээр шууд үйлдэл хийнэ.
              </p>
            </div>

            <button
              type="button"
              onClick={startCreateMode}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              Ангилал нэмэх
            </button>
          </div>

          <div className="mt-5 grid gap-3 xl:grid-cols-[1.2fr_0.7fr]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ангиллын нэр, тайлбараар хайх..."
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 py-3 pl-11 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
              />
            </div>

            <div className="relative">
              <select
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as CategorySortKey)}
                className="w-full appearance-none rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 pr-10 text-sm text-white outline-none focus:border-emerald-400"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1">
              {filteredCategories.length} ангилал
            </span>
            <span className="rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1">
              Эрэмбэ: {SORT_OPTIONS.find((option) => option.value === sortKey)?.label}
            </span>
          </div>

          <div className="mt-5 max-h-[calc(100vh-390px)] overflow-y-auto pr-1">
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index}>
                    <SkeletonCard />
                  </div>
                ))}
              </div>
            ) : filteredCategories.length ? (
              <div className="space-y-3">
                {filteredCategories.map((entry) => {
                  const busy = actionLoadingId === entry.id;
                  const isEditing = editingCategoryId === entry.id;
                  const avatarText = categoryIcon(entry.name, entry.icon);
                  const initial = categoryInitial(entry.name);

                  return (
                    <div
                      key={entry.id}
                      className="group rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-4 transition hover:border-emerald-400/20 hover:bg-slate-900/90 hover:shadow-lg hover:shadow-emerald-950/10"
                    >
                      <div className="grid gap-4 md:grid-cols-[44px_minmax(0,1fr)_auto] md:items-center">
                        <div className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-slate-700 bg-slate-950/80 text-lg font-semibold text-white">
                          {avatarText || initial}
                        </div>

                        <div className="min-w-0">
                          <div className="flex min-w-0 flex-col gap-1">
                            <h3 className="truncate text-lg font-semibold leading-tight text-white" title={entry.name || 'Нэргүй ангилал'}>
                              {entry.name || 'Нэргүй ангилал'}
                            </h3>

                            <p className="line-clamp-1 text-sm leading-relaxed text-slate-400">
                              {entry.description?.trim() || 'Тайлбар байхгүй'}
                            </p>

                            <div className="mt-1 flex min-w-0 flex-wrap items-center gap-2 text-xs text-slate-500">
                              <span className="inline-flex min-w-0 items-center rounded-full border border-slate-700 bg-slate-950/60 px-2.5 py-1">
                                <span className="truncate">{formatCategoryMeta(entry)}</span>
                              </span>
                              {entry.icon?.trim() ? (
                                <span className="inline-flex min-w-0 max-w-full items-center rounded-full border border-slate-700 bg-slate-950/60 px-2.5 py-1">
                                  <span className="truncate">{entry.icon.trim()}</span>
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 justify-start md:justify-end">
                          <button
                            type="button"
                            onClick={() => populateForm(entry)}
                            disabled={busy}
                            className={`inline-flex h-9 items-center justify-center rounded-full border px-4 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                              isEditing
                                ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                                : 'border-emerald-400/20 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                            }`}
                          >
                            <Pencil className="mr-2 h-4 w-4" />
                            Засах
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ id: entry.id, name: entry.name })}
                            disabled={busy}
                            className="inline-flex h-9 items-center justify-center rounded-full border border-red-400/20 bg-red-500/10 px-4 text-sm font-medium text-red-200 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Устгах
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : searchQuery.trim() ? (
              <EmptyState
                icon={<Search className="h-6 w-6" />}
                title="Хайлтад тохирох ангилал олдсонгүй."
                description="Хайлтын үгээ өөрчилж эсвэл шүүлтүүрээ цэвэрлээд дахин оролдоно уу."
              />
            ) : (
              <EmptyState
                icon={<SlidersHorizontal className="h-6 w-6" />}
                title="Одоогоор ангилал бүртгэгдээгүй байна."
                description="Шинэ ангилал нэмсний дараа энд жагсаалт харагдана."
              />
            )}
          </div>
        </div>
      </div>

      {deleteTarget ? (
        <ConfirmDialog
          title="Ангиллыг устгах уу?"
          description="Энэ үйлдлийг буцаах боломжгүй. Хэрэв энэ ангилалд үйлчилгээ бүртгэлтэй бол устгах боломжгүй байж болно."
          confirmLabel="Устгах"
          loading={actionLoadingId === deleteTarget.id}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void deleteCategory()}
        />
      ) : null}
    </div>
  );
}
