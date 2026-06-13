import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Gem, Plus, Sparkles, Target, TrendingUp, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '../context/AppContext';
import { promotionApi, segmentApi } from '../services/api';
import type { BusinessSegmentsCounts, Promotion } from '../types';

const SEGMENT_LABELS: Record<keyof BusinessSegmentsCounts, string> = {
  newClients: 'Шинэ үйлчлүүлэгч',
  recentClients: 'Сүүлд ирсэн',
  firstVisit: 'Анхны захиалга',
  loyalClients: 'Үнэнч үйлчлүүлэгч',
  lapsedClients: 'Идэвхгүй болсон',
};

function formatDate(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString();
}

function getStatusTone(status: Promotion['status']): string {
  switch (status) {
    case 'active':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25';
    case 'approved':
      return 'bg-sky-500/15 text-sky-300 border-sky-500/25';
    case 'pending':
      return 'bg-yellow-500/15 text-yellow-300 border-yellow-500/25';
    case 'rejected':
      return 'bg-red-500/15 text-red-300 border-red-500/25';
    case 'expired':
    default:
      return 'bg-slate-500/15 text-slate-300 border-slate-500/25';
  }
}

function getStatusLabel(status: Promotion['status']): string {
  switch (status) {
    case 'active':
      return 'Идэвхтэй';
    case 'approved':
      return 'Зөвшөөрөгдсөн';
    case 'pending':
      return 'Хүлээгдэж буй';
    case 'rejected':
      return 'Татгалзсан';
    case 'expired':
      return 'Дууссан';
    default:
      return status;
  }
}

function getSegmentLabel(segment: Promotion['targetSegments'][number]): string {
  switch (segment) {
    case 'all':
      return 'Бүгд';
    case 'new':
      return 'Шинэ';
    case 'loyal':
      return 'Үнэнч';
    case 'lapsed':
      return 'Идэвхгүй';
    default:
      return segment;
  }
}

export default function BusinessLoyaltyPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { currentBusiness } = useAppContext();

  const [segments, setSegments] = useState<BusinessSegmentsCounts | null>(null);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const businessId = currentBusiness?.id ?? '';

  const loadLoyaltyData = async () => {
    if (!businessId) {
      setSegments(null);
      setPromotions([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [segmentCounts, businessPromotions] = await Promise.all([
        segmentApi.fetchBusinessSegments(businessId),
        promotionApi.listBusinessPromotions(businessId),
      ]);

      setSegments(segmentCounts);
      setPromotions(Array.isArray(businessPromotions) ? businessPromotions : []);
    } catch (e) {
      setSegments(null);
      setPromotions([]);
      setError(e instanceof Error ? e.message : 'Урамшууллын мэдээлэл ачаалж чадсангүй');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLoyaltyData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId]);

  const totals = useMemo(() => {
    const counts = segments
      ? [
          segments.newClients,
          segments.recentClients,
          segments.firstVisit,
          segments.loyalClients,
          segments.lapsedClients,
        ]
      : [0, 0, 0, 0, 0];

    return {
      totalTrackedCustomers: counts.reduce((sum, value) => sum + value, 0),
      activePromotions: promotions.filter((promotion) => promotion.status === 'active').length,
      approvedPromotions: promotions.filter((promotion) => promotion.status === 'approved' || promotion.status === 'active').length,
      pendingPromotions: promotions.filter((promotion) => promotion.status === 'pending').length,
    };
  }, [promotions, segments]);

  const segmentCards = useMemo(() => {
    return (Object.entries(segments ?? {}) as Array<[keyof BusinessSegmentsCounts, number]>).map(([key, value]) => ({
      key,
      value,
      label: SEGMENT_LABELS[key],
    }));
  }, [segments]);

  const topPromotions = useMemo(() => {
    return [...promotions]
      .sort((left, right) => {
        const leftDate = new Date(left.createdAt ?? 0).getTime();
        const rightDate = new Date(right.createdAt ?? 0).getTime();
        return rightDate - leftDate;
      })
      .slice(0, 3);
  }, [promotions]);

  const hasBusiness = Boolean(currentBusiness?.id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-200">
            <Gem className="h-4 w-4" />
            {t('businessLoyalty.tag')}
          </div>

          <h1 className="mt-6 text-4xl font-semibold leading-tight text-white">{t('businessLoyalty.title')}</h1>
          <p className="mt-4 max-w-3xl text-slate-400">{t('businessLoyalty.description')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            onClick={() => navigate('/business/segments')}
          >
            <Plus className="mr-2 inline-block h-4 w-4 -translate-y-px" />
            Зар үүсгэх
          </button>
          <button
            type="button"
            className="rounded-full border border-slate-700/60 bg-slate-950/40 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800/40 disabled:opacity-50"
            onClick={() => void loadLoyaltyData()}
            disabled={!hasBusiness}
          >
            Дахин ачаалах
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Хянагдсан хэрэглэгч', value: totals.totalTrackedCustomers, icon: Users },
          { label: 'Идэвхтэй зар', value: totals.activePromotions, icon: TrendingUp },
          { label: 'Зөвшөөрөгдсөн', value: totals.approvedPromotions, icon: Check },
          { label: 'Хүлээгдэж буй', value: totals.pendingPromotions, icon: Sparkles },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-300">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-slate-400">{card.label}</p>
                  <p className="mt-1 text-2xl font-semibold text-white">{card.value}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-7 rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
        {!hasBusiness ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center text-center">
            <Sparkles className="h-14 w-14 text-fuchsia-400/90" />
            <h2 className="mt-4 text-xl font-semibold text-white">Эхлээд бизнесээ үүсгэнэ үү</h2>
            <p className="mt-2 max-w-lg text-sm text-slate-500">
              Loyalty болон promotion өгөгдөл нь таны бизнесийн бодит сегмент болон урамшууллын мэдээллээс үүснэ.
            </p>
            <button
              type="button"
              className="mt-6 rounded-full border border-slate-700 bg-slate-900/50 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800/50"
              onClick={() => navigate('/business/create')}
            >
              Бизнес үүсгэх
            </button>
          </div>
        ) : loading && promotions.length === 0 ? (
          <div className="flex min-h-[320px] items-center justify-center text-slate-400">
            <div className="animate-pulse rounded-3xl border border-slate-800 bg-slate-900/60 px-6 py-4">
              Урамшууллын мэдээлэл ачаалж байна...
            </div>
          </div>
        ) : error ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center text-center">
            <Sparkles className="h-14 w-14 text-rose-300/90" />
            <h2 className="mt-4 text-xl font-semibold text-white">Урамшууллын мэдээлэл татаж чадсангүй</h2>
            <p className="mt-2 max-w-lg text-sm text-slate-500">{error}</p>
            <button
              type="button"
              className="mt-6 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
              onClick={() => void loadLoyaltyData()}
            >
              Дахин оролдох
            </button>
          </div>
        ) : (
          <>
            <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
              <div className="rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm uppercase tracking-[0.28em] text-slate-400">Сегмент</p>
                    <h2 className="mt-2 text-xl font-semibold text-white">Үйлчлүүлэгчийн ангилал</h2>
                  </div>
                  <Target className="h-6 w-6 text-emerald-300" />
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {segmentCards.length > 0 ? (
                    segmentCards.map((segment) => (
                      <div key={segment.key} className="rounded-3xl border border-slate-800/70 bg-slate-950/80 p-4">
                        <p className="text-sm text-slate-400">{segment.label}</p>
                        <p className="mt-2 text-2xl font-semibold text-white">{segment.value}</p>
                      </div>
                    ))
                  ) : (
                    <div className="sm:col-span-2 rounded-3xl border border-slate-800/70 bg-slate-950/80 p-4 text-sm text-slate-400">
                      Одоогоор segment мэдээлэл алга.
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-5">
                <p className="text-sm uppercase tracking-[0.28em] text-slate-400">Товч тойм</p>
                <h2 className="mt-2 text-xl font-semibold text-white">Лоялти ажиллагаа</h2>

                <div className="mt-5 space-y-3">
                  {[
                    { label: 'Хянагдсан хэрэглэгч', value: totals.totalTrackedCustomers },
                    { label: 'Идэвхтэй зар', value: totals.activePromotions },
                    { label: 'Зөвшөөрөгдсөн', value: totals.approvedPromotions },
                    { label: 'Хүлээгдэж буй', value: totals.pendingPromotions },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between rounded-3xl border border-slate-800/70 bg-slate-950/80 px-4 py-3">
                      <span className="text-sm text-slate-400">{row.label}</span>
                      <span className="text-sm font-semibold text-white">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_1fr]">
              <div className="rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm uppercase tracking-[0.28em] text-slate-400">Зар & урамшуулал</p>
                    <h2 className="mt-2 text-xl font-semibold text-white">Сүүлийн урамшууллууд</h2>
                  </div>
                  <button
                    type="button"
                    className="rounded-full border border-slate-700/60 bg-slate-900/50 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-800/50"
                    onClick={() => navigate('/business/segments')}
                  >
                    Удирдах
                  </button>
                </div>

                <div className="mt-5 space-y-3">
                  {topPromotions.length > 0 ? (
                    topPromotions.map((promotion) => (
                      <div key={promotion.id} className="rounded-3xl border border-slate-800/70 bg-slate-950/80 p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-lg font-semibold text-white">{promotion.title}</p>
                              <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getStatusTone(promotion.status)}`}>
                                {getStatusLabel(promotion.status)}
                              </span>
                            </div>
                            <p className="mt-2 text-sm text-slate-400">{promotion.description}</p>

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <span className="rounded-full border border-slate-700/60 bg-slate-900/60 px-3 py-1 text-xs text-slate-300">
                                Хүчинтэй: {formatDate(promotion.validUntil)}
                              </span>
                              <span className="rounded-full border border-slate-700/60 bg-slate-900/60 px-3 py-1 text-xs text-slate-300">
                                Хүрэлт: {promotion.reachCount}
                              </span>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-2">
                              {promotion.targetSegments.map((segment) => (
                                <span
                                  key={segment}
                                  className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-200"
                                >
                                  {getSegmentLabel(segment)}
                                </span>
                              ))}
                            </div>
                          </div>

                          {promotion.imageUrl ? (
                            <div className="h-20 w-28 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
                              <img src={promotion.imageUrl} alt={promotion.title} className="h-full w-full object-cover" />
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-3xl border border-slate-800/70 bg-slate-950/80 p-6 text-center text-slate-400">
                      Одоогоор зар/урамшуулал алга байна.
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm uppercase tracking-[0.28em] text-slate-400">Шинэ санал</p>
                    <h2 className="mt-2 text-xl font-semibold text-white">Өсөлтийн санаа</h2>
                  </div>
                  <TrendingUp className="h-6 w-6 text-emerald-300" />
                </div>

                <div className="mt-5 space-y-3 text-sm text-slate-300">
                  <div className="rounded-3xl border border-slate-800/70 bg-slate-950/80 p-4">
                    Үнэнч хэрэглэгчдэд зориулсан урамшуулал нийтлэх үед reachCount өснө.
                  </div>
                  <div className="rounded-3xl border border-slate-800/70 bg-slate-950/80 p-4">
                    Шинэ хэрэглэгчид рүү чиглэсэн зар нь шинэ захиалгын урсгалыг нэмэгдүүлнэ.
                  </div>
                  <div className="rounded-3xl border border-slate-800/70 bg-slate-950/80 p-4">
                    Хуучин хэрэглэгчдэд зориулсан сануулга зар нь буцаж ирэх боломжийг сайжруулна.
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
