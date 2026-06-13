import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BadgeInfo,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldX,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { adminApi } from '../../../services/adminApi';
import { getSafeImageSrc, isSafeImageSrc } from '../../../utils/image';
import type { AdminAdvertisement } from '../../../types';

type AdvertisementStatus = 'pending' | 'approved' | 'rejected' | 'inactive' | 'archived';

type AdvertisementFormState = {
  businessId: string;
  title: string;
  description: string;
  imageUrl: string;
  targetUrl: string;
  status: AdvertisementStatus;
  viewsCount: string;
};

type SortKey = 'latest' | 'views' | 'title';

type DeleteTarget = {
  id: string;
  title: string;
};

type ToastTone = 'success' | 'error';

const EMPTY_FORM: AdvertisementFormState = {
  businessId: '',
  title: '',
  description: '',
  imageUrl: '',
  targetUrl: '',
  status: 'pending',
  viewsCount: '0',
};

const STATUS_LABELS: Record<AdvertisementStatus, string> = {
  pending: 'Хүлээгдэж байна',
  approved: 'Батлагдсан',
  rejected: 'Татгалзсан',
  inactive: 'Идэвхгүй',
  archived: 'Архивласан',
};

const STATUS_BADGES: Record<AdvertisementStatus, string> = {
  pending: 'border-amber-400/20 bg-amber-500/10 text-amber-200',
  approved: 'border-emerald-400/20 bg-emerald-500/10 text-emerald-200',
  rejected: 'border-rose-400/20 bg-rose-500/10 text-rose-200',
  inactive: 'border-slate-700 bg-slate-900/80 text-slate-300',
  archived: 'border-cyan-400/20 bg-cyan-500/10 text-cyan-200',
};

const SORT_LABELS: Record<SortKey, string> = {
  latest: 'Сүүлд нэмэгдсэн',
  views: 'Их үзэлттэй',
  title: 'Гарчгаар',
};

const STATUS_FILTER_OPTIONS: Array<{ value: 'all' | AdvertisementStatus; label: string }> = [
  { value: 'all', label: 'Бүгд' },
  { value: 'pending', label: 'Хүлээгдэж байна' },
  { value: 'approved', label: 'Батлагдсан' },
  { value: 'rejected', label: 'Татгалзсан' },
  { value: 'inactive', label: 'Идэвхгүй' },
  { value: 'archived', label: 'Архивласан' },
];

function translateError(message: string): string {
  const normalized = message.trim().toLowerCase();

  const map: Record<string, string> = {
    unauthorized: 'Энэ үйлдлийг хийх эрхгүй байна.',
    'failed to fetch advertisements': 'Зар сурталчилгааны мэдээлэл ачааллах үед алдаа гарлаа.',
    'failed to create advertisement': 'Зар сурталчилгаа нэмэх үед алдаа гарлаа.',
    'failed to update advertisement': 'Зар сурталчилгаа хадгалах үед алдаа гарлаа.',
    'failed to update advertisement status': 'Зар сурталчилгааны төлөв шинэчлэх үед алдаа гарлаа.',
    'failed to approve advertisement': 'Зар сурталчилгаа батлах үед алдаа гарлаа.',
    'failed to delete advertisement': 'Зар сурталчилгаа устгах үед алдаа гарлаа.',
    'advertisement not found': 'Зар сурталчилгаа олдсонгүй.',
    'title cannot be empty': 'Гарчиг оруулна уу.',
    'description cannot be empty': 'Тайлбар оруулна уу.',
    'viewscount must be a non-negative integer': 'Үзэлтийн тоо зөв оруулна уу.',
    'invalid advertisement status': 'Төлөв буруу байна.',
    'request failed': 'Хүсэлт амжилтгүй боллоо.',
  };

  if (map[normalized]) return map[normalized];

  if (normalized.includes('network')) {
    return 'Зар сурталчилгааны мэдээлэл ачааллах үед алдаа гарлаа.';
  }

  return message;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    return translateError(error.message || fallback);
  }

  return fallback;
}

function formatDate(value?: string | Date): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? new Date(value) : value;
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('mn-MN');
}

function isValidHttpUrl(value: string): boolean {
  return value.trim().length === 0 || isSafeImageSrc(value);
}

function isNonNegativeInteger(value: string): boolean {
  if (!value.trim()) return false;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0;
}

function getStatusTone(status: AdvertisementStatus): string {
  return STATUS_BADGES[status];
}

function EmptyState() {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-slate-800 bg-slate-950/60 px-6 py-10 text-center">
      <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl border border-slate-800 bg-slate-900/90 text-slate-300 shadow-[0_14px_0_0_rgba(0,0,0,0.35)]">
        <BadgeInfo className="h-6 w-6" />
      </div>
      <h4 className="mt-4 text-lg font-semibold text-white">Одоогоор зар сурталчилгаа бүртгэгдээгүй байна.</h4>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
        Шинэ зар нэмсний дараа энд жагсаалт харагдана.
      </p>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-4">
      <div className="flex gap-4">
        <div className="h-28 w-40 animate-pulse rounded-2xl bg-slate-800/70" />
        <div className="min-w-0 flex-1 space-y-3">
          <div className="h-4 w-40 animate-pulse rounded-full bg-slate-800/70" />
          <div className="h-3 w-full animate-pulse rounded-full bg-slate-800/70" />
          <div className="h-3 w-3/4 animate-pulse rounded-full bg-slate-800/70" />
          <div className="h-8 w-32 animate-pulse rounded-full bg-slate-800/70" />
        </div>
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 px-4 py-6 backdrop-blur-sm">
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
            <ChevronLeft className="h-4 w-4 rotate-90" />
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

function StatusBadge({ status }: { status: AdvertisementStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${getStatusTone(status)}`}>
      {STATUS_LABELS[status]}
    </span>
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

export default function AdminAdvertisementsPanel() {
  const [advertisements, setAdvertisements] = useState<AdminAdvertisement[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AdvertisementStatus>('all');
  const [sortKey, setSortKey] = useState<SortKey>('latest');
  const [editingAdId, setEditingAdId] = useState<string | null>(null);
  const [form, setForm] = useState<AdvertisementFormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof AdvertisementFormState, string>>>({});
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const formRef = useRef<HTMLDivElement | null>(null);
  const loadTimerRef = useRef<number | null>(null);

  const loadAdvertisements = async (params?: { q?: string; status?: string }) => {
    setLoading(true);
    setError('');
    try {
      const payload = await adminApi.fetchAdvertisements(params);
      setAdvertisements(Array.isArray(payload) ? payload : []);
    } catch (err) {
      setError(getErrorMessage(err, 'Зар сурталчилгааны мэдээлэл ачааллах үед алдаа гарлаа.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (loadTimerRef.current) {
      window.clearTimeout(loadTimerRef.current);
    }

    loadTimerRef.current = window.setTimeout(() => {
      void loadAdvertisements({
        q: searchQuery.trim() || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      });
    }, 250);

    return () => {
      if (loadTimerRef.current) {
        window.clearTimeout(loadTimerRef.current);
      }
    };
  }, [searchQuery, statusFilter]);

  const filteredAdvertisements = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const matchesQuery = (ad: AdminAdvertisement) => {
      if (!query) return true;
      return [ad.title, ad.description, ad.targetUrl ?? '', ad.status]
        .join(' ')
        .toLowerCase()
        .includes(query);
    };

    const sorted = [...advertisements]
      .filter(matchesQuery)
      .filter((ad) => statusFilter === 'all' || ad.status === statusFilter)
      .sort((a, b) => {
        if (sortKey === 'views') return (b.viewsCount ?? 0) - (a.viewsCount ?? 0);
        if (sortKey === 'title') return (a.title || '').localeCompare(b.title || '');
        return new Date(b.updatedAt as string | Date).getTime() - new Date(a.updatedAt as string | Date).getTime();
      });

    return sorted;
  }, [advertisements, searchQuery, sortKey, statusFilter]);

  const clearMessages = () => {
    setError('');
    setSuccess('');
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingAdId(null);
    setFormErrors({});
  };

  const scrollToForm = () => {
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const populateForm = (ad: AdminAdvertisement) => {
    setEditingAdId(ad.id);
    setForm({
      businessId: ad.businessId ?? '',
      title: ad.title ?? '',
      description: ad.description ?? '',
      imageUrl: ad.imageUrl ?? '',
      targetUrl: ad.targetUrl ?? '',
      status: ad.status,
      viewsCount: String(ad.viewsCount ?? 0),
    });
    setFormErrors({});
    clearMessages();
    scrollToForm();
  };

  const validateForm = () => {
    const nextErrors: Partial<Record<keyof AdvertisementFormState, string>> = {};

    if (!form.businessId.trim()) nextErrors.businessId = 'Business ID оруулна уу';
    if (!form.title.trim()) nextErrors.title = 'Гарчиг оруулна уу';
    if (!form.description.trim()) nextErrors.description = 'Тайлбар оруулна уу';

    if (form.imageUrl.trim() && !isValidHttpUrl(form.imageUrl)) {
      nextErrors.imageUrl = 'Зөв холбоос оруулна уу';
    }

    if (form.targetUrl.trim() && !isValidHttpUrl(form.targetUrl)) {
      nextErrors.targetUrl = 'Зөв холбоос оруулна уу';
    }

    if (!isNonNegativeInteger(form.viewsCount)) {
      nextErrors.viewsCount = 'Үзэлтийн тоо зөв оруулна уу';
    }

    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const submitForm = async () => {
    if (!validateForm()) return;

    setActionLoadingId(editingAdId ?? 'create');
    clearMessages();

    const payload = {
      businessId: form.businessId.trim(),
      title: form.title.trim(),
      description: form.description.trim(),
      imageUrl: form.imageUrl.trim() || null,
      targetUrl: form.targetUrl.trim() || null,
      status: form.status,
      viewsCount: Number(form.viewsCount),
    };

    try {
      if (editingAdId) {
        await adminApi.updateAdvertisement(editingAdId, payload);
        setSuccess('Зар сурталчилгаа амжилттай шинэчлэгдлээ.');
      } else {
        await adminApi.createAdvertisement(payload);
        setSuccess('Зар сурталчилгаа амжилттай нэмэгдлээ.');
      }

      resetForm();
      await loadAdvertisements({
        q: searchQuery.trim() || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Зар сурталчилгаа хадгалах үед алдаа гарлаа.'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const updateStatus = async (id: string, status: AdvertisementStatus, successMessage: string) => {
    setActionLoadingId(id);
    clearMessages();

    try {
      if (status === 'approved') {
        await adminApi.approveAdvertisement(id);
      } else {
        await adminApi.updateAdvertisementStatus(id, status);
      }

      setSuccess(successMessage);
      await loadAdvertisements({
        q: searchQuery.trim() || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Зар сурталчилгааны төлөв шинэчлэх үед алдаа гарлаа.'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const deleteAdvertisement = async () => {
    if (!deleteTarget) return;

    setActionLoadingId(deleteTarget.id);
    clearMessages();

    try {
      await adminApi.deleteAdvertisement(deleteTarget.id);
      setSuccess('Зар сурталчилгаа амжилттай устгагдлаа.');
      setDeleteTarget(null);
      await loadAdvertisements({
        q: searchQuery.trim() || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Зар сурталчилгаа устгах үед алдаа гарлаа.'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const startCreateMode = () => {
    resetForm();
    clearMessages();
    scrollToForm();
  };

  const refresh = () => {
    void loadAdvertisements({
      q: searchQuery.trim() || undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
    });
  };

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-transparent to-teal-500/10 opacity-80" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-10 top-3 h-28 w-28 rounded-full bg-emerald-400/10 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute bottom-0 left-10 h-20 w-20 rounded-full bg-teal-400/10 blur-3xl" aria-hidden="true" />

        <div className="relative flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-emerald-300/80">Админ самбар</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Зар сурталчилгаа</h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-400">
              Зар сурталчилгааг нэмэх, засах, батлах, устгах болон төлөвийг удирдах боломжтой.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={refresh}
              className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-700 hover:bg-slate-800/80"
            >
              <RefreshCw className={loading ? 'h-4 w-4 animate-spin text-emerald-300' : 'h-4 w-4 text-emerald-300'} />
              Шинэчлэх
            </button>

            <button
              type="button"
              onClick={startCreateMode}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              + Шинэ зар нэмэх
            </button>
          </div>
        </div>

        <div className="relative mt-5 space-y-3">
          {success ? <Banner tone="success" message={success} onClear={() => setSuccess('')} /> : null}
          {error ? <Banner tone="error" message={error} onClear={() => setError('')} /> : null}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.45fr]">
        <div ref={formRef} className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
                {editingAdId ? 'Засах горим' : 'Шинэ зар'}
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">
                {editingAdId ? 'Зар сурталчилгаа засах' : 'Шинэ зар'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Мэдээллээ бөглөж хадгалаарай. Хадгалсны дараа жагсаалт автоматаар шинэчлэгдэнэ.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3 text-slate-300">
              <Sparkles className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-6 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">Business ID</label>
                <input
                  value={form.businessId}
                  onChange={(e) => setForm((prev) => ({ ...prev, businessId: e.target.value }))}
                  placeholder="Бизнесийн ID оруулна уу"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                />
                {formErrors.businessId ? <p className="mt-2 text-sm text-rose-300">{formErrors.businessId}</p> : null}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">Гарчиг</label>
                <input
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="Зарын гарчиг оруулна уу"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                />
                {formErrors.title ? <p className="mt-2 text-sm text-rose-300">{formErrors.title}</p> : null}
              </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">Тайлбар</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Зарын тайлбар оруулна уу"
                className="min-h-[120px] w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
              />
              {formErrors.description ? <p className="mt-2 text-sm text-rose-300">{formErrors.description}</p> : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">Зургийн холбоос</label>
                <input
                  value={form.imageUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                  placeholder="Зургийн холбоос оруулна уу"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                />
                {formErrors.imageUrl ? <p className="mt-2 text-sm text-rose-300">{formErrors.imageUrl}</p> : null}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">Холбоос</label>
                <input
                  value={form.targetUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, targetUrl: e.target.value }))}
                  placeholder="Дарахад шилжих холбоос оруулна уу"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                />
                {formErrors.targetUrl ? <p className="mt-2 text-sm text-rose-300">{formErrors.targetUrl}</p> : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">Төлөв</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value as AdvertisementStatus }))}
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none focus:border-emerald-400"
                >
                  {STATUS_FILTER_OPTIONS.filter((option) => option.value !== 'all').map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-slate-500">
                  Backend рүү хадгалахдаа хуучин value явна: pending / approved / rejected / inactive / archived
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">Үзэлт</label>
                <input
                  value={form.viewsCount}
                  onChange={(e) => setForm((prev) => ({ ...prev, viewsCount: e.target.value }))}
                  placeholder="Үзэлтийн тоо зөв оруулна уу"
                  inputMode="numeric"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                />
                {formErrors.viewsCount ? <p className="mt-2 text-sm text-rose-300">{formErrors.viewsCount}</p> : null}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={submitForm}
                disabled={actionLoadingId === (editingAdId ?? 'create')}
                className="inline-flex min-w-[180px] items-center justify-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionLoadingId === (editingAdId ?? 'create') ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : editingAdId ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {actionLoadingId === (editingAdId ?? 'create')
                  ? 'Хадгалж байна...'
                  : editingAdId
                    ? 'Өөрчлөлт хадгалах'
                    : 'Зар нэмэх'}
              </button>

              {editingAdId ? (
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
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">Зар сурталчилгааны хяналт</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Хайлт, төлөв, эрэмбээр шүүж, item бүр дээр шууд үйлдэл хийнэ.
              </p>
            </div>

            <button
              type="button"
              onClick={refresh}
              className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-slate-700 hover:bg-slate-800/80"
            >
              <RefreshCw className={loading ? 'h-4 w-4 animate-spin text-emerald-300' : 'h-4 w-4 text-emerald-300'} />
              Шинэчлэх
            </button>
          </div>

          <div className="mt-5 grid gap-3 xl:grid-cols-[1.2fr_0.7fr_0.7fr]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Гарчиг, тайлбараар хайх..."
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 py-3 pl-11 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
              />
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | AdvertisementStatus)}
                className="w-full appearance-none rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 pr-10 text-sm text-white outline-none focus:border-emerald-400"
              >
                {STATUS_FILTER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronRight className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            </div>

            <div className="relative">
              <select
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
                className="w-full appearance-none rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 pr-10 text-sm text-white outline-none focus:border-emerald-400"
              >
                {Object.entries(SORT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronRight className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1">
              {filteredAdvertisements.length} зар сурталчилгаа
            </span>
            <span className="rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1">
              Төлөв: {statusFilter === 'all' ? 'Бүгд' : STATUS_LABELS[statusFilter]}
            </span>
            <span className="rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1">
              Эрэмбэ: {SORT_LABELS[sortKey]}
            </span>
          </div>

          <div className="mt-5 max-h-[calc(100vh-385px)] overflow-y-auto pr-1">
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index}>
                    <SkeletonCard />
                  </div>
                ))}
              </div>
            ) : filteredAdvertisements.length ? (
              <div className="space-y-3">
                {filteredAdvertisements.map((entry) => {
                  const busy = actionLoadingId === entry.id;
                  const showApprove = entry.status === 'pending' || entry.status === 'rejected' || entry.status === 'inactive';
                  const showReject = entry.status !== 'rejected';
                  const showPending = entry.status !== 'pending';
                  const toggleInactive = entry.status === 'inactive' ? 'active' : 'inactive';

                  return (
                    <div
                      key={entry.id}
                      className="group rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-4 transition hover:border-emerald-400/20 hover:bg-slate-900/90 hover:shadow-lg hover:shadow-emerald-950/10"
                    >
                      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="min-w-0 truncate text-lg font-semibold text-white">
                              {entry.title?.trim() || 'Гарчиггүй зар'}
                            </h3>
                            <StatusBadge status={entry.status} />
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-400">
                            <span className="inline-flex items-center gap-2">
                              <BadgeInfo className="h-4 w-4 text-emerald-300" />
                              {entry.targetUrl ? (
                                <a href={entry.targetUrl} target="_blank" rel="noreferrer" className="truncate text-emerald-300 transition hover:text-emerald-200">
                                  {entry.targetUrl}
                                </a>
                              ) : (
                                'Холбоос байхгүй'
                              )}
                            </span>
                            <span className="inline-flex items-center gap-2">
                              <ShieldCheck className="h-4 w-4 text-slate-500" />
                              {entry.viewsCount ?? 0} үзэлт
                            </span>
                            <span className="inline-flex items-center gap-2">
                              <ShieldX className="h-4 w-4 text-slate-500" />
                              {formatDate(entry.updatedAt)}
                            </span>
                          </div>

                          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-400">
                            {entry.description?.trim() || 'Тайлбар байхгүй'}
                          </p>

                          <div className="mt-4 flex gap-4">
                            <div className="h-24 w-36 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/80">
                              {entry.imageUrl ? (
                                <img
                                  src={getSafeImageSrc(entry.imageUrl)}
                                  alt={entry.title || 'Зарын зураг'}
                                  className="h-full w-full object-cover"
                                  onError={(e) => {
                                    const target = e.currentTarget;
                                    target.style.display = 'none';
                                  }}
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-slate-500">
                                  <ImageOff className="h-6 w-6" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                              <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Нэмэлт мэдээлэл</p>
                              <div className="mt-3 grid gap-2 text-sm text-slate-300 sm:grid-cols-2">
                                <p>Үзэлт: {entry.viewsCount ?? 0}</p>
                                <p>Төлөв: {STATUS_LABELS[entry.status]}</p>
                                <p>Үүсгэсэн: {formatDate(entry.createdAt)}</p>
                                <p>Шинэчилсэн: {formatDate(entry.updatedAt)}</p>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap gap-2 xl:justify-end">
                          {showApprove ? (
                            <button
                              type="button"
                              onClick={() =>
                                void updateStatus(
                                  entry.id,
                                  'approved',
                                  'Зар сурталчилгаа батлагдлаа.'
                                )
                              }
                              disabled={busy}
                              className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {busy && actionLoadingId === entry.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                              Батлах
                            </button>
                          ) : null}

                          {showReject ? (
                            <button
                              type="button"
                              onClick={() =>
                                void updateStatus(
                                  entry.id,
                                  'rejected',
                                  'Зар сурталчилгааг татгалзсан төлөвт шилжүүллээ.'
                                )
                              }
                              disabled={busy}
                              className="inline-flex items-center gap-2 rounded-full border border-rose-400/20 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <ShieldX className="h-4 w-4" />
                              Татгалзах
                            </button>
                          ) : null}

                          {showPending ? (
                            <button
                              type="button"
                              onClick={() =>
                                void updateStatus(
                                  entry.id,
                                  'pending',
                                  'Зар сурталчилгаа хүлээгдэж буй төлөвт шилжлээ.'
                                )
                              }
                              disabled={busy}
                              className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-500/10 px-3 py-2 text-sm font-medium text-amber-200 transition hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <BadgeInfo className="h-4 w-4" />
                              Хүлээгдэж байна
                            </button>
                          ) : null}

                          <button
                            type="button"
                            onClick={() =>
                              void updateStatus(
                                entry.id,
                                toggleInactive as AdvertisementStatus,
                                toggleInactive === 'inactive'
                                  ? 'Зар сурталчилгаа идэвхгүй боллоо.'
                                  : 'Зар сурталчилгаа идэвхжлээ.'
                              )
                            }
                            disabled={busy}
                            className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {toggleInactive === 'inactive' ? 'Идэвхгүй болгох' : 'Идэвхжүүлэх'}
                          </button>

                          <button
                            type="button"
                            onClick={() => populateForm(entry)}
                            disabled={busy}
                            className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-500/10 px-3 py-2 text-sm font-medium text-cyan-200 transition hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Pencil className="h-4 w-4" />
                            Засах
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ id: entry.id, title: entry.title })}
                            disabled={busy}
                            className="inline-flex items-center gap-2 rounded-full border border-rose-400/20 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-200 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                            Устгах
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState />
            )}
          </div>
        </div>
      </div>

      {deleteTarget ? (
        <ConfirmDialog
          title="Зар сурталчилгааг устгах уу?"
          description={`"${deleteTarget.title || 'Гарчиггүй зар'}" -г устгах гэж байна. Энэ үйлдлийг буцаах боломжгүй.`}
          confirmLabel="Устгах"
          loading={actionLoadingId === deleteTarget.id}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void deleteAdvertisement()}
        />
      ) : null}
    </div>
  );
}
