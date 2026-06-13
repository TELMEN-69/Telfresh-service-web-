import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Clock3,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { shiftsApi, teamApi } from '../services/api';
import { TeamMember, WorkShift } from '../types';

type ShiftFormState = {
  title: string;
  teamMemberId: string;
  serviceId: string;
  date: string;
  startTime: string;
  endTime: string;
  note: string;
  status: 'active' | 'inactive';
};

function emptyForm(): ShiftFormState {
  const today = new Date().toISOString().slice(0, 10);

  return {
    title: '',
    teamMemberId: '',
    serviceId: '',
    date: today,
    startTime: '10:00',
    endTime: '19:00',
    note: '',
    status: 'active',
  };
}

function formatDate(value?: string | Date | null): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('mn-MN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateInput(value?: string | Date | null): string {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

function formatShiftRange(startTime: string, endTime: string): string {
  return `${startTime} - ${endTime}`;
}

export default function ScheduledShiftsPage() {
  const { currentBusiness } = useAppContext();

  const businessId = currentBusiness?.id ?? null;
  const businessServices = useMemo(() => currentBusiness?.services ?? [], [currentBusiness?.services]);

  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [shifts, setShifts] = useState<WorkShift[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<WorkShift | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkShift | null>(null);
  const [form, setForm] = useState<ShiftFormState>(emptyForm());

  const teamNameMap = useMemo(() => {
    return new Map(teamMembers.map((member) => [member.id, member.name]));
  }, [teamMembers]);

  const serviceNameMap = useMemo(() => {
    return new Map(businessServices.map((service) => [service.id, service.name]));
  }, [businessServices]);

  const filteredShifts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return shifts;

    return shifts.filter((shift) => {
      const haystack = [
        shift.title,
        shift.teamMemberName ?? '',
        shift.serviceName ?? '',
        shift.note ?? '',
        shift.status ?? '',
        shift.startTime,
        shift.endTime,
        formatDate(shift.date),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [search, shifts]);

  const loadData = async () => {
    if (!businessId) return;

    setLoading(true);
    setError(null);

    try {
      const [team, shiftList] = await Promise.all([
        teamApi.getMyTeam(businessId),
        shiftsApi.getMyShifts(businessId),
      ]);

      setTeamMembers(Array.isArray(team) ? team : []);
      setShifts(Array.isArray(shiftList) ? shiftList : []);
    } catch (err) {
      setTeamMembers([]);
      setShifts([]);
      setError(err instanceof Error ? err.message : 'Ээлжийн мэдээлэл ачаалах боломжгүй байна.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId]);

  const openCreateForm = () => {
    setEditingShift(null);
    setForm(emptyForm());
    setIsFormOpen(true);
  };

  const openEditForm = (shift: WorkShift) => {
    setEditingShift(shift);
    setForm({
      title: shift.title ?? '',
      teamMemberId: shift.teamMemberId ?? '',
      serviceId: shift.serviceId ?? '',
      date: formatDateInput(shift.date),
      startTime: shift.startTime ?? '10:00',
      endTime: shift.endTime ?? '19:00',
      note: shift.note ?? '',
      status: shift.status ?? 'active',
    });
    setIsFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setIsFormOpen(false);
    setEditingShift(null);
  };

  const validateForm = (): string | null => {
    if (!form.title.trim()) return 'Ээлжийн нэр оруулах шаардлагатай';
    if (!form.date.trim()) return 'Огноо оруулах шаардлагатай';
    if (!form.startTime.trim()) return 'Эхлэх цаг оруулах шаардлагатай';
    if (!form.endTime.trim()) return 'Дуусах цаг оруулах шаардлагатай';
    if (form.endTime <= form.startTime) return 'Дуусах цаг нь эхлэх цагаас хойш байх ёстой';

    return null;
  };

  const handleSave = async () => {
    if (!businessId) return;

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const payload = {
        businessId,
        title: form.title.trim(),
        teamMemberId: form.teamMemberId.trim() ? form.teamMemberId : null,
        serviceId: form.serviceId.trim() ? form.serviceId : null,
        date: form.date,
        startTime: form.startTime,
        endTime: form.endTime,
        note: form.note.trim() ? form.note.trim() : null,
        status: form.status,
      };

      if (editingShift) {
        await shiftsApi.updateShift(editingShift.id, payload);
      } else {
        await shiftsApi.createShift(payload);
      }

      await loadData();
      setIsFormOpen(false);
      setEditingShift(null);
      setForm(emptyForm());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Хадгалахад алдаа гарлаа');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    setSaving(true);
    setError(null);

    try {
      await shiftsApi.deleteShift(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Устгахад алдаа гарлаа');
    } finally {
      setSaving(false);
    }
  };

  if (!currentBusiness) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 text-center shadow-glow shadow-slate-950/20 backdrop-blur-xl">
          <p className="text-slate-400">Бизнес олдсонгүй. Түр хүлээнэ үү.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="truncate text-3xl font-semibold text-white">Ээлжийн хуваарь</h1>
              <span className="rounded-full border border-slate-700 bg-slate-900/60 px-3 py-1 text-sm text-slate-200">
                {shifts.length}
              </span>
            </div>
            <p className="mt-2 text-slate-400">
              Backend дээр хадгалагдсан shifts list. Create / edit / delete бүр refresh хийнэ.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
            Нэмэх
          </button>
        </div>

        {error ? (
          <div className="rounded-[1.35rem] border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-200" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-white">Алдаа гарлаа</p>
                <p className="mt-1 text-red-100/80">{error}</p>
              </div>
              <button
                type="button"
                onClick={() => void loadData()}
                className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/60 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800"
              >
                <RefreshCw className="h-4 w-4" />
                Дахин оролдох
              </button>
            </div>
          </div>
        ) : null}

        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Ээлж хайх..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-10 py-3 text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-3 text-sm text-slate-400">
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/50 px-4 py-2 text-slate-200">
                <ShieldCheck className="h-4 w-4 text-emerald-300" />
                Зөвхөн энэ бизнесийн shifts
              </span>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="min-w-[1120px] w-full border-separate border-spacing-y-2">
              <thead>
                <tr className="text-left text-sm text-slate-400">
                  <th className="px-2">Ээлж</th>
                  <th className="px-2">Огноо</th>
                  <th className="px-2">Цаг</th>
                  <th className="px-2">Ажилтан / Үйлчилгээ</th>
                  <th className="px-2">Статус</th>
                  <th className="px-2">Тэмдэглэл</th>
                  <th className="w-32 px-2 text-right">Үйлдэл</th>
                </tr>
              </thead>

              <tbody className="text-sm">
                {loading && shifts.length === 0 ? (
                  Array.from({ length: 4 }).map((_, index) => (
                    <tr key={index} className="animate-pulse">
                      <td className="px-2 py-3">
                        <div className="h-5 w-48 rounded bg-slate-800/80" />
                      </td>
                      <td className="px-2 py-3">
                        <div className="h-5 w-36 rounded bg-slate-800/80" />
                      </td>
                      <td className="px-2 py-3">
                        <div className="h-5 w-32 rounded bg-slate-800/80" />
                      </td>
                      <td className="px-2 py-3">
                        <div className="h-5 w-56 rounded bg-slate-800/80" />
                      </td>
                      <td className="px-2 py-3">
                        <div className="h-5 w-28 rounded bg-slate-800/80" />
                      </td>
                      <td className="px-2 py-3">
                        <div className="h-5 w-64 rounded bg-slate-800/80" />
                      </td>
                      <td className="px-2 py-3">
                        <div className="ml-auto h-9 w-24 rounded-full bg-slate-800/80" />
                      </td>
                    </tr>
                  ))
                ) : null}

                {!loading && filteredShifts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-2 py-8 text-slate-400">
                      <div className="rounded-[1.6rem] border border-slate-800/70 bg-slate-900/40 p-6">
                        <p className="text-lg font-semibold text-white">Ээлжийн хуваарь бүртгэгдээгүй байна</p>
                        <p className="mt-2 text-slate-400">
                          Шинэ ээлж үүсгэснээр багийн гишүүн, үйлчилгээ, цагийн мэдээлэл backend дээр хадгалагдана.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : null}

                {filteredShifts.map((shift) => {
                  const teamName = shift.teamMemberName ?? teamNameMap.get(shift.teamMemberId ?? '') ?? '—';
                  const serviceName =
                    shift.serviceName ?? serviceNameMap.get(shift.serviceId ?? '') ?? '—';

                  return (
                    <tr key={shift.id} className="bg-slate-900/20">
                      <td className="rounded-l-2xl px-2 py-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-200">
                            <Clock3 className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-white">{shift.title}</p>
                            <p className="truncate text-xs text-slate-500">{serviceName}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-2 py-4">
                        <div className="flex items-center gap-2 text-slate-200">
                          <Calendar className="h-4 w-4 text-emerald-300" />
                          <span>{formatDate(shift.date)}</span>
                        </div>
                      </td>

                      <td className="px-2 py-4">
                        <span className="rounded-full border border-slate-700 bg-slate-900/70 px-3 py-1 text-xs text-slate-200">
                          {formatShiftRange(shift.startTime, shift.endTime)}
                        </span>
                      </td>

                      <td className="px-2 py-4">
                        <div className="min-w-0">
                          <p className="truncate text-slate-200">{teamName}</p>
                          <p className="truncate text-slate-500">{shift.serviceName ?? 'Үйлчилгээ оноогоогүй'}</p>
                        </div>
                      </td>

                      <td className="px-2 py-4">
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
                            shift.status === 'inactive'
                              ? 'border-slate-700 bg-slate-900/80 text-slate-300'
                              : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-200'
                          }`}
                        >
                          {shift.status === 'inactive' ? 'Inactive' : 'Active'}
                        </span>
                      </td>

                      <td className="px-2 py-4">
                        <p className="max-w-[320px] truncate text-slate-300">{shift.note ?? '—'}</p>
                      </td>

                      <td className="rounded-r-2xl px-2 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditForm(shift)}
                            className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/50 px-4 py-2 text-slate-200 transition hover:bg-slate-800"
                          >
                            <Pencil className="h-4 w-4" />
                            Засах
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(shift)}
                            className="inline-flex items-center gap-2 rounded-full border border-red-500/20 bg-red-500/10 px-4 py-2 text-red-200 transition hover:bg-red-500/20"
                          >
                            <Trash2 className="h-4 w-4" />
                            Устгах
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 rounded-3xl border border-slate-800/70 bg-slate-900/40 p-4">
            <p className="text-slate-400 whitespace-pre-line">
              Ээлжийн data backend дээр хадгалагдана. CRUD бүрийн дараа list refresh хийгдэнэ.
            </p>
          </div>
        </div>
      </div>

      {isFormOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-2xl rounded-[2rem] border border-slate-800/90 bg-slate-950/95 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold text-white">
                  {editingShift ? 'Ээлж засах' : 'Ээлж нэмэх'}
                </h2>
                <p className="mt-2 text-sm text-slate-400">
                  {editingShift
                    ? 'Сонгосон shift-ийн мэдээллийг шинэчилнэ.'
                    : 'Шинэ shift үүсгэнэ.'}
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-full border border-slate-700 bg-slate-900/50 p-2 text-slate-200 hover:bg-slate-800 disabled:opacity-60"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-semibold text-slate-300">Ээлжийн нэр</label>
                <input
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                  placeholder="Ж: Үдээс өмнөх shift"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">Огноо</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">Статус</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value as 'active' | 'inactive' }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">Эхлэх цаг</label>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setForm((prev) => ({ ...prev, startTime: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">Дуусах цаг</label>
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setForm((prev) => ({ ...prev, endTime: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">Багийн гишүүн</label>
                <select
                  value={form.teamMemberId}
                  onChange={(e) => setForm((prev) => ({ ...prev, teamMemberId: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                >
                  <option value="">Оноохгүй</option>
                  {teamMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">Үйлчилгээ</label>
                <select
                  value={form.serviceId}
                  onChange={(e) => setForm((prev) => ({ ...prev, serviceId: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                >
                  <option value="">Оноохгүй</option>
                  {businessServices.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-semibold text-slate-300">Тэмдэглэл</label>
                <textarea
                  value={form.note}
                  onChange={(e) => setForm((prev) => ({ ...prev, note: e.target.value }))}
                  className="min-h-[110px] w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                  placeholder="Нэмэлт тэмдэглэл..."
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-full border border-slate-700 bg-slate-900/50 px-6 py-3 text-slate-200 hover:bg-slate-800 disabled:opacity-60"
              >
                Болих
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {saving ? 'Ажиллаж байна...' : editingShift ? 'Хадгалах' : 'Нэмэх'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-[2rem] border border-slate-800/90 bg-slate-950/95 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <h2 className="text-2xl font-semibold text-white">Ээлж устгах</h2>
            <p className="mt-3 text-sm leading-7 text-slate-400">
              <span className="font-semibold text-white">{deleteTarget.title}</span> ээлжийг устгахдаа итгэлтэй байна уу?
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={saving}
                className="rounded-full border border-slate-700 bg-slate-900/50 px-6 py-3 text-slate-200 hover:bg-slate-800 disabled:opacity-60"
              >
                Болих
              </button>

              <button
                type="button"
                onClick={() => void handleDelete()}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full border border-red-500/20 bg-red-500 px-6 py-3 font-semibold text-white hover:bg-red-400 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                Устгах
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
