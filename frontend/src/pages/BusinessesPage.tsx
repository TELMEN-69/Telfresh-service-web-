import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeInfo,
  Building2,
  Check,
  MapPin,
  RefreshCw,
  SearchX,
  Star,
  Sparkles,
  Trash2,
} from 'lucide-react';
import BusinessesMap from '../components/BusinessesMap';
import { useAuth } from '../context/AuthContext';
import { useCategories } from '../hooks/useCategories';
import { businessApi } from '../services/api';
import {
  getValidCoordinates,
  hasNormalizedCoordinates,
  normalizeBusinessLocation,
  NormalizedBusinessLocation,
} from '../utils/normalizeBusinessLocation';
import { getBestImage } from '../utils/serviceImages';

type CategoryOption = {
  key: string;
  label: string;
};

type UserLocation = {
  lat: number;
  lng: number;
};

const CATEGORY_PRIORITY = ['gym', 'spa', 'esport', 'hair-salon', 'nail-salon', 'massage', 'yoga', 'pilates'];

const CATEGORY_LABELS: Record<string, string> = {
  all: 'Бүгд',
  gym: 'Фитнес',
  spa: 'Спа',
  esport: 'Esport',
  'hair-salon': 'Үсчин',
  'nail-salon': 'Хумсны',
  massage: 'Массаж',
  yoga: 'Иог',
  pilates: 'Пилатес',
};

function categoryLabelMn(categoryKey: string): string {
  return CATEGORY_LABELS[categoryKey] || categoryKey;
}

function normalizeCategoryKey(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : String(value ?? '').trim().toLowerCase();
}

const CATEGORY_KEY_ALIASES: Record<string, string> = {
  'e-sport': 'esport',
  'e sport': 'esport',
  sport: 'esport',
  sports: 'esport',
  'sports club': 'esport',
  'sports-club': 'esport',
  'sports & fitness': 'esport',
  'sports and fitness': 'esport',
};

function canonicalizeCategoryKey(value: unknown): string {
  const normalized = normalizeCategoryKey(value);
  return CATEGORY_KEY_ALIASES[normalized] || normalized;
}

function getBusinessCategoryKey(business: { category?: string }): string {
  return canonicalizeCategoryKey(business.category ?? '');
}

function getCategoryKeyFromApiCategory(category: { slug?: string | null; name?: string }): string {
  const slug = canonicalizeCategoryKey(category.slug ?? '');
  if (slug) return slug;
  return canonicalizeCategoryKey(category.name ?? '');
}

function getAddressLabel(business: { address?: string; city?: string }): string {
  if (business.address && business.address.trim()) return business.address;
  if (business.city && business.city.trim()) return business.city;
  return 'Байршлын мэдээлэл алга';
}

function businessToCardImage(business: NormalizedBusinessLocation): string {
  return getBestImage(business);
}

function LoadingSkeletonCard() {
  return (
    <div className="overflow-hidden rounded-[2rem] border border-slate-800/90 bg-slate-900/60 p-5">
      <div className="mb-4 aspect-[16/10] animate-pulse rounded-[1.5rem] bg-slate-800/70" />
      <div className="space-y-3">
        <div className="h-4 w-24 animate-pulse rounded-full bg-slate-800/70" />
        <div className="h-7 w-3/4 animate-pulse rounded-full bg-slate-800/70" />
        <div className="h-4 w-5/6 animate-pulse rounded-full bg-slate-800/60" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-4 w-24 animate-pulse rounded-full bg-slate-800/70" />
          <div className="h-4 w-20 animate-pulse rounded-full bg-slate-800/70" />
        </div>
      </div>
    </div>
  );
}

function LoadingSkeletonSidebar() {
  return (
    <aside className="rounded-[2rem] border border-slate-800/90 bg-slate-950/70 p-5 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
      <div className="h-3 w-28 animate-pulse rounded-full bg-slate-800/70" />
      <div className="mt-4 h-7 w-40 animate-pulse rounded-full bg-slate-800/70" />
      <div className="mt-3 h-4 w-full animate-pulse rounded-full bg-slate-800/60" />
      <div className="mt-2 h-4 w-5/6 animate-pulse rounded-full bg-slate-800/60" />
      <div className="mt-6 space-y-3">
        {Array.from({ length: 7 }).map((_, index) => (
          <div key={index} className="h-11 animate-pulse rounded-xl bg-slate-800/60" />
        ))}
      </div>
    </aside>
  );
}

export default function BusinessesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { categories: publicCategories } = useCategories();
  const [businesses, setBusinesses] = useState<NormalizedBusinessLocation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [userLocationError, setUserLocationError] = useState<string | null>(null);
  const [isLocatingUser, setIsLocatingUser] = useState(false);
  const [userLocationFocusKey, setUserLocationFocusKey] = useState(0);

  const isNormalUser = user?.role === 'user';

  const requestCurrentLocation = useCallback(
    () =>
      new Promise<UserLocation>((resolve, reject) => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
          reject(new Error('Байршил тодорхойлох боломжгүй байна.'));
          return;
        }

        navigator.geolocation.getCurrentPosition(
          (position) => {
            resolve({
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            });
          },
          (error) => {
            if (error.code === error.PERMISSION_DENIED) {
              reject(new Error('Байршлын зөвшөөрөл өгөөгүй тул зөвхөн байгууллагуудыг харуулж байна.'));
              return;
            }

            reject(new Error('Байршил авах боломжгүй байна.'));
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0,
          },
        );
      }),
    [],
  );

  const locateUser = useCallback(
    async (shouldFocus = false) => {
      if (!isNormalUser) return;

      setIsLocatingUser(true);
      setUserLocationError(null);

      try {
        const location = await requestCurrentLocation();
        setUserLocation(location);
        if (shouldFocus) setUserLocationFocusKey((value) => value + 1);
      } catch (error) {
        setUserLocationError(error instanceof Error ? error.message : 'Байршил авах боломжгүй байна.');
      } finally {
        setIsLocatingUser(false);
      }
    },
    [isNormalUser, requestCurrentLocation],
  );

  const loadBusinesses = async () => {
    setIsFetching(true);
    setFetchError('');

    try {
      const publicPayload = await businessApi.fetchPublicBusinesses();
      const publicBusinesses = Array.isArray(publicPayload)
        ? publicPayload.map((item) => normalizeBusinessLocation(item))
        : [];

      setBusinesses(publicBusinesses);
    } catch (error) {
      setFetchError(error instanceof Error ? error.message : 'Байгууллагын мэдээлэл ачааллах үед алдаа гарлаа.');
      setBusinesses([]);
    } finally {
      setIsLoading(false);
      setIsFetching(false);
    }
  };

  useEffect(() => {
    void loadBusinesses();
  }, []);

  useEffect(() => {
    if (!isNormalUser) {
      setUserLocation(null);
      setUserLocationError(null);
      return;
    }

    void locateUser(false);
  }, [isNormalUser, locateUser]);

  useEffect(() => {
    if (!selectedBusinessId) return;
    const el = document.getElementById(`biz-card-${selectedBusinessId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [selectedBusinessId]);

  const businessesAll = useMemo(() => {
    return [...businesses].sort((a, b) => {
      const ra = typeof a.ratingAvg === 'number' ? a.ratingAvg : -1;
      const rb = typeof b.ratingAvg === 'number' ? b.ratingAvg : -1;
      if (rb !== ra) return rb - ra;
      return (b.reviewsCountTotal || 0) - (a.reviewsCountTotal || 0);
    });
  }, [businesses]);

  const businessesWithCoordinates = useMemo(() => {
    return businessesAll.filter((business) => getValidCoordinates(business) !== null);
  }, [businessesAll]);

  const businessesVisible = useMemo(() => {
    if (selectedCategory === 'all') return businessesAll;
    return businessesAll.filter(
      (business) => getBusinessCategoryKey(business) === normalizeCategoryKey(String(selectedCategory)),
    );
  }, [businessesAll, selectedCategory]);

  const businessesVisibleWithCoordinates = useMemo(() => {
    if (selectedCategory === 'all') return businessesWithCoordinates;
    return businessesWithCoordinates.filter(
      (business) => getBusinessCategoryKey(business) === normalizeCategoryKey(String(selectedCategory)),
    );
  }, [businessesWithCoordinates, selectedCategory]);

  const categoryOptions = useMemo<CategoryOption[]>(() => {
    const apiCategories = publicCategories
      .filter((category) => category.isActive !== false && category.status !== 'inactive')
      .map((category) => {
        const key = getCategoryKeyFromApiCategory(category);
        return {
          key,
          label: category.name?.trim() ? category.name.trim() : categoryLabelMn(key),
        };
      })
      .filter((category) => category.key.length > 0);

    const businessKeys = businessesAll
      .map((business) => getBusinessCategoryKey(business))
      .filter((key): key is string => typeof key === 'string' && key.length > 0)
      .map((key) => ({
        key,
        label: categoryLabelMn(key),
      }));

    const merged = new Map<string, CategoryOption>();

    for (const category of [...apiCategories, ...businessKeys]) {
      if (!merged.has(category.key)) {
        merged.set(category.key, category);
      }
    }

    return Array.from(merged.values()).sort((a, b) => {
      const ai = CATEGORY_PRIORITY.indexOf(String(a.key));
      const bi = CATEGORY_PRIORITY.indexOf(String(b.key));
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });
  }, [businessesAll, publicCategories]);

  const activeCategoryLabel = selectedCategory === 'all' ? 'Бүгд' : categoryLabelMn(selectedCategory);
  const activeFilterCount = selectedCategory === 'all' ? 0 : 1;

  useEffect(() => {
    if (!selectedBusinessId) return;
    const exists = businessesVisible.some((business) => business.id === selectedBusinessId);
    if (!exists) setSelectedBusinessId(null);
  }, [businessesVisible, selectedBusinessId]);

  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return;

    console.table({
      totalBusinesses: businessesAll.length,
      validCoordinates: businessesWithCoordinates.length,
      missingCoordinates: businessesAll.length - businessesWithCoordinates.length,
      markersRendered: businessesVisibleWithCoordinates.length,
    });
  }, [businessesAll.length, businessesVisibleWithCoordinates.length, businessesWithCoordinates.length]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 pt-20">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.16),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(20,184,166,0.1),transparent_24%),linear-gradient(180deg,rgba(2,6,23,1),rgba(2,6,23,0.96))]" />
        <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-6 rounded-[2rem] border border-slate-800/90 bg-slate-950/70 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl sm:p-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="space-y-3">
                <div className="h-3 w-28 animate-pulse rounded-full bg-slate-800/70" />
                <div className="h-9 w-72 animate-pulse rounded-full bg-slate-800/70" />
                <div className="h-4 w-full max-w-2xl animate-pulse rounded-full bg-slate-800/60" />
              </div>
              <div className="h-11 w-28 animate-pulse rounded-full bg-slate-800/70" />
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
            <LoadingSkeletonSidebar />
            <div className="space-y-6">
              <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/70 p-5">
                <div className="h-4 w-40 animate-pulse rounded-full bg-slate-800/70" />
                <div className="mt-3 h-3 w-80 animate-pulse rounded-full bg-slate-800/60" />
                <div className="mt-4 h-[360px] animate-pulse rounded-[1.75rem] bg-slate-800/60" />
              </div>
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index}>
                    <LoadingSkeletonCard />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleResetCategory = () => {
    setSelectedCategory('all');
  };

  return (
    <div className="min-h-screen bg-slate-950 pt-20">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.16),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(20,184,166,0.1),transparent_24%),linear-gradient(180deg,rgba(2,6,23,1),rgba(2,6,23,0.96))]" />
      <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <section className="mb-6 rounded-[2rem] border border-slate-800/90 bg-slate-950/72 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl sm:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="max-w-3xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.28em] text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Бизнесүүд
              </p>
              <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-5xl">
                Байгууллага сонгоно уу
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400 sm:text-base">
                Газрын зураг дээр зөвхөн координаттай, идэвхтэй байгууллагууд харагдана.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => navigate(-1)}
                className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/60 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-emerald-400/60 hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                Буцах
              </button>

              <button
                onClick={() => void loadBusinesses()}
                className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-5 py-3 text-sm font-semibold text-emerald-300 transition hover:border-emerald-400/40 hover:bg-emerald-400/15 hover:text-emerald-200"
              >
                <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
                Шинэчлэх
              </button>
            </div>
          </div>

          {fetchError ? (
            <div className="mt-5 rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4 text-amber-100">
              <div className="flex items-start gap-3">
                <BadgeInfo className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-300" />
                <div className="min-w-0">
                  <p className="font-semibold text-white">Байгууллагын мэдээлэл ачааллах үед алдаа гарлаа.</p>
                  <p className="mt-1 text-sm text-amber-100/80">
                    Дахин оролдох товчоор backend-с data-г шинээр татаж үзнэ үү.
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {businessesAll.length === 0 ? (
          <section className="rounded-[2rem] border border-slate-800/90 bg-slate-950/72 p-10 text-center shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <SearchX className="mx-auto h-10 w-10 text-slate-500" />
            <h2 className="mt-4 text-2xl font-semibold text-white">Байршилтай байгууллага олдсонгүй.</h2>
            <p className="mt-2 text-slate-400">Координаттай, идэвхтэй business нэмэгдсэний дараа энд харагдана.</p>
            <div className="mt-6 flex items-center justify-center gap-3">
              {selectedCategory !== 'all' ? (
                <button
                  onClick={handleResetCategory}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/60 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-emerald-400/60 hover:text-white"
                >
                  <Trash2 className="h-4 w-4" />
                  Шүүлтүүр цэвэрлэх
                </button>
              ) : null}
              <button
                onClick={() => void loadBusinesses()}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                <RefreshCw className="h-4 w-4" />
                Дахин оролдох
              </button>
            </div>
          </section>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/72 p-5 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.28em] text-emerald-300">Шүүлтүүр</p>
                    <h2 className="mt-2 text-xl font-semibold text-white">Ангилал</h2>
                    <p className="mt-2 text-sm leading-6 text-slate-400">
                      Ангилал болон нөхцлөөр байгууллагуудыг шүүж хараарай.
                    </p>
                  </div>

                  {activeFilterCount > 0 ? (
                    <div className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                      {activeFilterCount} идэвхтэй
                    </div>
                  ) : null}
                </div>

                <div className="mt-5 space-y-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                      selectedCategory === 'all'
                        ? 'border-emerald-400 bg-emerald-400/12 text-emerald-300 shadow-[0_0_0_1px_rgba(16,185,129,0.1)]'
                        : 'border-slate-800/90 bg-slate-900/40 text-slate-200 hover:border-emerald-400/50 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Check className={`h-4 w-4 ${selectedCategory === 'all' ? 'opacity-100' : 'opacity-0'}`} />
                      Бүгд
                    </span>
                    <span className="text-xs font-medium text-slate-400">{businessesVisible.length}</span>
                  </button>

                  {categoryOptions.map((option) => {
                    const isActive = normalizeCategoryKey(String(selectedCategory)) === normalizeCategoryKey(String(option.key));
                    const count = businessesVisible.filter(
                      (business) => getBusinessCategoryKey(business) === normalizeCategoryKey(String(option.key)),
                    ).length;

                    return (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() => setSelectedCategory(option.key)}
                        className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                          isActive
                            ? 'border-emerald-400 bg-emerald-400/12 text-emerald-300 shadow-[0_0_0_1px_rgba(16,185,129,0.1)]'
                            : 'border-slate-800/90 bg-slate-900/40 text-slate-200 hover:border-emerald-400/50 hover:text-white'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <Check className={`h-4 w-4 ${isActive ? 'opacity-100' : 'opacity-0'}`} />
                          <span className="truncate">{option.label}</span>
                        </span>
                        <span className="text-xs font-medium text-slate-400">{count}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 flex items-center justify-between rounded-2xl border border-slate-800/90 bg-slate-900/50 px-4 py-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Идэвхтэй сонголт</p>
                    <p className="mt-1 text-sm font-semibold text-white">{activeCategoryLabel}</p>
                  </div>

                  {selectedCategory !== 'all' ? (
                    <button
                      onClick={handleResetCategory}
                      className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-950/50 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-emerald-400/60 hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Цэвэрлэх
                    </button>
                  ) : null}
                </div>
              </div>
            </aside>

            <section className="min-w-0 space-y-6">
              <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/72 p-5 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.28em] text-emerald-300">
                      Олдсон байгууллагууд
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <h2 className="text-2xl font-semibold text-white">{businessesVisible.length} байгууллага олдлоо</h2>
                      <span className="rounded-full border border-slate-800/90 bg-slate-900/50 px-3 py-1 text-sm text-slate-300">
                        Ангилал: {activeCategoryLabel}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-400">
                      Сонгосон ангилал болон байршлын дагуу харагдаж буй байгууллагууд.
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-800/90 bg-slate-900/50 px-4 py-2 text-sm text-slate-300">
                    <MapPin className="h-4 w-4 text-emerald-300" />
                    {businessesVisible.length} байршил
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-[2rem] border border-slate-800/90 bg-slate-950/72 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
                <div className="border-b border-slate-800/90 p-5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h3 className="text-xl font-semibold text-white">Газрын зураг</h3>
                      <p className="mt-1 text-sm text-slate-400">
                        Маркер дээр дарж байгууллагын мэдээллийг харах боломжтой.
                      </p>
                      {isNormalUser && userLocationError ? (
                        <p className="mt-2 text-sm text-amber-300">{userLocationError}</p>
                      ) : null}
                      {isNormalUser && !userLocationError && userLocation ? (
                        <p className="mt-2 text-sm text-emerald-300">Таны байршил газрын зураг дээр харагдаж байна.</p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {isNormalUser ? (
                        <button
                          type="button"
                          onClick={() => void locateUser(true)}
                          className="inline-flex items-center gap-2 rounded-full border border-sky-400/20 bg-sky-400/10 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:border-sky-400/40 hover:bg-sky-400/15 hover:text-white"
                        >
                          <MapPin className={`h-3.5 w-3.5 ${isLocatingUser ? 'animate-bounce' : ''}`} />
                          {isLocatingUser ? 'Байршил авч байна...' : 'Миний байршил'}
                        </button>
                      ) : null}
                      <div className="inline-flex items-center gap-2 rounded-full border border-slate-800/90 bg-slate-900/50 px-3 py-2 text-xs font-semibold text-slate-300">
                        <MapPin className="h-3.5 w-3.5 text-emerald-300" />
                        {businessesVisible.length} байршил
                      </div>
                    </div>
                  </div>
                </div>

                <div id="businesses-map" className="p-4 sm:p-5">
                  <BusinessesMap
                    businesses={businessesVisibleWithCoordinates}
                    selectedBusinessId={selectedBusinessId}
                    onSelectBusiness={(id) => setSelectedBusinessId(id)}
                    userLocation={isNormalUser ? userLocation : null}
                    userLocationFocusKey={userLocationFocusKey}
                  />
                </div>
              </div>

              <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/72 p-5 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h3 className="text-xl font-semibold text-white">Байгууллагууд</h3>
                    <p className="mt-1 text-sm text-slate-400">
                      Сонгосон ангилал болон байршлын дагуу харагдаж буй байгууллагууд.
                    </p>
                  </div>
                  <div className="text-sm text-slate-400">
                    {businessesVisible.length} / {businessesAll.length}
                  </div>
                </div>

                {businessesVisible.length === 0 ? (
                  <div className="mt-6 rounded-[1.75rem] border border-slate-800/90 bg-slate-900/40 p-10 text-center">
                    <SearchX className="mx-auto h-10 w-10 text-slate-500" />
                    <h4 className="mt-4 text-xl font-semibold text-white">Тохирох байгууллага олдсонгүй.</h4>
                    <p className="mt-2 text-slate-400">Шүүлтүүрээ өөрчилж дахин оролдоно уу.</p>
                    {selectedCategory !== 'all' ? (
                      <button
                        onClick={handleResetCategory}
                        className="mt-6 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/60 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-emerald-400/60 hover:text-white"
                      >
                        <Trash2 className="h-4 w-4" />
                        Шүүлтүүр цэвэрлэх
                      </button>
                    ) : null}
                  </div>
                ) : (
                  <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {businessesVisible.map((business) => {
                      const isSelected = selectedBusinessId === business.id;

                      const handleFocusOnMap = () => {
                        setSelectedBusinessId(business.id);
                        document.getElementById('businesses-map')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      };

                      return (
                        <div
                          key={business.id}
                          id={`biz-card-${business.id}`}
                          role="button"
                          tabIndex={0}
                          onClick={() => navigate(`/businesses/${encodeURIComponent(business.id)}`)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              navigate(`/businesses/${encodeURIComponent(business.id)}`);
                            }
                          }}
                          className={`group cursor-pointer overflow-hidden rounded-[2rem] border bg-slate-900/70 text-left shadow-glow shadow-slate-950/10 backdrop-blur-xl transition duration-200 hover:-translate-y-1 hover:bg-slate-900/90 hover:shadow-[0_30px_80px_rgba(2,6,23,0.28)] ${
                            isSelected
                              ? 'border-emerald-400/70 ring-2 ring-emerald-400/20'
                              : 'border-slate-800/90 hover:border-emerald-400/60'
                          }`}
                        >
                          <div className="border-b border-slate-800/80">
                            <div className="aspect-[16/10] w-full overflow-hidden">
                              <img
                                src={businessToCardImage(business)}
                                alt={business.name}
                                className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                              />
                            </div>
                          </div>

                          <div className="space-y-4 p-5">
                            <div className="flex items-start justify-between gap-4">
                              <div className="min-w-0">
                                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-300">
                                  <Building2 className="h-3.5 w-3.5" />
                                  Байгууллага
                                </div>
                                <h4 className="mt-3 line-clamp-2 text-xl font-semibold leading-tight text-white">
                                  {business.name}
                                </h4>
                                <div className="mt-3 flex items-start gap-2 text-sm text-slate-400">
                                  <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-300" />
                                  <span className="line-clamp-2">{getAddressLabel(business)}</span>
                                </div>
                                {!hasNormalizedCoordinates(business) ? (
                                  <div className="mt-3 inline-flex rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300">
                                    Газрын зурагт байршил дутуу
                                  </div>
                                ) : (
                                  <div className="mt-3 inline-flex rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                                    Газрын зураг дээр харагдана
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-col items-end gap-2">
                                {typeof business.ratingAvg === 'number' ? (
                                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-800/80 bg-slate-950/50 px-3 py-2">
                                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                                    <span className="text-sm font-semibold text-white">
                                      {business.ratingAvg.toFixed(1)}
                                    </span>
                                    <span className="text-xs text-slate-400">
                                      ({business.reviewsCountTotal || 0})
                                    </span>
                                  </div>
                                ) : null}

                                <div className="text-xs font-semibold text-slate-400">
                                  {business.serviceCount || 0} үйлчилгээ
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full border border-slate-800/90 bg-slate-950/50 px-3 py-1.5 text-xs font-semibold text-slate-300">
                                {business.serviceCount || 0} үйлчилгээ
                              </span>
                              {business.status ? (
                                <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                                  {business.status}
                                </span>
                              ) : null}
                            </div>

                            <div className="flex items-center justify-between border-t border-slate-800/80 pt-4">
                              <div className="text-sm text-slate-400">Дэлгэрэнгүй мэдээлэл үзэх</div>
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  handleFocusOnMap();
                                }}
                                className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition group-hover:bg-emerald-400"
                              >
                                Сонгох
                                <ArrowLeft className="h-4 w-4 rotate-180" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
