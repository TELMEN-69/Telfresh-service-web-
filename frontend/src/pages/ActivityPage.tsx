import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  CalendarDays,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Clock3,
  Eye,
  Filter,
  Heart,
  Info,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  UserCircle2,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { userActivityApi } from '../services/api';
import { Service } from '../types';

type ActivityAction =
  | 'view_service'
  | 'click_category'
  | 'search'
  | 'favorite'
  | 'unfavorite'
  | 'book'
  | 'review'
  | 'share'
  | 'login'
  | 'system';

interface UserActivity {
  id: string;
  action: ActivityAction;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

type ActivityFilterKey = 'all' | 'unread' | 'read' | 'view_service' | 'book' | 'review' | 'favorite' | 'system';

type ToastTone = 'success' | 'error';

interface ActivityFilterOption {
  key: ActivityFilterKey;
  label: string;
  icon: ReactNode;
}

const LOCAL_STORAGE_ACTIVITY_READ_IDS = 'telfresh_activity_read_ids';

const DAY_LABELS = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'] as const;

const FILTER_OPTIONS: ActivityFilterOption[] = [
  { key: 'all', label: 'Бүгд', icon: <Activity className="h-4 w-4" /> },
  { key: 'unread', label: 'Уншаагүй', icon: <Sparkles className="h-4 w-4" /> },
  { key: 'read', label: 'Уншсан', icon: <CheckCheck className="h-4 w-4" /> },
  { key: 'view_service', label: 'Үйлчилгээ үзсэн', icon: <Eye className="h-4 w-4" /> },
  { key: 'book', label: 'Захиалга хийсэн', icon: <CalendarDays className="h-4 w-4" /> },
  { key: 'review', label: 'Сэтгэгдэл үлдээсэн', icon: <MessageSquareText className="h-4 w-4" /> },
  { key: 'favorite', label: 'Дуртайд нэмсэн', icon: <Heart className="h-4 w-4" /> },
  { key: 'system', label: 'Системийн мэдэгдэл', icon: <Bell className="h-4 w-4" /> },
];

const ACTIVITY_META: Record<
  ActivityAction,
  {
    label: string;
    icon: ReactNode;
    accent: string;
    dot: string;
  }
> = {
  view_service: {
    label: 'Үйлчилгээ үзсэн',
    icon: <Eye className="h-4.5 w-4.5" />,
    accent: 'emerald',
    dot: 'bg-emerald-400',
  },
  click_category: {
    label: 'Ангилал сонгосон',
    icon: <Filter className="h-4.5 w-4.5" />,
    accent: 'cyan',
    dot: 'bg-cyan-400',
  },
  search: {
    label: 'Хайлт хийсэн',
    icon: <Search className="h-4.5 w-4.5" />,
    accent: 'violet',
    dot: 'bg-violet-400',
  },
  favorite: {
    label: 'Дуртайд нэмсэн',
    icon: <Heart className="h-4.5 w-4.5" />,
    accent: 'rose',
    dot: 'bg-rose-400',
  },
  unfavorite: {
    label: 'Дуртайгаас хассан',
    icon: <Heart className="h-4.5 w-4.5" />,
    accent: 'slate',
    dot: 'bg-slate-400',
  },
  book: {
    label: 'Захиалга хийсэн',
    icon: <CalendarDays className="h-4.5 w-4.5" />,
    accent: 'amber',
    dot: 'bg-amber-400',
  },
  review: {
    label: 'Сэтгэгдэл үлдээсэн',
    icon: <Star className="h-4.5 w-4.5" />,
    accent: 'cyan',
    dot: 'bg-cyan-400',
  },
  share: {
    label: 'Хуваалцсан',
    icon: <ChevronRight className="h-4.5 w-4.5" />,
    accent: 'slate',
    dot: 'bg-slate-400',
  },
  login: {
    label: 'Системд нэвтэрсэн',
    icon: <UserCircle2 className="h-4.5 w-4.5" />,
    accent: 'emerald',
    dot: 'bg-emerald-400',
  },
  system: {
    label: 'Системийн мэдэгдэл',
    icon: <Bell className="h-4.5 w-4.5" />,
    accent: 'emerald',
    dot: 'bg-emerald-400',
  },
};

const ACTION_FILTER_MATCHES: Record<Exclude<ActivityFilterKey, 'all' | 'unread' | 'read'>, ActivityAction[]> = {
  view_service: ['view_service'],
  book: ['book'],
  review: ['review'],
  favorite: ['favorite', 'unfavorite'],
  system: ['system', 'login', 'click_category', 'search', 'share'],
};

const safeString = (value: unknown): string | undefined => {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
};

const normalizeDate = (value: string | Date): Date | null => {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const pad = (value: number): string => String(value).padStart(2, '0');

const formatDateKey = (date: Date): string => `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;

const formatGroupedDateLabel = (date: Date): string => {
  const now = new Date();
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diffDays = Math.floor((startOfDay(now).getTime() - startOfDay(date).getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Өнөөдөр';
  if (diffDays === 1) return 'Өчигдөр';
  if (diffDays > 1 && diffDays < 7) return DAY_LABELS[date.getDay()] ?? 'Өдөр';

  return formatDateKey(date);
};

const formatRelativeTime = (value: string): string => {
  const date = normalizeDate(value);
  if (!date) return 'Саяхан';

  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));

  if (diffMinutes < 1) return 'Одоогоор';
  if (diffMinutes < 60) return `${diffMinutes} минутын өмнө`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} цагийн өмнө`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} өдрийн өмнө`;

  return formatDateKey(date);
};

const formatReadableCount = (value: number): string => new Intl.NumberFormat('mn-MN').format(Math.max(0, value));

const getActivityDescription = (activity: UserActivity, serviceName: string): string => {
  const safeName = serviceName || 'Үйлчилгээний мэдээлэл байхгүй';
  const query = safeString(activity.metadata?.query) ?? safeString(activity.metadata?.searchQuery);
  const categoryName = safeString(activity.metadata?.categoryName) ?? safeString(activity.metadata?.name);

  switch (activity.action) {
    case 'view_service':
      return `${safeName} үйлчилгээг үзсэн`;
    case 'click_category':
      return categoryName ? `“${categoryName}” ангиллыг сонгосон` : 'Ангилал дээр дарсан';
    case 'search':
      return query ? `“${query}” гэж хайсан` : 'Үйлчилгээ хайсан';
    case 'favorite':
      return `${safeName} үйлчилгээг дуртайд нэмсэн`;
    case 'unfavorite':
      return `${safeName} үйлчилгээг дуртайгаас хассан`;
    case 'book':
      return `${safeName} үйлчилгээг захиалсан`;
    case 'review': {
      const rating = typeof activity.metadata?.rating === 'number' ? activity.metadata.rating : null;
      return rating ? `${safeName} үйлчилгээнд ${rating}/5 үнэлгээ, сэтгэгдэл үлдээсэн` : `${safeName} үйлчилгээнд сэтгэгдэл үлдээсэн`;
    }
    case 'share':
      return `${safeName} үйлчилгээг хуваалцсан`;
    case 'login':
      return 'Системд нэвтэрсэн';
    case 'system':
      return safeString(activity.metadata?.message) ?? safeString(activity.metadata?.title) ?? 'Системийн мэдэгдэл';
    default:
      return `${safeName} үйлдэл хийсэн`;
  }
};

const getFriendlyErrorMessage = (): string => {
  return 'Үйл ажиллагааны мэдээлэл ачааллах үед алдаа гарлаа.';
};

const getActivityCategorySlug = (service: Service): string => {
  const category = typeof service.category === 'string' ? service.category : service.category?.name;
  const fallback = category || service.categoryId || 'service';
  return (
    String(fallback)
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'service'
  );
};

const isServiceActivity = (activity: UserActivity): boolean => activity.entityType === 'service' && !!activity.entityId;

const readStoredReadIds = (): Set<string> => {
  if (typeof window === 'undefined') return new Set<string>();

  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_ACTIVITY_READ_IDS);
    if (!raw) return new Set<string>();

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set<string>();

    return new Set(parsed.filter((item): item is string => typeof item === 'string'));
  } catch {
    return new Set<string>();
  }
};

const persistReadIds = (readIds: Set<string>): void => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LOCAL_STORAGE_ACTIVITY_READ_IDS, JSON.stringify(Array.from(readIds)));
};

const matchesFilter = (activity: UserActivity, filter: ActivityFilterKey, isRead: boolean): boolean => {
  if (filter === 'all') return true;
  if (filter === 'unread') return !isRead;
  if (filter === 'read') return isRead;

  const allowedActions = ACTION_FILTER_MATCHES[filter];
  return allowedActions.includes(activity.action);
};

const groupActivitiesByDate = (
  activities: UserActivity[]
): Array<{ label: string; items: UserActivity[]; sortTime: number }> => {
  const groups = new Map<string, { label: string; items: UserActivity[]; sortTime: number }>();

  activities.forEach((activity) => {
    const date = normalizeDate(activity.createdAt);
    if (!date) return;

    const key = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    const existing = groups.get(key);

    if (existing) {
      existing.items.push(activity);
      existing.sortTime = Math.max(existing.sortTime, date.getTime());
      return;
    }

    groups.set(key, {
      label: formatGroupedDateLabel(date),
      items: [activity],
      sortTime: date.getTime(),
    });
  });

  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      items: group.items.sort(
        (a, b) => (normalizeDate(b.createdAt)?.getTime() ?? 0) - (normalizeDate(a.createdAt)?.getTime() ?? 0)
      ),
    }))
    .sort((a, b) => b.sortTime - a.sortTime);
};

function ActivitySkeleton() {
  return (
    <div className="space-y-4">
      {[...Array(5)].map((_, index) => (
        <div key={index} className="rounded-3xl border border-slate-800/80 bg-slate-900/70 p-4 sm:p-5">
          <div className="flex items-start gap-4">
            <div className="h-10 w-10 animate-pulse rounded-2xl bg-slate-800/90" />
            <div className="min-w-0 flex-1 space-y-3">
              <div className="h-4 w-3/5 animate-pulse rounded-full bg-slate-800/90" />
              <div className="h-3 w-4/5 animate-pulse rounded-full bg-slate-800/80" />
              <div className="h-3 w-2/5 animate-pulse rounded-full bg-slate-800/70" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ActivityEmptyState({
  title,
  description,
  icon: Icon,
}: {
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-slate-800/80 bg-slate-950/50 px-6 py-14 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300 shadow-[0_0_0_1px_rgba(16,185,129,0.15)]">
        <Icon className="h-8 w-8" />
      </div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">{description}</p>
    </div>
  );
}

export default function ActivityPage() {
  const { services } = useAppContext();
  const navigate = useNavigate();

  const [activities, setActivities] = useState<UserActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<ActivityFilterKey>('all');
  const [readIds, setReadIds] = useState<Set<string>>(() => readStoredReadIds());
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastTone, setToastTone] = useState<ToastTone>('success');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const filterMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (!filterMenuRef.current) return;
      if (event.target instanceof Node && filterMenuRef.current.contains(event.target)) return;
      setIsFilterOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, []);

  useEffect(() => {
    if (!toastMessage) return;

    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const loadActivities = useCallback(async (mode: 'initial' | 'refresh' = 'initial') => {
    if (mode === 'initial') {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    setError(null);

    try {
      const result = await userActivityApi.fetchUserActivity(100, 0);
      const nextActivities = Array.isArray(result.activities)
        ? result.activities.filter((item): item is UserActivity => {
            return (
              !!item &&
              typeof item === 'object' &&
              typeof (item as UserActivity).id === 'string' &&
              typeof (item as UserActivity).action === 'string' &&
              typeof (item as UserActivity).entityId === 'string' &&
              typeof (item as UserActivity).createdAt === 'string'
            );
          })
        : [];

      setActivities(nextActivities);
    } catch {
      setActivities([]);
      setError(getFriendlyErrorMessage());
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadActivities('initial');
  }, [loadActivities]);

  const unreadCount = useMemo(
    () => activities.filter((activity) => !readIds.has(activity.id)).length,
    [activities, readIds]
  );
  const readCount = useMemo(() => activities.length - unreadCount, [activities.length, unreadCount]);
  const todayCount = useMemo(() => {
    const todayKey = formatDateKey(new Date());
    return activities.filter((activity) => {
      const date = normalizeDate(activity.createdAt);
      return date ? formatDateKey(date) === todayKey : false;
    }).length;
  }, [activities]);

  const filteredActivities = useMemo(
    () => activities.filter((activity) => matchesFilter(activity, selectedFilter, readIds.has(activity.id))),
    [activities, selectedFilter, readIds]
  );

  const groupedActivities = useMemo(() => groupActivitiesByDate(filteredActivities), [filteredActivities]);

  const totalCount = activities.length;

  const summaryCards = useMemo(
    () => [
      {
        label: 'Нийт үйл ажиллагаа',
        value: formatReadableCount(totalCount),
        icon: <Activity className="h-5 w-5" />,
        tone: 'emerald',
      },
      {
        label: 'Уншаагүй',
        value: formatReadableCount(unreadCount),
        icon: <Sparkles className="h-5 w-5" />,
        tone: 'cyan',
      },
      {
        label: 'Өнөөдрийн үйлдэл',
        value: formatReadableCount(todayCount),
        icon: <Clock3 className="h-5 w-5" />,
        tone: 'amber',
      },
    ],
    [totalCount, unreadCount, todayCount]
  );

  const selectedFilterLabel = FILTER_OPTIONS.find((option) => option.key === selectedFilter)?.label ?? 'Бүгд';
  const selectedFilterIcon =
    FILTER_OPTIONS.find((option) => option.key === selectedFilter)?.icon ?? <Filter className="h-4 w-4" />;

  const getServiceName = useCallback(
    (activity: UserActivity) => {
      const byEntity = isServiceActivity(activity)
        ? services.find((service) => service.id === activity.entityId)
        : undefined;
      const fromMetadata = safeString(activity.metadata?.serviceName) ?? safeString(activity.metadata?.name);

      return byEntity?.name || fromMetadata || 'Үйлчилгээний мэдээлэл байхгүй';
    },
    [services]
  );

  const handleMarkOneAsRead = useCallback((activityId: string) => {
    setReadIds((prev) => {
      if (prev.has(activityId)) return prev;
      const next = new Set<string>(Array.from(prev));
      next.add(activityId);
      persistReadIds(next);
      return next;
    });
  }, []);

  const handleMarkAllAsRead = useCallback(() => {
    if (!activities.length || unreadCount === 0) return;

    try {
      const next = new Set<string>(Array.from(readIds));
      activities.forEach((activity) => next.add(activity.id));
      setReadIds(next);
      persistReadIds(next);
      setToastTone('success');
      setToastMessage('Бүх үйл ажиллагааг уншсан гэж тэмдэглэлээ.');
    } catch {
      setToastTone('error');
      setToastMessage('Үйл ажиллагааг шинэчлэх үед алдаа гарлаа.');
    }
  }, [activities, readIds, unreadCount]);

  const handleRefresh = useCallback(async () => {
    await loadActivities('refresh');
    setToastTone('success');
    setToastMessage('Үйл ажиллагааны мэдээлэл шинэчлэгдлээ.');
  }, [loadActivities]);

  const handleRetry = useCallback(async () => {
    await loadActivities('initial');
  }, [loadActivities]);

  const handleActivityClick = useCallback(
    (activity: UserActivity) => {
      handleMarkOneAsRead(activity.id);

      const targetService = isServiceActivity(activity)
        ? services.find((service) => service.id === activity.entityId)
        : undefined;

      if (!targetService) return;

      const categorySlug = getActivityCategorySlug(targetService);
      navigate(`/service/${categorySlug}/${targetService.id}`);
    },
    [handleMarkOneAsRead, navigate, services]
  );

  const handleFilterSelect = useCallback((filter: ActivityFilterKey) => {
    setSelectedFilter(filter);
    setIsFilterOpen(false);
  }, []);

  const markAllButtonDisabled = unreadCount === 0 || activities.length === 0;
  const isFilterResultEmpty = !loading && !error && activities.length > 0 && filteredActivities.length === 0;

  const headerDateLabel = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())}`;
  }, []);

  return (
    <section className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="space-y-6 sm:space-y-8">
        <div className="overflow-hidden rounded-[2rem] border border-slate-800/80 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950/20 shadow-[0_24px_70px_rgba(2,6,23,0.45)]">
          <div className="border-b border-slate-800/80 bg-white/5 px-5 py-4 backdrop-blur-xl sm:px-6 sm:py-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  Premium activity center
                </div>

                <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Үйл ажиллагаа</h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
                  Таны сүүлийн үйлдэл, мэдэгдэл болон системийн идэвхийг нэг дороос хянах боломжтой.
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-800/80 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-300">
                    <CalendarDays className="h-3.5 w-3.5 text-emerald-300" />
                    {headerDateLabel}
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-800/80 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-300">
                    <Bell className="h-3.5 w-3.5 text-emerald-300" />
                    {formatReadableCount(unreadCount)} уншаагүй
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-800/80 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-300">
                    <CheckCheck className="h-3.5 w-3.5 text-emerald-300" />
                    {formatReadableCount(readCount)} уншсан
                  </div>
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-slate-800/80 bg-slate-950/60 p-4 shadow-[0_0_0_1px_rgba(16,185,129,0.08)] backdrop-blur-xl lg:min-w-[380px]">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
                  <Filter className="h-4 w-4 text-emerald-300" />
                  Хяналтын самбар
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div ref={filterMenuRef} className="relative sm:col-span-2">
                    <button
                      type="button"
                      onClick={() => setIsFilterOpen((prev) => !prev)}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-700/70 bg-slate-900/90 px-4 py-3 text-left text-sm font-medium text-slate-200 transition hover:border-emerald-400/40 hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
                    >
                      <span className="flex items-center gap-2">
                        <span className="text-emerald-300">{selectedFilterIcon}</span>
                        {selectedFilterLabel}
                      </span>
                      <ChevronDown className={`h-4 w-4 text-slate-400 transition ${isFilterOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {isFilterOpen ? (
                      <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-30 overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-950 shadow-[0_20px_50px_rgba(2,6,23,0.55)]">
                        <div className="max-h-[320px] overflow-auto p-2">
                          {FILTER_OPTIONS.map((option) => {
                            const isActive = option.key === selectedFilter;
                            return (
                              <button
                                key={option.key}
                                type="button"
                                onClick={() => handleFilterSelect(option.key)}
                                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                                  isActive
                                    ? 'bg-emerald-400/12 text-emerald-100 ring-1 ring-emerald-400/25'
                                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                                }`}
                              >
                                <span className={isActive ? 'text-emerald-300' : 'text-slate-400'}>{option.icon}</span>
                                <span className="flex-1">{option.label}</span>
                                {isActive ? <CheckCheck className="h-4 w-4 text-emerald-300" /> : null}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={handleMarkAllAsRead}
                    disabled={markAllButtonDisabled}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm font-semibold text-emerald-100 transition hover:border-emerald-400/35 hover:bg-emerald-400/15 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <CheckCheck className="h-4 w-4" />
                    {markAllButtonDisabled ? 'Бүгд уншсан байна' : 'Бүгдийг уншсан болгох'}
                  </button>

                  <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-700/70 bg-slate-900/90 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-600 hover:bg-slate-800/90 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {refreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                    Шинэчлэх
                  </button>
                </div>

                <div className="mt-4 rounded-2xl border border-slate-800/80 bg-slate-900/60 px-4 py-3 text-xs leading-5 text-slate-400">
                  <div className="flex items-start gap-2">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                    <p>Уншсан төлөв локал байдлаар хадгалагдана. Шүүлтүүр солиход timeline шууд шинэчлэгдэнэ.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-3 border-b border-slate-800/80 px-5 py-5 sm:px-6 sm:grid-cols-3">
            {summaryCards.map((card) => (
              <div
                key={card.label}
                className="rounded-3xl border border-slate-800/80 bg-slate-950/60 p-4 shadow-[0_10px_35px_rgba(2,6,23,0.22)] backdrop-blur-xl"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-400">{card.label}</p>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-white">{card.value}</p>
                  </div>
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${
                      card.tone === 'emerald'
                        ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300'
                        : card.tone === 'cyan'
                          ? 'border-cyan-400/20 bg-cyan-400/10 text-cyan-300'
                          : 'border-amber-400/20 bg-amber-400/10 text-amber-300'
                    }`}
                  >
                    {card.icon}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {toastMessage ? (
          <div
            className={`rounded-2xl border px-4 py-3 text-sm ${
              toastTone === 'success'
                ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-100'
                : 'border-rose-400/30 bg-rose-400/10 text-rose-100'
            }`}
          >
            {toastMessage}
          </div>
        ) : null}

        <div className="rounded-[2rem] border border-slate-800/80 bg-slate-950/80 p-5 shadow-[0_20px_55px_rgba(2,6,23,0.34)] backdrop-blur-xl sm:p-6">
          <div className="flex flex-col gap-2 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-white">Үйл ажиллагааны цагийн шугам</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">Сүүлийн үйлдлүүдийг огноогоор бүлэглэн харуулна.</p>
            </div>

            <div className="text-sm text-slate-400">
              {selectedFilterLabel} • {formatReadableCount(filteredActivities.length)} бичлэг
            </div>
          </div>

          <div className="mt-6">
            {loading ? (
              <ActivitySkeleton />
            ) : error ? (
              <div className="py-6">
                <ActivityEmptyState
                  icon={Activity}
                  title="Үйл ажиллагааны мэдээлэл ачааллах үед алдаа гарлаа."
                  description={error}
                />
                <div className="mt-5 flex justify-center">
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="inline-flex items-center gap-2 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-5 py-3 text-sm font-semibold text-emerald-100 transition hover:border-emerald-400/35 hover:bg-emerald-400/15"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Дахин оролдох
                  </button>
                </div>
              </div>
            ) : activities.length === 0 ? (
              <ActivityEmptyState
                icon={Activity}
                title="Одоогоор үйл ажиллагааны мэдээлэл алга."
                description="Та үйлчилгээ үзэх, захиалга хийх үед энд түүх харагдана."
              />
            ) : isFilterResultEmpty ? (
              <ActivityEmptyState
                icon={Filter}
                title="Сонгосон шүүлтүүрт тохирох үйл ажиллагаа олдсонгүй."
                description="Өөр шүүлтүүр сонгоод дахин шалгана уу."
              />
            ) : (
              <div className="space-y-8">
                {groupedActivities.map((group) => (
                  <section key={group.label} className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-full border border-slate-800/80 bg-slate-900/80 px-3 py-1.5 text-sm font-semibold text-white">
                        {group.label}
                      </div>
                      <div className="h-px flex-1 bg-gradient-to-r from-slate-800/80 to-transparent" />
                      <span className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
                        {formatReadableCount(group.items.length)} бичлэг
                      </span>
                    </div>

                    <div className="space-y-3">
                      {group.items.map((activity) => {
                        const isRead = readIds.has(activity.id);
                        const meta = ACTIVITY_META[activity.action] ?? ACTIVITY_META.system;
                        const serviceName = getServiceName(activity);
                        const description = getActivityDescription(activity, serviceName);
                        const relativeTime = formatRelativeTime(activity.createdAt);
                        const targetService = isServiceActivity(activity)
                          ? services.find((service) => service.id === activity.entityId)
                          : undefined;
                        const isClickable = Boolean(targetService);

                        return (
                          <button
                            key={activity.id}
                            type="button"
                            onClick={() => handleActivityClick(activity)}
                            className={`group w-full rounded-[1.5rem] border p-4 text-left transition-all sm:p-5 ${
                              isClickable ? 'cursor-pointer' : 'cursor-default'
                            } ${
                              isRead
                                ? 'border-slate-800/80 bg-slate-900/60 hover:border-slate-700/80 hover:bg-slate-900/80'
                                : 'border-emerald-400/30 bg-slate-900/90 shadow-[0_0_0_1px_rgba(16,185,129,0.08)] hover:border-emerald-400/45 hover:bg-slate-900'
                            }`}
                          >
                            <div className="flex items-start gap-4">
                              <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${
                                  meta.accent === 'emerald'
                                    ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300'
                                    : meta.accent === 'cyan'
                                      ? 'border-cyan-400/20 bg-cyan-400/10 text-cyan-300'
                                      : meta.accent === 'amber'
                                        ? 'border-amber-400/20 bg-amber-400/10 text-amber-300'
                                        : meta.accent === 'rose'
                                          ? 'border-rose-400/20 bg-rose-400/10 text-rose-300'
                                          : 'border-slate-700/70 bg-slate-800/70 text-slate-300'
                                }`}
                              >
                                {meta.icon}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h3 className="truncate text-base font-semibold text-white">{meta.label}</h3>
                                      {!isRead ? (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-xs font-semibold text-emerald-100">
                                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                                          Шинэ
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-slate-700/70 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-300">
                                          Уншсан
                                        </span>
                                      )}
                                    </div>

                                    <p className="mt-2 break-words text-sm leading-6 text-slate-300">{description}</p>
                                  </div>

                                  <div className="flex shrink-0 items-center gap-2 text-xs font-medium text-slate-500">
                                    <Clock3 className="h-3.5 w-3.5" />
                                    {relativeTime}
                                  </div>
                                </div>

                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                    <span className="rounded-full border border-slate-800/80 bg-slate-950/50 px-2.5 py-1">
                                      {formatDateKey(normalizeDate(activity.createdAt) ?? new Date())}
                                    </span>
                                    {targetService ? (
                                      <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-emerald-100">
                                        {targetService.name}
                                      </span>
                                    ) : null}
                                  </div>

                                  <div className="flex items-center gap-2 text-slate-500 transition group-hover:text-slate-300">
                                    <span className="text-xs font-medium">{isClickable ? 'Нээх' : 'Дэлгэрэнгүй'}</span>
                                    <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                                  </div>
                                </div>
                              </div>

                              <span
                                className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot} ${
                                  isRead ? 'opacity-30' : 'shadow-[0_0_0_4px_rgba(16,185,129,0.12)]'
                                }`}
                                aria-hidden="true"
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
