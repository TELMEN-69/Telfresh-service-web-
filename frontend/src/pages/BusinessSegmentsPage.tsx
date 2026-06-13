import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { promotionApi } from '../services/api';
import type { Promotion, PromotionTargetSegment } from '../types';

type PromotionFormState = {
  title: string;
  description: string;
  imageUrl: string | null; // can be dataUrl or existing url
  discountPercent: string; // keep as string for input handling
  validUntil: string; // input[type=date] value: YYYY-MM-DD
  targetSegments: PromotionTargetSegment[];
};

const ACCENT = '#7c3aed';

const pad2 = (n: number): string => String(n).padStart(2, '0');

const toDateInputValue = (value: string | Date): string => {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

const parseValidUntilFromInput = (value: string): Date => {
  // Treat chosen date as end-of-day local time
  // (avoid expiring one day early because of timezone)
  return new Date(`${value}T23:59:59`);
};

const formatDate = (value: string | Date): string => {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('mn-MN');
};

const segmentLabel: Record<PromotionTargetSegment, string> = {
  all: 'Бүх дагагчид',
  new: 'Шинэ үйлчлүүлэгчид',
  loyal: 'Үнэнч үйлчлүүлэгчид',
  lapsed: 'Хугацаа алдсан үйлчлүүлэгчид',
};

const toggleSegment = (current: PromotionTargetSegment[], next: PromotionTargetSegment): PromotionTargetSegment[] => {
  // 'all' is an exclusive choice
  if (next === 'all') return ['all'];

  const withoutAll = current.filter((s) => s !== 'all');
  const exists = withoutAll.includes(next);
  if (exists) return withoutAll.filter((s) => s !== next);

  return [...withoutAll, next];
};

export default function BusinessSegmentsPage() {
  const { currentBusiness } = useAppContext();

  const businessId = currentBusiness?.id ?? '';
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Promotion | null>(null);

  const emptyForm: PromotionFormState = {
    title: '',
    description: '',
    imageUrl: null,
    discountPercent: '',
    validUntil: '',
    targetSegments: ['all'],
  };

  const [form, setForm] = useState<PromotionFormState>(emptyForm);

  const loadPromotions = async () => {
    if (!businessId) return;
    setLoading(true);
    setError(null);
    try {
      const list = await promotionApi.listBusinessPromotions(businessId);
      setPromotions(Array.isArray(list) ? list : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Зар/урамшууллыг ачаалж чадсангүй');
      setPromotions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPromotions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId]);

  const openCreateModal = () => {
    setEditing(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  };

  const openEditModal = (p: Promotion) => {
    setEditing(p);
    setForm({
      title: p.title ?? '',
      description: p.description ?? '',
      imageUrl: p.imageUrl ?? null,
      discountPercent:
        typeof p.discountPercent === 'number' && !Number.isNaN(p.discountPercent)
          ? String(p.discountPercent)
          : '',
      validUntil: p.validUntil ? toDateInputValue(p.validUntil) : '',
      targetSegments: Array.isArray(p.targetSegments) && p.targetSegments.length > 0 ? p.targetSegments : ['all'],
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditing(null);
  };

  const handleImageFile = async (file: File | null) => {
    if (!file) {
      setForm((prev) => ({ ...prev, imageUrl: null }));
      return;
    }
    if (!file.type.startsWith('image/')) {
      setForm((prev) => ({ ...prev, imageUrl: null }));
      return;
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Зургийг уншиж чадсангүй'));
      reader.readAsDataURL(file);
    });

    setForm((prev) => ({ ...prev, imageUrl: dataUrl }));
  };

  const submit = async () => {
    setError(null);

    if (!businessId) {
      setError('Бизнес олдсонгүй');
      return;
    }

    const title = form.title.trim();
    const description = form.description.trim();
    const validUntilValue = form.validUntil;

    if (!title) {
      setError('Гарчиг шаардлагатай');
      return;
    }
    if (!description) {
      setError('Тайлбар шаардлагатай');
      return;
    }
    if (!validUntilValue) {
      setError('Хүчинтэй хугацаа шаардлагатай');
      return;
    }

    const targetSegments = form.targetSegments.length > 0 ? form.targetSegments : ['all'];

    const discountPercentRaw = form.discountPercent.trim();
    const discountPercent =
      discountPercentRaw.length === 0 ? null : Number(discountPercentRaw.replace(',', '.'));
    if (discountPercentRaw.length > 0 && (Number.isNaN(discountPercent as number) || (discountPercent as number) < 0)) {
      setError('Хямдралын хувь буруу байна');
      return;
    }

    const payload = {
      title,
      description,
      imageUrl: form.imageUrl ?? null,
      discountPercent: discountPercent as number | null,
      validUntil: parseValidUntilFromInput(validUntilValue),
      targetSegments,
    };

    try {
      if (editing) {
        await promotionApi.updatePromotion(businessId, editing.id, payload);
      } else {
        await promotionApi.createPromotion(businessId, payload);
      }
      closeModal();
      await loadPromotions();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Зар үүсгэх/засахад алдаа гарлаа');
    }
  };

  const statusBadge = (p: Promotion) => {
    const active = p.status === 'active';
    return (
      <span
        className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs"
        style={{
          background: active ? `${ACCENT}15` : 'rgba(255,255,255,0.04)',
          borderColor: active ? `${ACCENT}55` : 'rgba(255,255,255,0.10)',
          color: active ? '#c4b5fd' : '#fb7185',
        }}
      >
        {active ? '🟢 Идэвхтэй' : '🔴 Дууссан'}
      </span>
    );
  };

  const segmentBadges = (p: Promotion) => {
    const segs = p.targetSegments?.length ? p.targetSegments : ['all'];
    if (segs.length === 1) {
      return (
        <span className="inline-flex rounded-full border px-3 py-1 text-xs" style={{ borderColor: `${ACCENT}55`, background: `${ACCENT}12`, color: '#c4b5fd' }}>
          {segmentLabel[segs[0]]}
        </span>
      );
    }

    return (
      <div className="flex flex-wrap gap-2">
        {segs.map((s) => (
          <span
            key={s}
            className="inline-flex rounded-full border px-3 py-1 text-xs"
            style={{ borderColor: `${ACCENT}55`, background: `${ACCENT}12`, color: '#c4b5fd' }}
          >
            {segmentLabel[s]}
          </span>
        ))}
      </div>
    );
  };

  const businessNotReady = !currentBusiness;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-white">Зар & Урамшуулал</h1>
          <p className="mt-2 text-[#9ca3af]">
            Өөрийн үйлчлүүлэгчиддээ урамшуулал, хямдрал мэдэгдэх
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="rounded-lg bg-[#7c3aed] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8b5cf6] transition disabled:opacity-50"
          disabled={!currentBusiness}
        >
          <span className="inline-flex items-center gap-2">
            <Plus className="h-4 w-4" />
            + Зар үүсгэх
          </span>
        </button>
      </div>

      {error ? (
        <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-200">
          {error}
        </div>
      ) : null}

      {businessNotReady ? (
        <div className="mt-6 rounded-[12px] border border-white/10 bg-[#1a1d2e] p-8 text-center">
          <p className="text-[#9ca3af]">Бизнес олдсонгүй. Түр хүлээнэ үү.</p>
        </div>
      ) : (
        <>
          {loading ? (
            <div className="mt-6 grid gap-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="rounded-[12px] border border-white/10 bg-[#1a1d2e] p-5">
                  <div className="h-6 w-2/3 rounded bg-white/10 animate-pulse" />
                  <div className="mt-3 h-4 w-full rounded bg-white/10 animate-pulse" />
                  <div className="mt-2 h-4 w-2/3 rounded bg-white/10 animate-pulse" />
                </div>
              ))}
            </div>
          ) : promotions.length === 0 ? (
            <div className="mt-6 rounded-[12px] border border-white/10 bg-[#1a1d2e] p-10 text-center">
              <p className="text-[#9ca3af]">Одоогоор зар/урамшуулал алга байна.</p>
            </div>
          ) : (
            <div className="mt-6 grid gap-5">
              {promotions.map((p) => (
                <div
                  key={p.id}
                  className="rounded-[12px] border border-[rgba(255,255,255,0.08)] bg-[#1a1d2e] p-5 shadow-glow shadow-slate-950/10"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex-1 min-w-0">
                      {p.imageUrl ? (
                        <div className="mb-3 h-36 w-full overflow-hidden rounded-[10px] border border-white/10 bg-black/20">
                          <img src={p.imageUrl} alt={p.title} className="h-full w-full object-cover" />
                        </div>
                      ) : null}

                      <div className="flex items-center gap-3 flex-wrap">
                        <h2 className="text-xl font-semibold text-white truncate">{p.title}</h2>
                        {statusBadge(p)}
                      </div>

                      <p className="mt-2 text-sm text-[#9ca3af] line-clamp-3">
                        {p.description}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <span className="inline-flex rounded-full border border-white/10 bg-black/10 px-3 py-1 text-xs text-[#9ca3af]">
                          Хүчинтэй огноо: {formatDate(p.validUntil)}
                        </span>

                        <span className="inline-flex rounded-full border border-white/10 bg-black/10 px-3 py-1 text-xs text-[#9ca3af]">
                          Хүрсэн: <span className="text-white font-semibold ml-1">{p.reachCount ?? 0}</span>
                        </span>
                      </div>

                      <div className="mt-3">{segmentBadges(p)}</div>
                    </div>

                    <div className="flex items-center gap-2 lg:pl-4">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm font-semibold text-white hover:border-[#7c3aed]/50 transition"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Pencil className="h-4 w-4" />
                          Засах
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          const ok = window.confirm('Энэ зар/урамшууллыг устгах уу?');
                          if (!ok) return;
                          try {
                            await promotionApi.deletePromotion(businessId, p.id);
                            await loadPromotions();
                          } catch (e) {
                            setError(e instanceof Error ? e.message : 'Устгахад алдаа гарлаа');
                          }
                        }}
                        className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm font-semibold text-white hover:border-red-500/50 transition"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Trash2 className="h-4 w-4" />
                          Устгах
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl rounded-[12px] border border-[rgba(255,255,255,0.08)] bg-[#1a1d2e] p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold text-white">
                  {editing ? 'Зар/урамшуулал засах' : 'Зар/урамшуулал үүсгэх'}
                </h3>
                <p className="mt-2 text-sm text-[#9ca3af]">
                  Сонгосон үйлчлүүлэгчид notification хэлбэрээр очно.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm font-semibold text-white hover:border-white/20 transition"
              >
                Хаах
              </button>
            </div>

            <div className="mt-5 grid gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-semibold text-white">Гарчиг</label>
                <input
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-white outline-none focus:border-[#7c3aed]/60"
                  placeholder="Ж: Шинэ хямдрал"
                />
              </div>

              <div className="grid gap-2">
                <label className="text-sm font-semibold text-white">Тайлбар</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  className="min-h-[110px] w-full resize-y rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-white outline-none focus:border-[#7c3aed]/60"
                  placeholder="Хэнд, хэдий хугацаанд, ямар хямдралтай вэ?"
                />
              </div>

              <div className="grid gap-2">
                <label className="text-sm font-semibold text-white">Зураг (заавал биш)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleImageFile(e.target.files?.[0] ?? null)}
                  className="w-full text-sm text-[#9ca3af]"
                />
                {form.imageUrl ? (
                  <div className="mt-2 h-28 w-full overflow-hidden rounded-[10px] border border-white/10 bg-black/20">
                    <img src={form.imageUrl} alt="promotion" className="h-full w-full object-cover" />
                  </div>
                ) : null}
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <div className="grid gap-2">
                  <label className="text-sm font-semibold text-white">Хямдралын хувь (%)</label>
                  <input
                    inputMode="decimal"
                    value={form.discountPercent}
                    onChange={(e) => setForm((prev) => ({ ...prev, discountPercent: e.target.value }))}
                    className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-white outline-none focus:border-[#7c3aed]/60"
                    placeholder="Ж: 20"
                  />
                </div>

                <div className="grid gap-2">
                  <label className="text-sm font-semibold text-white">Хүчинтэй хугацаа</label>
                  <input
                    type="date"
                    value={form.validUntil}
                    onChange={(e) => setForm((prev) => ({ ...prev, validUntil: e.target.value }))}
                    className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-white outline-none focus:border-[#7c3aed]/60"
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <label className="text-sm font-semibold text-white">Хэнд илгээх</label>

                <div className="grid gap-2 sm:grid-cols-2">
                  {(['all', 'new', 'loyal', 'lapsed'] as PromotionTargetSegment[]).map((s) => {
                    const active = form.targetSegments.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            targetSegments: toggleSegment(prev.targetSegments, s),
                          }))
                        }
                        className={`w-full rounded-xl border px-3 py-3 text-left transition ${
                          active
                            ? 'border-[#7c3aed]/60 bg-[#7c3aed]/15'
                            : 'border-white/10 bg-black/10 hover:border-[#7c3aed]/40'
                        }`}
                      >
                        <div className="text-sm font-semibold text-white">{segmentLabel[s]}</div>
                        <div className="mt-1 text-xs text-[#9ca3af]">
                          {s === 'all'
                            ? 'Бүх дагагчид'
                            : s === 'new'
                              ? 'Сүүлийн 30 хоногт нэмэгдсэн'
                              : s === 'loyal'
                                ? '5 сард 2+ захиалсан'
                                : '90+ хоног ирээгүй'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-lg border border-white/10 bg-black/20 px-4 py-2 text-sm font-semibold text-white hover:border-white/20 transition"
                >
                  Болих
                </button>

                <button
                  type="button"
                  onClick={() => void submit()}
                  className="rounded-lg bg-[#7c3aed] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8b5cf6] transition"
                >
                  {editing ? 'Хадгалах' : 'Илгээх'}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
