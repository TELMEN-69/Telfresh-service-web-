import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgePercent,
  Building2,
  Clock,
  Globe,
  Heart,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Star,
  Tag,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import BusinessReviewsSection from '../components/BusinessReviewsSection';
import { businessApi, followingApi, promotionApi } from '../services/api';
import type { Promotion, Service } from '../types';
import type { BusinessDetail } from '../services/api';
import { formatDurationMinutes } from '../utils/duration';
import { CATEGORY_LABEL_MN, resolveCategoryKey } from '../utils/serviceCardHelpers';
import { getServiceImageSet } from '../utils/serviceImages';
import { getSafeImageSrc } from '../utils/image';

type GroupedServices = {
  categoryKey: string;
  categoryLabel: string;
  services: Service[];
};

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function getBusinessName(service: Service): string {
  return service.title || service.name;
}

function getBusinessAddress(service: Service): string | undefined {
  if (typeof service.address === 'string' && service.address.trim().length > 0) {
    return service.address;
  }

  if (service.location && typeof service.location === 'object' && 'address' in service.location) {
    const address = (service.location as { address?: string }).address;
    if (typeof address === 'string' && address.trim().length > 0) return address;
  }

  return undefined;
}

function getBusinessCity(service: Service): string | undefined {
  if (service.location && typeof service.location === 'object' && 'city' in service.location) {
    const city = (service.location as { city?: string }).city;
    if (typeof city === 'string' && city.trim().length > 0) return city;
  }

  return undefined;
}

function getWorkingHoursLabel(service: Service): string | null {
  const workingHours = service.workingHours;
  if (!workingHours) return null;

  if (typeof workingHours === 'string') return workingHours;

  const entries = Object.entries(workingHours);
  if (entries.length === 0) return null;

  return entries
    .map(([day, hours]) => `${day}: ${hours.open} - ${hours.close}`)
    .join(' • ');
}

function categoryLabelMn(categoryKey: string): string {
  const resolved = resolveCategoryKey(categoryKey, undefined, undefined);
  return resolved ? CATEGORY_LABEL_MN[resolved] : 'Үйлчилгээ';
}

export default function BusinessDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const decodedBusinessId = id ? safeDecodeURIComponent(id) : '';

  const { user } = useAppContext();
  const [business, setBusiness] = useState<BusinessDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [isNotFound, setIsNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeView, setActiveView] = useState<'overview' | 'book'>('overview');
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<string | null>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isFollowLoading, setIsFollowLoading] = useState(false);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [promotionsLoading, setPromotionsLoading] = useState(false);
  const [promotionsError, setPromotionsError] = useState('');

  const bookingRefId = 'business-booking-section';

  const loadBusiness = async () => {
    if (!decodedBusinessId) {
      setBusiness(null);
      setIsLoading(false);
      setIsNotFound(true);
      setErrorMessage('Business ID is missing.');
      return;
    }

    setIsFetching(true);
    setErrorMessage('');
    setIsNotFound(false);

    try {
      const payload = await businessApi.fetchBusinessById(decodedBusinessId);
      setBusiness(payload);
    } catch (error) {
      const err = error as Error & { status?: number };
      const is404 = err.status === 404 || err.message.includes('Бизнес олдсонгүй');
      setBusiness(null);
      setIsNotFound(is404);
      setErrorMessage(is404 ? '' : err.message || 'Бизнесийн мэдээлэл ачаалж чадсангүй.');
    } finally {
      setIsLoading(false);
      setIsFetching(false);
    }
  };

  useEffect(() => {
    void loadBusiness();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [decodedBusinessId]);

  useEffect(() => {
    if (!business?.id || !decodedBusinessId || !user?.id) {
      setIsFollowing(false);
      return;
    }

    let cancelled = false;
    setIsFollowLoading(true);

    void (async () => {
      try {
        const value = await followingApi.checkFollowing(decodedBusinessId);
        if (!cancelled) setIsFollowing(value);
      } catch {
        if (!cancelled) setIsFollowing(false);
      } finally {
        if (!cancelled) setIsFollowLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [business?.id, decodedBusinessId, user?.id]);

  useEffect(() => {
    if (!decodedBusinessId) return;

    let cancelled = false;
    setPromotionsLoading(true);
    setPromotionsError('');

    void (async () => {
      try {
        const value = await promotionApi.fetchPublicBusinessPromotions(decodedBusinessId);
        if (!cancelled) setPromotions(Array.isArray(value) ? value : []);
      } catch (error) {
        if (!cancelled) {
          setPromotions([]);
          setPromotionsError(error instanceof Error ? error.message : 'Урамшуулал ачаалж чадсангүй.');
        }
      } finally {
        if (!cancelled) setPromotionsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [decodedBusinessId]);

  useEffect(() => {
    if (activeView !== 'book') return;

    const el = document.getElementById(bookingRefId);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [activeView]);

  const groupedByCategory = useMemo((): GroupedServices[] => {
    if (!business) return [];

    const map = new Map<string, Service[]>();

    for (const service of business.services) {
      const key = resolveCategoryKey(service.category, service.title, service.name) || 'unknown';
      const list = map.get(key);
      if (list) list.push(service);
      else map.set(key, [service]);
    }

    return Array.from(map.entries())
      .map(([categoryKey, services]) => ({
        categoryKey,
        categoryLabel: categoryLabelMn(categoryKey),
        services: services.sort((a, b) => (b.rating || 0) - (a.rating || 0)),
      }))
      .sort((a, b) => b.services.length - a.services.length);
  }, [business]);

  useEffect(() => {
    if (activeView !== 'book') return;

    if (groupedByCategory.length === 0) {
      setSelectedCategoryKey(null);
      return;
    }

    setSelectedCategoryKey((prev) => {
      const stillExists = typeof prev === 'string' && groupedByCategory.some((group) => group.categoryKey === prev);
      return stillExists ? prev : groupedByCategory[0]!.categoryKey;
    });
  }, [activeView, groupedByCategory]);

  const selectedGroup = useMemo(() => {
    if (!selectedCategoryKey) return null;
    return groupedByCategory.find((group) => group.categoryKey === selectedCategoryKey) ?? null;
  }, [groupedByCategory, selectedCategoryKey]);

  const businessMedia = business
    ? (business as BusinessDetail & {
        thumbnail?: string;
        coverImage?: string | null;
        photo?: string | null;
        imageUrl?: string | null;
      })
    : null;

  const firstService = business?.services?.[0] ?? null;

  const heroImage = getSafeImageSrc(
    businessMedia?.thumbnail ||
      businessMedia?.coverImage ||
      businessMedia?.photo ||
      businessMedia?.imageUrl ||
      getServiceImageSet(firstService, businessMedia, business?.category).heroImage,
  );

  const openMapLink =
    typeof business?.latitude === 'number' && typeof business?.longitude === 'number'
      ? `https://www.google.com/maps?q=${business.latitude},${business.longitude}`
      : business?.address
        ? `https://www.google.com/maps/search/${encodeURIComponent(business.address)}`
        : null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 pt-20">
        <div className="mx-auto flex max-w-5xl items-center justify-center px-4 py-12">
          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-10 text-center shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-emerald-400" />
            <p className="mt-4 text-white">Бизнесийн мэдээлэл ачаалж байна...</p>
          </div>
        </div>
      </div>
    );
  }

  if (isNotFound) {
    return (
      <div className="min-h-screen bg-slate-950 pt-20">
        <div className="mx-auto max-w-2xl px-4 py-12">
          <div className="rounded-[2rem] border border-red-500/20 bg-slate-950/85 p-8 text-center shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <h1 className="text-2xl font-semibold text-white">Бизнес олдсонгүй</h1>
            <p className="mt-3 text-slate-400">Хуудас хуучирсан эсвэл буруу линк байна.</p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                onClick={() => navigate(-1)}
                className="rounded-full border border-slate-700 bg-slate-900/50 px-5 py-3 font-semibold text-slate-200 transition hover:border-emerald-400 hover:text-emerald-100"
              >
                Буцах
              </button>
              <button
                onClick={() => navigate('/businesses')}
                className="rounded-full bg-emerald-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                Бизнесүүд
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (errorMessage || !business) {
    return (
      <div className="min-h-screen bg-slate-950 pt-20">
        <div className="mx-auto max-w-2xl px-4 py-12">
          <div className="rounded-[2rem] border border-red-500/20 bg-slate-950/85 p-8 text-center shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <h1 className="text-2xl font-semibold text-white">Алдаа гарлаа</h1>
            <p className="mt-3 text-slate-400">{errorMessage || 'Бизнесийн мэдээлэл ачаалж чадсангүй.'}</p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                onClick={() => navigate(-1)}
                className="rounded-full border border-slate-700 bg-slate-900/50 px-5 py-3 font-semibold text-slate-200 transition hover:border-emerald-400 hover:text-emerald-100"
              >
                Буцах
              </button>
              <button
                onClick={() => void loadBusiness()}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
                Дахин оролдох
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const businessPhone = business.phone || firstService?.phone;
  const businessCity = business.city || (firstService ? getBusinessCity(firstService) : undefined) || '—';
  const businessAddress = business.address || (firstService ? getBusinessAddress(firstService) : undefined) || '—';
  const workingHoursLabel = firstService ? getWorkingHoursLabel(firstService) : null;
  const serviceCount = business.serviceCount ?? business.services.length ?? 0;

  return (
    <div className="min-h-screen bg-slate-950">
      <div className="relative">
        <div className="h-72 overflow-hidden border-b border-slate-800/90">
          <img src={heroImage} alt={business.name} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent" />
        </div>

        <button
          onClick={() => navigate(-1)}
          className="absolute left-4 top-4 z-10 inline-flex items-center gap-2 rounded-full bg-slate-950/70 px-4 py-2 text-slate-200 backdrop-blur-xl transition hover:bg-slate-900"
        >
          <ArrowLeft className="h-5 w-5" />
          Буцах
        </button>

        <div className="absolute inset-x-0 bottom-0">
          <div className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-emerald-400">
                  <Building2 className="h-6 w-6" />
                  <span className="text-xs font-semibold uppercase tracking-[0.25em]">Business</span>
                </div>
                <h1 className="mt-2 truncate text-4xl font-black text-white">{business.name}</h1>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-slate-300">
                  <span className="inline-flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-emerald-300" />
                    <span className="truncate">{businessAddress}</span>
                  </span>
                  {workingHoursLabel && (
                    <span className="inline-flex items-center gap-2">
                      <Clock className="h-4 w-4 text-emerald-300" />
                      <span className="truncate">{workingHoursLabel}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-start gap-3 md:items-end">
                {typeof business.ratingAvg === 'number' && (
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-800/80 bg-slate-950/50 px-4 py-2">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="font-semibold text-white">{business.ratingAvg.toFixed(1)}</span>
                    <span className="text-xs text-slate-400">({business.reviewsCountTotal || 0})</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (!decodedBusinessId) return;
                    if (!user) return;

                    void (async () => {
                      setIsFollowLoading(true);
                      try {
                        if (isFollowing) await followingApi.unfollowBusiness(decodedBusinessId);
                        else await followingApi.followBusiness(decodedBusinessId);

                        setIsFollowing((prev) => !prev);
                      } catch (e) {
                        console.warn('Failed to toggle follow:', e);
                      } finally {
                        setIsFollowLoading(false);
                      }
                    })();
                  }}
                  disabled={!user || isFollowLoading || !decodedBusinessId}
                  className={`inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    isFollowing
                      ? 'border-[#7c3aed] bg-[#7c3aed]/15 text-[#c4b5fd]'
                      : 'border-slate-800 bg-slate-900/50 text-slate-200 hover:border-[#7c3aed]/50 hover:text-[#c4b5fd]'
                  }`}
                  aria-label={isFollowing ? 'Бизнесийг дагахаа болих' : 'Бизнесийг дагах'}
                >
                  <Heart className="h-5 w-5" fill={isFollowing ? '#7c3aed' : 'none'} />
                  {isFollowing ? '❤️ Дагасан' : '❤️ Дагах'}
                </button>

                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveView('overview')}
                    className={`rounded-full border px-5 py-3 text-sm font-semibold transition ${
                      activeView === 'overview'
                        ? 'border-emerald-400 bg-emerald-400/10 text-emerald-300'
                        : 'border-slate-800 bg-slate-900/50 text-slate-200 hover:border-emerald-400 hover:text-emerald-100'
                    }`}
                  >
                    Ерөнхий
                  </button>
                  <button
                    onClick={() => setActiveView('book')}
                    className="rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                  >
                    Захиалах
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {activeView === 'overview' && (
          <div className="grid gap-8 lg:grid-cols-3">
            <section className="rounded-[2rem] border border-slate-800/90 bg-slate-950/40 p-6 backdrop-blur-xl lg:col-span-2">
              <h2 className="flex items-center gap-2 text-xl font-semibold text-white">
                <Tag className="h-5 w-5 text-emerald-300" />
                Ерөнхий мэдээлэл
              </h2>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-[1.75rem] border border-slate-800/90 bg-slate-900/50 p-5">
                  <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Үйлчилгээ</p>
                  <p className="mt-2 text-3xl font-bold text-white">{serviceCount}</p>
                  <p className="mt-2 text-sm text-slate-400">төрөл/сонголтууд</p>
                </div>

                <div className="rounded-[1.75rem] border border-slate-800/90 bg-slate-900/50 p-5">
                  <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Байршил</p>
                  <p className="mt-2 text-3xl font-bold text-white">{businessCity}</p>
                  <p className="mt-2 text-sm text-slate-400">{businessAddress}</p>
                </div>
              </div>

              <div className="mt-6 rounded-[1.75rem] border border-slate-800/90 bg-slate-900/50 p-5">
                <h3 className="text-lg font-semibold text-white">Холбоо барих</h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {businessPhone ? (
                    <a
                      href={`tel:${businessPhone}`}
                      className="inline-flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-950/50 px-4 py-3 text-slate-200 transition hover:border-emerald-400 hover:text-emerald-100"
                    >
                      <Phone className="h-4 w-4 text-emerald-300" />
                      {businessPhone}
                    </a>
                  ) : (
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/50 px-4 py-3 text-slate-400">
                      Утасны дугаар алга
                    </div>
                  )}

                  {business.website ? (
                    <a
                      href={business.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-950/50 px-4 py-3 text-slate-200 transition hover:border-emerald-400 hover:text-emerald-100"
                    >
                      <Globe className="h-4 w-4 text-emerald-300" />
                      Вэбсайт
                    </a>
                  ) : (
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/50 px-4 py-3 text-slate-400">
                      Вэбсайт алга
                    </div>
                  )}

                  {openMapLink ? (
                    <a
                      href={openMapLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-950/50 px-4 py-3 text-slate-200 transition hover:border-emerald-400 hover:text-emerald-100 sm:col-span-2"
                    >
                      <MapPin className="h-4 w-4 text-emerald-300" />
                      Газрын зураг дээр нээх
                    </a>
                  ) : null}
                </div>
              </div>

              <div className="mt-6 rounded-[1.75rem] border border-slate-800/90 bg-slate-900/50 p-5">
                <h3 className="text-lg font-semibold text-white">Товч тайлбар</h3>
                <p className="mt-3 text-slate-300">
                  Энэ бизнесийн үйлчилгээүүдээс сонгоод шууд захиалга хийнэ. “Захиалах” товч дээр үйлчилгээний төрлүүд гарч ирнэ.
                </p>
              </div>

              <div className="mt-8 rounded-[2rem] border border-slate-800/90 bg-slate-900/40 p-6">
                <div className="flex items-center gap-2">
                  <BadgePercent className="h-5 w-5 text-emerald-300" />
                  <h3 className="text-xl font-semibold text-white">Урамшуулал</h3>
                </div>

                <div className="mt-4">
                  {promotionsLoading ? (
                    <p className="text-slate-400">Урамшуулал ачаалж байна...</p>
                  ) : promotionsError ? (
                    <p className="text-sm text-red-300">{promotionsError}</p>
                  ) : promotions.length === 0 ? (
                    <p className="text-slate-400">Одоогоор идэвхтэй урамшуулал алга.</p>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                      {promotions.map((promotion) => (
                        <article
                          key={promotion.id}
                          className="rounded-[1.75rem] border border-slate-800/90 bg-slate-950/60 p-5"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                              <h4 className="truncate text-lg font-semibold text-white">{promotion.title}</h4>
                              <p className="mt-2 text-sm text-slate-300">{promotion.description}</p>
                            </div>
                            {typeof promotion.discountPercent === 'number' ? (
                              <div className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-sm font-semibold text-emerald-300">
                                -{promotion.discountPercent}%
                              </div>
                            ) : null}
                          </div>

                          <div className="mt-4 text-sm text-slate-400">
                            Дуусах хугацаа:{' '}
                            <span className="text-slate-200">{new Date(promotion.validUntil).toLocaleDateString()}</span>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <BusinessReviewsSection services={business.services} />

              <div className="mt-6">
                <button
                  onClick={() => setActiveView('book')}
                  className="w-full rounded-[1.5rem] bg-emerald-500 px-6 py-4 font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  Захиалах руу орох
                </button>
              </div>
            </section>

            <aside className="space-y-6">
              <div className="rounded-[2rem] border border-slate-800/90 bg-slate-900/50 p-6">
                <h3 className="text-lg font-semibold text-white">Фото</h3>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {business.services.slice(0, 6).map((service, index) => {
                    const image = getSafeImageSrc(
                      getServiceImageSet(service, businessMedia, service.category).heroImage,
                    );

                    return (
                      <div
                        key={service.id}
                        className="aspect-square overflow-hidden rounded-xl border border-slate-800/90 bg-slate-900"
                      >
                        <img src={image} alt={`${business.name} ${index + 1}`} className="h-full w-full object-cover" />
                      </div>
                    );
                  })}
                </div>
              </div>

              {typeof business.latitude === 'number' && typeof business.longitude === 'number' && (
                <div className="overflow-hidden rounded-[2rem] border border-slate-800/90 bg-slate-900/50 p-6">
                  <h3 className="text-lg font-semibold text-white">Газрын зураг</h3>
                  <div className="mt-4 overflow-hidden rounded-xl border border-slate-800/90">
                    <iframe
                      title="Business location map"
                      width="100%"
                      height="220"
                      style={{ border: 0 }}
                      src={`https://www.google.com/maps?q=${business.latitude},${business.longitude}&z=15&output=embed`}
                    />
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}

        {activeView === 'book' && (
          <section
            id={bookingRefId}
            className="rounded-[2rem] border border-slate-800/90 bg-slate-950/40 p-6 backdrop-blur-xl"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-white">Үйлчилгээний төрөл сонгох</h2>
                <p className="mt-2 text-slate-400">Төрөл бүрийн дотроос үйлчилгээ сонгоод захиалга хийнэ.</p>
              </div>

              <button
                onClick={() => setActiveView('overview')}
                className="rounded-full border border-slate-700 bg-slate-900/50 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-emerald-400 hover:text-emerald-100"
              >
                Ерөнхий рүү буцах
              </button>
            </div>

            <div className="mt-8 space-y-6">
              {groupedByCategory.length === 0 ? (
                <div className="rounded-[1.5rem] border border-slate-800/90 bg-slate-900/50 p-6 text-slate-400">
                  Энэ бизнес дээр үйлчилгээ олдсонгүй.
                </div>
              ) : (
                <>
                  <div className="rounded-[2rem] border border-slate-800/90 bg-slate-900/40 p-6 backdrop-blur-xl">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="text-xl font-semibold text-white">Үйлчилгээний төрөл</h3>
                        <p className="mt-2 text-sm text-slate-400">
                          Эхлээд төрлөө сонгоод дараа нь тухайн төрөл дотроосоо үйлчилгээ сонгоорой.
                        </p>
                      </div>

                      <div className="text-xs text-slate-400">{groupedByCategory.length} төрөл</div>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {groupedByCategory.map((group) => {
                        const isActive = selectedCategoryKey === group.categoryKey;
                        return (
                          <button
                            key={group.categoryKey}
                            onClick={() => setSelectedCategoryKey(group.categoryKey)}
                            className={`rounded-[1.5rem] border px-4 py-3 text-left transition ${
                              isActive
                                ? 'border-emerald-400 bg-emerald-400/10 text-emerald-300'
                                : 'border-slate-800/90 bg-slate-950/30 text-slate-200 hover:border-emerald-400/50 hover:text-emerald-200'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <div className="text-xs uppercase tracking-[0.25em] text-slate-500">TYPE</div>
                                <div className="mt-1 font-semibold text-white">{group.categoryLabel}</div>
                                <div className="mt-2 text-xs text-slate-400">{group.services.length} сонголт</div>
                              </div>
                              <div className="text-xl font-bold leading-none text-emerald-300">›</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/40 p-6 backdrop-blur-xl">
                    {!selectedGroup ? (
                      <div className="text-slate-400">Сонгох төрлөө сонгоно уу.</div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <h3 className="text-xl font-semibold text-white">{selectedGroup.categoryLabel}</h3>
                            <p className="mt-2 text-sm text-slate-400">{selectedGroup.services.length} үйлчилгээ</p>
                          </div>
                          <div className="text-xs text-slate-400">{selectedGroup.categoryKey}</div>
                        </div>

                        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                          {selectedGroup.services.map((service) => (
                            <div key={service.id} className="rounded-[1.75rem] border border-slate-800/90 bg-slate-950/40 p-5">
                              <div className="flex items-start justify-between gap-4">
                                <div className="min-w-0">
                                  <h4 className="truncate text-lg font-semibold text-white">
                                    {getBusinessName(service)}
                                  </h4>
                                  {service.address && (
                                    <p className="mt-2 flex items-center gap-2 truncate text-sm text-slate-400">
                                      <MapPin className="h-4 w-4 text-emerald-300" />
                                      {service.address}
                                    </p>
                                  )}
                                  <div className="mt-3 flex items-start justify-between gap-3">
                                    <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
                                      <span className="inline-flex items-center gap-2">
                                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                                        <span className="text-slate-200">
                                          {typeof service.rating === 'number' ? service.rating.toFixed(1) : '—'}
                                        </span>
                                      </span>
                                      <span className="text-slate-600">•</span>
                                      <span>{typeof service.reviewsCount === 'number' ? service.reviewsCount : 0} сэтгэгдэл</span>
                                      <span className="text-slate-600">•</span>
                                      <span>{formatDurationMinutes(service.duration)}</span>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        // Favorite flow is service-based in this project; keep page behavior unchanged.
                                      }}
                                      aria-label="Хадгалах"
                                      className="inline-flex items-center gap-1 rounded-full border border-slate-800/80 bg-slate-900/40 px-3 py-2 text-slate-300 transition hover:border-red-400/60 hover:text-red-200"
                                    >
                                      <Heart className="h-4 w-4 fill-current text-slate-400" />
                                      <span className="text-xs text-slate-400">0</span>
                                    </button>
                                  </div>
                                </div>

                                <div className="text-right">
                                  <div className="text-xl font-bold text-emerald-400">
                                    ₮{typeof service.price === 'number' ? service.price.toLocaleString() : '0'}
                                  </div>
                                  <Link
                                    to={`/booking/${service.id}`}
                                    className="mt-4 inline-block rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                                  >
                                    Захиалах
                                  </Link>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
