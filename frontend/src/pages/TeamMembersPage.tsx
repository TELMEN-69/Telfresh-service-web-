import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Loader2, Pencil, Plus, RefreshCw, Search, ShieldCheck, Trash2, X } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { teamApi } from '../services/api';
import { TeamMember } from '../types';

type TeamMemberFormState = {
  name: string;
  email: string;
  phone: string;
  role: string;
  status: 'active' | 'inactive';
  assignedServices: string[];
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  if (parts.length === 0) return '??';
  return parts.map((part) => part[0]?.toUpperCase() ?? '?').join('');
}

function emptyForm(): TeamMemberFormState {
  return {
    name: '',
    email: '',
    phone: '',
    role: '',
    status: 'active',
    assignedServices: [],
  };
}

export default function TeamMembersPage() {
  const { currentBusiness } = useAppContext();

  const businessId = currentBusiness?.id ?? null;
  const businessServices = useMemo(() => currentBusiness?.services ?? [], [currentBusiness?.services]);

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TeamMember | null>(null);
  const [form, setForm] = useState<TeamMemberFormState>(emptyForm());

  const serviceNameMap = useMemo(() => {
    return new Map(businessServices.map((service) => [service.id, service.name]));
  }, [businessServices]);

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return members;

    return members.filter((member) => {
      const haystack = [
        member.name,
        member.email,
        member.phone ?? '',
        member.role ?? '',
        member.status ?? '',
        ...(member.assignedServices ?? []).map((id) => serviceNameMap.get(id) ?? id),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [members, search, serviceNameMap]);

  const loadMembers = async () => {
    if (!businessId) return;

    setLoading(true);
    setError(null);

    try {
      const team = await teamApi.getMyTeam(businessId);
      setMembers(Array.isArray(team) ? team : []);
    } catch (err) {
      setMembers([]);
      setError(err instanceof Error ? err.message : 'Багийн мэдээлэл ачаалах боломжгүй байна.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMembers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId]);

  const openCreateForm = () => {
    setEditingMember(null);
    setForm(emptyForm());
    setIsFormOpen(true);
  };

  const openEditForm = (member: TeamMember) => {
    setEditingMember(member);
    setForm({
      name: member.name ?? '',
      email: member.email ?? '',
      phone: member.phone ?? '',
      role: member.role ?? '',
      status: member.status ?? 'active',
      assignedServices: Array.isArray(member.assignedServices) ? member.assignedServices : [],
    });
    setIsFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setIsFormOpen(false);
    setEditingMember(null);
  };

  const toggleAssignedService = (serviceId: string) => {
    setForm((prev) => {
      const exists = prev.assignedServices.includes(serviceId);
      return {
        ...prev,
        assignedServices: exists
          ? prev.assignedServices.filter((id) => id !== serviceId)
          : [...prev.assignedServices, serviceId],
      };
    });
  };

  const validateForm = (): string | null => {
    if (!form.name.trim()) return 'Нэр оруулах шаардлагатай';
    if (!form.email.trim()) return 'Имэйл оруулах шаардлагатай';

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email.trim())) return 'Имэйл хаяг буруу байна';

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
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() ? form.phone.trim() : null,
        role: form.role.trim() || 'employee',
        status: form.status,
        assignedServices: form.assignedServices,
      };

      if (editingMember) {
        await teamApi.updateMember(editingMember.id, payload);
      } else {
        await teamApi.createMember(payload);
      }

      await loadMembers();
      setIsFormOpen(false);
      setEditingMember(null);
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
      await teamApi.deleteMember(deleteTarget.id);
      setDeleteTarget(null);
      await loadMembers();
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
              <h1 className="truncate text-3xl font-semibold text-white">Багийн гишүүд</h1>
              <span className="rounded-full border border-slate-700 bg-slate-900/60 px-3 py-1 text-sm text-slate-200">
                {members.length}
              </span>
            </div>
            <p className="mt-2 text-slate-400">
              Таны бизнесийн багийн гишүүдийг backend-ээс уншиж, CRUD үйлдлээр удирдана.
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
                onClick={() => void loadMembers()}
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
                placeholder="Багийн гишүүд хайх..."
                className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-10 py-3 text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-3 text-sm text-slate-400">
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/50 px-4 py-2 text-slate-200">
                <ShieldCheck className="h-4 w-4 text-emerald-300" />
                Зөвхөн энэ бизнесийн өгөгдөл
              </span>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="min-w-[980px] w-full border-separate border-spacing-y-2">
              <thead>
                <tr className="text-left text-sm text-slate-400">
                  <th className="px-2">Нэр</th>
                  <th className="px-2">Холбоо барих</th>
                  <th className="px-2">Эрх / Статус</th>
                  <th className="px-2">Assigned services</th>
                  <th className="w-32 px-2 text-right">Үйлдэл</th>
                </tr>
              </thead>

              <tbody className="text-sm">
                {loading && members.length === 0 ? (
                  Array.from({ length: 4 }).map((_, index) => (
                    <tr key={index} className="animate-pulse">
                      <td className="px-2 py-3">
                        <div className="h-5 w-48 rounded bg-slate-800/80" />
                      </td>
                      <td className="px-2 py-3">
                        <div className="h-5 w-56 rounded bg-slate-800/80" />
                      </td>
                      <td className="px-2 py-3">
                        <div className="h-5 w-36 rounded bg-slate-800/80" />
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

                {!loading && filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-2 py-8 text-slate-400">
                      <div className="rounded-[1.6rem] border border-slate-800/70 bg-slate-900/40 p-6">
                        <p className="text-lg font-semibold text-white">Багийн гишүүн одоогоор алга</p>
                        <p className="mt-2 text-slate-400">
                          Багийн гишүүн нэмснээр захиалга, үйлчилгээ болон ээлжийн хуваарийг удирдах боломжтой.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : null}

                {filteredMembers.map((member) => {
                  const initials = getInitials(member.name);
                  const assigned = (member.assignedServices ?? [])
                    .map((id) => serviceNameMap.get(id) ?? id)
                    .filter(Boolean);

                  return (
                    <tr key={member.id} className="bg-slate-900/20">
                      <td className="rounded-l-2xl px-2 py-4">
                        <div className="flex items-center gap-3">
                          {member.avatar ? (
                            <img
                              src={member.avatar}
                              alt={member.name}
                              className="h-12 w-12 rounded-full border border-slate-700 object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-700 bg-emerald-500/10 text-sm font-semibold text-emerald-200">
                              {initials}
                            </div>
                          )}

                          <div className="min-w-0">
                            <p className="truncate font-semibold text-white">{member.name}</p>
                            <p className="truncate text-xs text-slate-500">{member.role || 'employee'}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-2 py-4">
                        <div className="min-w-0">
                          <p className="truncate text-slate-200">{member.email}</p>
                          <p className="truncate text-slate-500">{member.phone ?? 'Утас байхгүй'}</p>
                        </div>
                      </td>

                      <td className="px-2 py-4">
                        <div className="space-y-2">
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
                              member.status === 'inactive'
                                ? 'border-slate-700 bg-slate-900/80 text-slate-300'
                                : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-200'
                            }`}
                          >
                            {member.status === 'inactive' ? 'Inactive' : 'Active'}
                          </span>
                          <p className="text-sm text-slate-300">{member.permissionRole}</p>
                        </div>
                      </td>

                      <td className="px-2 py-4">
                        {assigned.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {assigned.slice(0, 3).map((service) => (
                              <span
                                key={service}
                                className="rounded-full border border-slate-700 bg-slate-900/70 px-3 py-1 text-xs text-slate-200"
                              >
                                {service}
                              </span>
                            ))}
                            {assigned.length > 3 ? (
                              <span className="rounded-full border border-slate-700 bg-slate-900/70 px-3 py-1 text-xs text-slate-400">
                                +{assigned.length - 3}
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <p className="text-slate-500">—</p>
                        )}
                      </td>

                      <td className="rounded-r-2xl px-2 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditForm(member)}
                            className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/50 px-4 py-2 text-slate-200 transition hover:bg-slate-800"
                          >
                            <Pencil className="h-4 w-4" />
                            Засах
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(member)}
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
              Багийн гишүүдийг backend-ээс уншиж, save/delete хийх бүрт list refresh хийнэ.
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
                  {editingMember ? 'Ажилтны мэдээлэл засах' : 'Ажилтан нэмэх'}
                </h2>
                <p className="mt-2 text-sm text-slate-400">
                  {editingMember
                    ? 'Сонгосон багийн гишүүний мэдээллийг шинэчилнэ.'
                    : 'Шинэ багийн гишүүний мэдээллийг бүртгэнэ.'}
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
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">Нэр</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                  placeholder="Ж: Сүхбаатар"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">Имэйл</label>
                <input
                  value={form.email}
                  onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                  placeholder="name@gmail.com"
                  type="email"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">Утас</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                  placeholder="+976 9XX..."
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">Албан тушаал</label>
                <input
                  value={form.role}
                  onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                  placeholder="Менежер / Үсчин / Ресепшн"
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
                <label className="text-sm font-semibold text-slate-300">Assigned services</label>
                <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-700 bg-slate-900/50 p-3">
                  {businessServices.length === 0 ? (
                    <p className="text-sm text-slate-500">Үйлчилгээ байхгүй байна.</p>
                  ) : (
                    <div className="space-y-2">
                      {businessServices.map((service) => {
                        const checked = form.assignedServices.includes(service.id);
                        return (
                          <label
                            key={service.id}
                            className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2 text-sm text-slate-200"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleAssignedService(service.id)}
                              className="h-4 w-4 rounded border-slate-700 bg-slate-900/50 text-emerald-400"
                            />
                            <span className="min-w-0 flex-1 truncate">{service.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">Эрх</label>
                <input
                  value={form.role}
                  onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                  placeholder="employee / manager"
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
                {saving ? 'Ажиллаж байна...' : editingMember ? 'Хадгалах' : 'Нэмэх'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-[2rem] border border-slate-800/90 bg-slate-950/95 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <h2 className="text-2xl font-semibold text-white">Багийн гишүүн устгах</h2>
            <p className="mt-3 text-sm leading-7 text-slate-400">
              <span className="font-semibold text-white">{deleteTarget.name}</span> - ийг устгахдаа итгэлтэй байна уу?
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
