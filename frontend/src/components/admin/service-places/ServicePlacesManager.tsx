import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Flag,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { adminApi } from '../../../services/adminApi';
import type { AdminServicePlace } from '../../../types';

type ServicePlaceStatusFilter = 'all' | 'active' | 'inactive' | 'flagged';

type ServicePlaceFormState = {
  name: string;
  address: string;
  city: string;
  description: string;
  category: string;
  phone: string;
  employeesCount: string;
  googleMapsUrl: string;
  ownerId: string;
  imageUrl: string;
};

type ServicePlaceFormErrors = Partial<Record<keyof ServicePlaceFormState, string>>;

type DeleteTarget = {
  id: string;
  name: string;
};

const EMPTY_FORM: ServicePlaceFormState = {
  name: '',
  address: '',
  city: '',
  description: '',
  category: '',
  phone: '',
  employeesCount: '',
  googleMapsUrl: '',
  ownerId: '',
  imageUrl: '',
};

const STATUS_LABELS: Record<AdminServicePlace['status'], string> = {
  active: 'Идэвхтэй',
  inactive: 'Идэвхгүй',
  flagged: 'Шалгах шаардлагатай',
};

const STATUS_BADGE_CLASSES: Record<AdminServicePlace['status'], string> = {
  active: 'border-emerald-400/20 bg-emerald-500/10 text-emerald-200',
  inactive: 'border-slate-700 bg-slate-900/80 text-slate-300',
  flagged: 'border-amber-400/20 bg-amber-500/10 text-amber-200',
};

function translateMessage(message: string): string {
  const normalized = message.trim().toLowerCase();

  const map: Record<string, string> = {
    unauthorized: 'Энэ үйлдлийг хийх эрхгүй байна.',
    'service place not found': 'Үйлчилгээний газар олдсонгүй.',
    'failed to fetch service places': 'Үйлчилгээний газруудыг ачааллах үед алдаа гарлаа.',
    'failed to create service place': 'Үйлчилгээний газар хадгалах үед алдаа гарлаа.',
    'failed to update service place': 'Үйлчилгээний газар хадгалах үед алдаа гарлаа.',
    'failed to delete service place': 'Үйлчилгээний газар устгах үед алдаа гарлаа.',
    'failed to update service place status': 'Үйлчилгээний газрын төлөв шинэчлэх үед алдаа гарлаа.',
    'failed to update service place flag': 'Үйлчилгээний газрын тэмдэглэгээ шинэчлэх үед алдаа гарлаа.',
    'name, address and city are required': 'Нэр, хаяг, хот оруулах шаардлагатай.',
    'name cannot be empty': 'Нэр оруулна уу.',
    'address cannot be empty': 'Хаяг оруулна уу.',
    'city cannot be empty': 'Хот оруулна уу.',
    'employeescount must be a positive integer': 'Ажилтны тоо эерэг бүхэл тоо байна.',
    'status must be active, flagged, or inactive': 'Төлөв буруу байна.',
    'invalid status value': 'Төлөв буруу байна.',
    'invalid flag value': 'Тэмдэглэгээний утга буруу байна.',
  };

  if (map[normalized]) return map[normalized];

  if (normalized.includes('network') || normalized.includes('request failed')) {
    return 'Үйлчилгээний газруудыг ачааллах үед алдаа гарлаа.';
  }

  return message;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    return translateMessage(error.message || fallback);
  }

  return fallback;
}

function formatRating(value?: number | null): string {
  const rating = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return rating.toFixed(1);
}

function getStatusFilterLabel(value: ServicePlaceStatusFilter): string {
  switch (value) {
    case 'active':
      return 'Идэвхтэй';
    case 'inactive':
      return 'Идэвхгүй';
    case 'flagged':
      return 'Шалгах шаардлагатай';
    default:
      return 'Бүгд';
  }
}

function formatCount(value?: number | null): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '0';
  return value.toLocaleString('mn-MN');
}

function isValidMapsUrl(value: string): boolean {
  if (!value.trim()) return true;
  return /^https?:\/\/.+/i.test(value.trim());
}

function isValidPhone(value: string): boolean {
  if (!value.trim()) return true;
  return /^[+()0-9\s-]{6,20}$/.test(value.trim());
}

export default function ServicePlacesManager() {
  const [servicePlaces, setServicePlaces] = useState<AdminServicePlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ServicePlaceStatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [form, setForm] = useState<ServicePlaceFormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<ServicePlaceFormErrors>({});
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const formRef = useRef<HTMLDivElement | null>(null);

  const categories = useMemo(() => {
    const unique = new Set<string>();
    servicePlaces.forEach((place) => {
      const category = place.category?.trim();
      if (category) unique.add(category);
    });
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [servicePlaces]);

  const filteredServicePlaces = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return servicePlaces.filter((place) => {
      const matchesSearch =
        !query ||
        [place.name, place.address, place.city, place.description ?? '', place.category ?? '']
          .join(' ')
          .toLowerCase()
          .includes(query);

      const matchesStatus = statusFilter === 'all' || place.status === statusFilter;
      const matchesCategory = categoryFilter === 'all' || (place.category ?? '').trim() === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [categoryFilter, searchQuery, servicePlaces, statusFilter]);

  const clearTransientMessages = () => {
    setError('');
    setSuccess('');
  };

  const scrollToForm = () => {
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingServiceId(null);
    setFormErrors({});
  };

  const loadServicePlaces = useCallback(async () => {
    setLoading(true);
    clearTransientMessages();

    try {
      const payload = await adminApi.fetchServicePlaces();
      setServicePlaces(Array.isArray(payload) ? payload : []);
    } catch (err) {
      console.error('Failed to fetch service places:', err);
      setError(getErrorMessage(err, 'Үйлчилгээний газруудыг ачааллах үед алдаа гарлаа.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadServicePlaces();
  }, [loadServicePlaces]);

  const validateForm = (): boolean => {
    const nextErrors: ServicePlaceFormErrors = {};

    if (!form.name.trim()) nextErrors.name = 'Нэр оруулна уу';
    if (!form.address.trim()) nextErrors.address = 'Хаяг оруулна уу';
    if (!form.city.trim()) nextErrors.city = 'Хот оруулна уу';

    if (!isValidPhone(form.phone)) {
      nextErrors.phone = 'Утасны дугаар буруу байна';
    }

    if (form.employeesCount.trim()) {
      const value = Number(form.employeesCount.trim());
      if (!Number.isInteger(value) || value <= 0) {
        nextErrors.employeesCount = 'Ажилтны тоо зөв оруулна уу';
      }
    }

    if (!isValidMapsUrl(form.googleMapsUrl)) {
      nextErrors.googleMapsUrl = 'Google Maps холбоос буруу байна';
    }

    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const populateForm = (place: AdminServicePlace) => {
    setEditingServiceId(place.id);
    setForm({
      name: place.name ?? '',
      address: place.address ?? '',
      city: place.city ?? '',
      description: place.description ?? '',
      category: place.category ?? '',
      phone: place.phone ?? '',
      employeesCount: place.employeesCount?.toString() ?? '',
      googleMapsUrl: place.googleMapsUrl ?? '',
      ownerId: place.ownerId ?? '',
      imageUrl: place.imageUrl ?? '',
    });
    setFormErrors({});
    clearTransientMessages();
    scrollToForm();
  };

  const startCreateMode = () => {
    resetForm();
    clearTransientMessages();
    scrollToForm();
  };

  const saveServicePlace = async () => {
    if (!validateForm()) return;

    setActionLoadingId(editingServiceId ?? 'new-service-place');
    clearTransientMessages();

    const payload = {
      name: form.name.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      description: form.description.trim() || undefined,
      category: form.category.trim() || undefined,
      phone: form.phone.trim() || undefined,
      employeesCount: form.employeesCount.trim() ? Number(form.employeesCount.trim()) : undefined,
      googleMapsUrl: form.googleMapsUrl.trim() || undefined,
      ownerId: form.ownerId.trim() || undefined,
      imageUrl: form.imageUrl.trim() || undefined,
    };

    try {
      if (editingServiceId) {
        await adminApi.updateServicePlace(editingServiceId, payload);
        setSuccess('Үйлчилгээний газар амжилттай хадгалагдлаа.');
      } else {
        await adminApi.createServicePlace(payload);
        setSuccess('Үйлчилгээний газар амжилттай нэмэгдлээ.');
      }

      resetForm();
      await loadServicePlaces();
    } catch (err) {
      console.error('Failed to save service place:', err);
      setError(getErrorMessage(err, 'Үйлчилгээний газар хадгалах үед алдаа гарлаа.'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const deleteServicePlace = async (place: DeleteTarget) => {
    setActionLoadingId(place.id);
    clearTransientMessages();

    try {
      await adminApi.deleteServicePlace(place.id);
      setSuccess('Үйлчилгээний газар амжилттай устгагдлаа.');
      setDeleteTarget(null);
      await loadServicePlaces();
    } catch (err) {
      console.error('Failed to delete service place:', err);
      setError(getErrorMessage(err, 'Үйлчилгээний газар устгах үед алдаа гарлаа.'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const updateStatus = async (place: AdminServicePlace) => {
    const nextStatus: AdminServicePlace['status'] = place.status === 'active' ? 'inactive' : 'active';
    setActionLoadingId(place.id);
    clearTransientMessages();

    try {
      await adminApi.updateServicePlaceStatus(place.id, nextStatus);
      setSuccess(nextStatus === 'active' ? 'Үйлчилгээний газар идэвхжлээ.' : 'Үйлчилгээний газар идэвхгүй боллоо.');
      await loadServicePlaces();
    } catch (err) {
      console.error('Failed to update service place status:', err);
      setError(getErrorMessage(err, 'Үйлчилгээний газрын төлөв шинэчлэх үед алдаа гарлаа.'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const toggleFlag = async (place: AdminServicePlace) => {
    setActionLoadingId(place.id);
    clearTransientMessages();

    try {
      await adminApi.updateServicePlaceFlag(place.id, place.status !== 'flagged');
      setSuccess(place.status === 'flagged' ? 'Тэмдэглэгээ цуцлагдлаа.' : 'Үйлчилгээний газар тэмдэглэгдлээ.');
      await loadServicePlaces();
    } catch (err) {
      console.error('Failed to toggle service place flag:', err);
      setError(getErrorMessage(err, 'Үйлчилгээний газрын тэмдэглэгээ шинэчлэх үед алдаа гарлаа.'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const renderFieldError = (key: keyof ServicePlaceFormState) => {
    const message = formErrors[key];
    if (!message) return null;
    return <p className="mt-2 text-sm text-red-300">{message}</p>;
  };

  const renderStatusBadge = (status: AdminServicePlace['status']) => (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_BADGE_CLASSES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );

  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-emerald-300/80">Admin Dashboard</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Үйлчилгээний газрууд</h1>
            <p className="mt-3 max-w-4xl text-sm leading-relaxed text-slate-400">
              Үйлчилгээний газрын мэдээллийг нэмэх, засах, төлөв өөрчлөх болон хянах боломжтой.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void loadServicePlaces()}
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
              <ChevronRight className="h-4 w-4" />
              + Шинэ нэмэх
            </button>
          </div>
        </div>

        {(success || error) && (
          <div className="mt-5 space-y-3">
            {success ? (
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{success}</span>
                </div>
              </div>
            ) : null}

            {error ? (
              <div className="rounded-2xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-300">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  <span>{error}</span>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.45fr]">
        <div
          ref={formRef}
          className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">
                {editingServiceId ? 'Засах горим' : 'Шинэ үйлчилгээний газар'}
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">
                {editingServiceId ? 'Үйлчилгээний газар засах' : 'Үйлчилгээний газар нэмэх'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Шаардлагатай талбаруудыг бөглөж, мэдээллээ хадгална уу.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3 text-slate-300">
              <Building2 className="h-5 w-5" />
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
                placeholder="Жишээ: Telfresh Salon"
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
              />
              {renderFieldError('name')}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">
                Хаяг <span className="text-emerald-300">*</span>
              </label>
              <input
                value={form.address}
                onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
                placeholder="Жишээ: СБД, 1-р хороо, Энхтайваны өргөн чөлөө"
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
              />
              {renderFieldError('address')}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">
                  Хот <span className="text-emerald-300">*</span>
                </label>
                <input
                  value={form.city}
                  onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                  placeholder="Жишээ: Улаанбаатар"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                />
                {renderFieldError('city')}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">Ангилал</label>
                <input
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  placeholder="Жишээ: salon"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">Тайлбар</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Үйлчилгээний газрын онцлог, тайлбар мэдээлэл..."
                className="min-h-[120px] w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">Утас</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                  placeholder="Жишээ: +976 9911 2233"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                />
                {renderFieldError('phone')}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">Ажилтны тоо</label>
                <input
                  value={form.employeesCount}
                  onChange={(e) => setForm((prev) => ({ ...prev, employeesCount: e.target.value }))}
                  placeholder="Жишээ: 8"
                  inputMode="numeric"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                />
                {renderFieldError('employeesCount')}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">Google Maps холбоос</label>
              <input
                value={form.googleMapsUrl}
                onChange={(e) => setForm((prev) => ({ ...prev, googleMapsUrl: e.target.value }))}
                placeholder="https://maps.google.com/..."
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
              />
              {renderFieldError('googleMapsUrl')}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">Зураг URL</label>
              <input
                value={form.imageUrl}
                onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                placeholder="https://..."
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-200">Owner ID</label>
              <input
                value={form.ownerId}
                onChange={(e) => setForm((prev) => ({ ...prev, ownerId: e.target.value }))}
                placeholder="Admin эсвэл эзэмшигчийн ID"
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
              />
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={saveServicePlace}
                disabled={actionLoadingId === (editingServiceId ?? 'new-service-place')}
                className="inline-flex min-w-[180px] items-center justify-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionLoadingId === (editingServiceId ?? 'new-service-place') ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {actionLoadingId === (editingServiceId ?? 'new-service-place')
                  ? 'Хадгалж байна...'
                  : editingServiceId
                    ? 'Өөрчлөлт хадгалах'
                    : 'Үйлчилгээний газар нэмэх'}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-700 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-600 hover:bg-slate-800/80"
              >
                Болих
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Жагсаалт</p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">Үйлчилгээний газруудын хяналт</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Search, төлөв, ангиллаар шүүх боломжтой. Жагсаалт дотроо scroll хийнэ.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadServicePlaces()}
              className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-slate-700 hover:bg-slate-800/80"
            >
              <RefreshCw className={loading ? 'h-4 w-4 animate-spin text-emerald-300' : 'h-4 w-4 text-emerald-300'} />
              Шинэчлэх
            </button>
          </div>

          <div className="mt-5 grid gap-3 xl:grid-cols-[1.3fr_0.7fr_0.7fr]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Нэр, хот, хаягаар хайх..."
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 py-3 pl-11 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
              />
            </div>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ServicePlaceStatusFilter)}
                className="w-full appearance-none rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 pr-10 text-sm text-white outline-none focus:border-emerald-400"
              >
                <option value="all">Бүгд</option>
                <option value="active">Идэвхтэй</option>
                <option value="inactive">Идэвхгүй</option>
                <option value="flagged">Шалгах шаардлагатай</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            </div>

            <div className="relative">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full appearance-none rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 pr-10 text-sm text-white outline-none focus:border-emerald-400"
              >
                <option value="all">Бүх ангилал</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1">
              {filteredServicePlaces.length} үйлчилгээний газар
            </span>
            <span className="rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1">
              Төлөв: {getStatusFilterLabel(statusFilter)}
            </span>
            {categoryFilter !== 'all' ? (
              <span className="rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1">
                Ангилал: {categoryFilter}
              </span>
            ) : null}
          </div>

          <div className="mt-5 max-h-[calc(100vh-390px)] overflow-y-auto pr-1">
            {loading ? (
              <div className="flex min-h-[240px] items-center justify-center rounded-[1.5rem] border border-dashed border-slate-800 bg-slate-950/60 text-slate-400">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-emerald-300" />
                Ачаалж байна...
              </div>
            ) : filteredServicePlaces.length ? (
              <div className="space-y-3">
                {filteredServicePlaces.map((entry) => {
                  const isEditing = editingServiceId === entry.id;
                  const isBusy = actionLoadingId === entry.id;

                  return (
                    <div
                      key={entry.id}
                      className="group rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-4 transition hover:border-emerald-400/20 hover:bg-slate-900/90 hover:shadow-lg hover:shadow-emerald-950/10"
                    >
                      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="min-w-0 truncate text-lg font-semibold text-white">{entry.name}</h3>
                            {renderStatusBadge(entry.status)}
                            {entry.imageUrl ? (
                              <span className="rounded-full border border-slate-700 bg-slate-950/80 px-3 py-1 text-xs text-slate-400">
                                Зурагтай
                              </span>
                            ) : null}
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-400">
                            <span className="inline-flex items-center gap-2">
                              <MapPin className="h-4 w-4 text-emerald-300" />
                              {entry.city || 'Хот тодорхойгүй'} · {entry.address || 'Хаяг оруулаагүй'}
                            </span>
                            {entry.phone ? (
                              <span className="inline-flex items-center gap-2">
                                <Phone className="h-4 w-4 text-slate-500" />
                                {entry.phone}
                              </span>
                            ) : null}
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            <span className="rounded-full border border-slate-800 bg-slate-950/80 px-3 py-1">
                              {getStatusFilterLabel(entry.status)}
                            </span>
                            <span className="rounded-full border border-slate-800 bg-slate-950/80 px-3 py-1">
                              {formatCount(entry.stats?.serviceCount)} үйлчилгээ
                            </span>
                            <span className="rounded-full border border-slate-800 bg-slate-950/80 px-3 py-1">
                              {formatRating(entry.stats?.averageRating)} ★
                            </span>
                            <span className="rounded-full border border-slate-800 bg-slate-950/80 px-3 py-1">
                              {formatCount(entry.stats?.reviewCount)} сэтгэгдэл
                            </span>
                            <span className="rounded-full border border-slate-800 bg-slate-950/80 px-3 py-1">
                              {formatCount(entry.stats?.bookingCount)} захиалга
                            </span>
                          </div>

                          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-400">
                            {entry.description || 'Тайлбар оруулаагүй'}
                          </p>

                          {entry.googleMapsUrl ? (
                            <a
                              href={entry.googleMapsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-3 inline-flex items-center gap-2 text-sm text-emerald-300 transition hover:text-emerald-200"
                            >
                              Google Maps холбоос
                              <ChevronRight className="h-4 w-4" />
                            </a>
                          ) : null}
                        </div>

                        <div className="flex shrink-0 flex-wrap gap-2 xl:justify-end">
                          <button
                            type="button"
                            title="Худал эсвэл зохисгүй мэдээлэл гэж тэмдэглэх"
                            onClick={() => void toggleFlag(entry)}
                            disabled={isBusy}
                            className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-500/10 px-3 py-2 text-sm font-medium text-amber-200 transition hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isBusy && actionLoadingId === entry.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Flag className="h-4 w-4" />
                            )}
                            {entry.status === 'flagged' ? 'Flag цуцлах' : 'Flag'}
                          </button>

                          <button
                            type="button"
                            title={entry.status === 'active' ? 'Үйлчилгээний газрыг идэвхгүй болгох' : 'Үйлчилгээний газрыг идэвхжүүлэх'}
                            onClick={() => void updateStatus(entry)}
                            disabled={isBusy}
                            className="inline-flex items-center gap-2 rounded-full border border-sky-400/20 bg-sky-500/10 px-3 py-2 text-sm font-medium text-sky-200 transition hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isBusy && actionLoadingId === entry.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" />
                            )}
                            {entry.status === 'active' ? 'Идэвхгүй болгох' : 'Идэвхжүүлэх'}
                          </button>

                          <button
                            type="button"
                            title="Үйлчилгээний газар засах"
                            onClick={() => populateForm(entry)}
                            disabled={isBusy}
                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                              isEditing
                                ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                                : 'border-emerald-400/20 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                            }`}
                          >
                            <Pencil className="h-4 w-4" />
                            Засах
                          </button>

                          <button
                            type="button"
                            title="Үйлчилгээний газрыг устгах"
                            onClick={() => setDeleteTarget({ id: entry.id, name: entry.name })}
                            disabled={isBusy}
                            className="inline-flex items-center gap-2 rounded-full border border-red-400/20 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-200 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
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
              <div className="flex min-h-[260px] flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-slate-800 bg-slate-950/60 px-6 py-10 text-center">
                <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-3xl border border-slate-800 bg-slate-900/90 text-slate-300">
                  <Building2 className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-semibold text-white">Одоогоор бүртгэлтэй үйлчилгээний газар алга.</h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
                  Шинэ үйлчилгээний газар нэмэх эсвэл хайлт, filter-ээ цэвэрлээд үзнэ үү.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4 py-6 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-[2rem] border border-slate-800 bg-slate-950 p-6 shadow-2xl shadow-slate-950/50">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-300/80">Устгах баталгаажуулалт</p>
                <h3 className="mt-3 text-2xl font-semibold text-white">Үйлчилгээний газрыг устгах уу?</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  <span className="text-slate-200">{deleteTarget.name}</span> үйлчилгээг устгах гэж байна.
                  Энэ үйлдлийг буцаах боломжгүй.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border border-slate-800 bg-slate-900/80 p-2 text-slate-300 transition hover:border-slate-700 hover:bg-slate-800/80"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-600 hover:bg-slate-800/80"
              >
                Болих
              </button>

              <button
                type="button"
                onClick={() => void deleteServicePlace(deleteTarget)}
                disabled={actionLoadingId === deleteTarget.id}
                className="inline-flex items-center gap-2 rounded-full border border-red-400/20 bg-red-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionLoadingId === deleteTarget.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                Устгах
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
