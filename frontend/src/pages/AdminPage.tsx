import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  Building2,
  CheckCircle,
  Loader2,
  MessageSquareText,
  Plus,
  Settings,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { adminApi } from '../services/adminApi';
import ReportsDashboard from '../components/admin/reports/ReportsDashboard';
import ServicePlacesManager from '../components/admin/service-places/ServicePlacesManager';
import AdminUsersPanel from '../components/admin/users/AdminUsersPanel';
import AdminAdvertisementsPanel from '../components/admin/advertisements/AdminAdvertisementsPanel';
import AdminCategoriesPanel from '../components/admin/categories/AdminCategoriesPanel';
import AdminSupportPanel from '../components/admin/support/AdminSupportPanel';
import {
  ActivitySection,
  DashboardEmptyState,
  DashboardHeader,
  DashboardSkeleton,
  InsightsSection,
  RatingSection,
  StatCard,
} from '../components/admin/dashboard/DashboardWidgets';
import type { AdminDashboardResponse, AdminSetting } from '../types';

type TabType = 'dashboard' | 'service-places' | 'users' | 'advertisements' | 'categories' | 'reports' | 'support' | 'settings';

function getTabFromPathname(pathname: string): TabType {
  if (pathname.includes('/admin/support')) return 'support';
  return 'dashboard';
}

type SettingType = 'text' | 'email' | 'url' | 'boolean';

type SettingMeta = {
  label: string;
  description: string;
  type: SettingType;
  placeholder?: string;
  trueLabel?: string;
  falseLabel?: string;
};

const DEFAULT_SETTING_META: SettingMeta = {
  label: 'Тохиргоо',
  description: 'Тохиргооны мэдээлэл',
  type: 'text',
};

const SETTING_META_MAP: Record<string, SettingMeta> = {
  featuredAdvertisementsEnabled: {
    label: 'Онцлох зар сурталчилгаа',
    description: 'Нүүр хуудсанд онцлох зар сурталчилгаа харагдах эсэхийг тохируулна.',
    type: 'boolean',
    trueLabel: 'Идэвхтэй',
    falseLabel: 'Идэвхгүй',
  },
  maintenanceMode: {
    label: 'Засвар үйлчилгээний горим',
    description: 'Системийг түр хугацаанд засвар үйлчилгээний горимд шилжүүлэх эсэхийг тохируулна.',
    type: 'boolean',
    trueLabel: 'Асаалттай',
    falseLabel: 'Унтраалттай',
  },
  siteName: {
    label: 'Системийн нэр',
    description: 'Вэб систем дээр харагдах нэрийг тохируулна.',
    type: 'text',
    placeholder: 'Жишээ: Smart Service Marketplace System',
  },
  supportEmail: {
    label: 'Тусламжийн имэйл',
    description: 'Хэрэглэгчид холбогдох тусламжийн имэйл хаягийг тохируулна.',
    type: 'email',
    placeholder: 'Жишээ: support@example.com',
  },
  contactPhone: {
    label: 'Холбоо барих утас',
    description: 'Хэрэглэгчид холбогдох утасны дугаарыг тохируулна.',
    type: 'text',
    placeholder: 'Жишээ: +976 9000 0000',
  },
  defaultLanguage: {
    label: 'Үндсэн хэл',
    description: 'Системийн анхдагч хэлийг тохируулна.',
    type: 'text',
    placeholder: 'Жишээ: mn',
  },
  allowRegistration: {
    label: 'Бүртгэл зөвшөөрөх',
    description: 'Шинэ хэрэглэгч бүртгүүлэх боломжтой эсэхийг тохируулна.',
    type: 'boolean',
    trueLabel: 'Идэвхтэй',
    falseLabel: 'Идэвхгүй',
  },
  maxFeaturedAds: {
    label: 'Онцлох зарын дээд тоо',
    description: 'Нүүр хуудсанд зэрэг харуулах онцлох зарын дээд хэмжээг тохируулна.',
    type: 'text',
    placeholder: 'Жишээ: 6',
  },
  systemNotice: {
    label: 'Системийн мэдэгдэл',
    description: 'Системийн түвшний ерөнхий мэдэгдэл харуулна.',
    type: 'text',
    placeholder: 'Жишээ: Засвар үйлчилгээний товлосон цагийг анхаарна уу.',
  },
  privacyPolicyUrl: {
    label: 'Нууцлалын бодлогын холбоос',
    description: 'Нууцлалын бодлогын хуудасны холбоосыг тохируулна.',
    type: 'url',
    placeholder: 'Жишээ: https://example.com/privacy',
  },
  termsUrl: {
    label: 'Үйлчилгээний нөхцөлийн холбоос',
    description: 'Үйлчилгээний нөхцөлийн хуудасны холбоосыг тохируулна.',
    type: 'url',
    placeholder: 'Жишээ: https://example.com/terms',
  },
};

function getSettingMeta(key: string): SettingMeta {
  return SETTING_META_MAP[key] ?? DEFAULT_SETTING_META;
}

function getSettingBooleanValue(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'on';
}

function toSettingPayloadValue(meta: SettingMeta, value: string): string {
  if (meta.type === 'boolean') {
    return String(getSettingBooleanValue(value));
  }

  return value;
}

function translateAdminMessage(message: string): string {
  const normalized = message.trim().toLowerCase();

  const map: Record<string, string> = {
    unauthorized: 'Энэ үйлдлийг хийх эрхгүй байна.',
    'request failed': 'Хүсэлт амжилтгүй боллоо.',
    'at least one setting is required': 'Доод тал нь нэг тохиргоо шаардлагатай.',
    'failed to update settings': 'Тохиргоо хадгалах үед алдаа гарлаа.',
    'failed to fetch settings': 'Тохиргоог ачаалж чадсангүй.',
    'settings updated successfully': 'Системийн тохиргоо амжилттай хадгалагдлаа.',
  };

  if (map[normalized]) return map[normalized];

  if (normalized.includes('setting') && normalized.includes('not found')) {
    return 'Тохиргоо олдсонгүй.';
  }

  return message;
}

function getErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : 'Something went wrong';
  return translateAdminMessage(message);
}

function formatNumber(value?: number): string {
  return value === undefined || value === null || Number.isNaN(value) ? '0' : value.toLocaleString();
}

const EMPTY_DASHBOARD: AdminDashboardResponse = {
  cards: {
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    totalBusinesses: 0,
    flaggedBusinesses: 0,
    totalServices: 0,
    totalBookings: 0,
    totalAdvertisements: 0,
    pendingAdvertisements: 0,
    totalSystemSettings: 0,
    totalActivities: 0,
  },
  userActivityByAction: [],
  servicePlaceRatings: [],
  advertisementViews: [],
  bookingTrends: [],
  topCategories: [],
};

const DEFAULT_ADMIN_SETTINGS: AdminSetting[] = [
  {
    id: 'default-setting-siteName',
    key: 'siteName',
    value: 'Tel Fresh',
    description: 'System display name',
    createdAt: new Date(0),
    updatedAt: new Date(0),
  },
  {
    id: 'default-setting-supportEmail',
    key: 'supportEmail',
    value: 'support@telfresh.com',
    description: 'Support contact email',
    createdAt: new Date(0),
    updatedAt: new Date(0),
  },
  {
    id: 'default-setting-maintenanceMode',
    key: 'maintenanceMode',
    value: 'false',
    description: 'Enable or disable maintenance mode',
    createdAt: new Date(0),
    updatedAt: new Date(0),
  },
  {
    id: 'default-setting-featuredAdvertisementsEnabled',
    key: 'featuredAdvertisementsEnabled',
    value: 'true',
    description: 'Controls whether advertisements are visible on the frontend',
    createdAt: new Date(0),
    updatedAt: new Date(0),
  },
];

export default function AdminPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAdmin, t } = useAppContext();

  const [activeTab, setActiveTab] = useState<TabType>(() => getTabFromPathname(location.pathname));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<AdminDashboardResponse | null>(null);
  const [settings, setSettings] = useState<AdminSetting[]>([]);
  const [dashboardLastUpdatedAt, setDashboardLastUpdatedAt] = useState<string | Date | null>(null);

  const [settingsDraft, setSettingsDraft] = useState<Record<string, { value: string }>>({});
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!isAdmin) navigate('/unauthorized');
  }, [isAdmin, navigate]);

  useEffect(() => {
    setActiveTab(getTabFromPathname(location.pathname));
  }, [location.pathname]);

  useEffect(() => {
    setSettingsDraft(
      settings.reduce<Record<string, { value: string }>>((acc, item) => {
        acc[item.key] = { value: item.value };
        return acc;
      }, {})
    );
  }, [settings]);

  const tabs = useMemo(
    () => [
      { id: 'dashboard' as const, label: t('admin.dashboard') || 'Dashboard', icon: BarChart3 },
      { id: 'service-places' as const, label: 'Үйлчилгээний газрууд', icon: ShieldAlert },
      { id: 'users' as const, label: 'Хэрэглэгчид', icon: Users },
      { id: 'advertisements' as const, label: 'Зар сурталчилгаа', icon: TrendingUp },
      { id: 'categories' as const, label: 'Ангилал', icon: Plus },
      { id: 'reports' as const, label: 'Тайлан статистик', icon: BarChart3 },
      { id: 'support' as const, label: 'Санал хүсэлт', icon: MessageSquareText },
      { id: 'settings' as const, label: 'Системийн тохиргоо', icon: Settings },
    ],
    [t]
  );

  const load = async (key: TabType) => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      if (key === 'dashboard') {
        const payload = await adminApi.fetchDashboard();
        setDashboard(payload);
        setDashboardLastUpdatedAt(new Date());
      }

      if (key === 'settings') {
        setSettings(await adminApi.fetchSettings());
      }
    } catch (err) {
      setError(getErrorMessage(err));
      if (key === 'dashboard') {
        setDashboard(EMPTY_DASHBOARD);
        setDashboardLastUpdatedAt(new Date());
      }
      if (key === 'settings') {
        setSettings(DEFAULT_ADMIN_SETTINGS);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(activeTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const updateSettings = async () => {
    setActionLoadingId('settings');
    setError('');
    setSuccess('');
    try {
      const updated = await adminApi.updateSettings(
        Object.keys(settingsDraft).map((key) => {
          const meta = getSettingMeta(key);
          const value = settingsDraft[key]?.value ?? '';
          return {
            key,
            value: toSettingPayloadValue(meta, value),
            description: meta.description,
          };
        })
      );
      setSettings(updated);
      setSuccess('Системийн тохиргоо амжилттай хадгалагдлаа.');
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setError(message ? translateAdminMessage(message) : 'Тохиргоо хадгалах үед алдаа гарлаа.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const renderDashboard = () => {
    const cards = dashboard?.cards;

    return (
      <div className="space-y-6">
        {loading || !dashboard ? (
          <DashboardSkeleton />
        ) : (
          <>
            {error ? (
              <div className="rounded-[2rem] border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  <span>Хянах самбарын мэдээлэл ачааллах үед алдаа гарлаа.</span>
                </div>
              </div>
            ) : null}

            <DashboardHeader
              title="Хянах самбар"
              description="Системийн хэрэглэгч, үйлчилгээ, идэвх болон рейтингийн ерөнхий мэдээллийг нэг дороос хянах боломжтой."
              lastUpdated={dashboardLastUpdatedAt}
              isRefreshing={loading}
              onRefresh={() => void load('dashboard')}
            />

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Нийт хэрэглэгчид"
                value={cards?.totalUsers ?? 0}
                description="Системд бүртгэлтэй бүх хэрэглэгч"
                icon={<Users className="h-5 w-5" />}
                tone="emerald"
              />
              <StatCard
                label="Идэвхтэй хэрэглэгчид"
                value={cards?.activeUsers ?? 0}
                description="Одоогоор идэвхтэй төлөвтэй хэрэглэгч"
                icon={<Users className="h-5 w-5" />}
                tone="cyan"
              />
              <StatCard
                label="Үйлчилгээний газрууд"
                value={cards?.totalBusinesses ?? 0}
                description="Бүртгэлтэй үйлчилгээний нийт газар"
                icon={<Building2 className="h-5 w-5" />}
                tone="amber"
              />
              <StatCard
                label="Зар сурталчилгаа"
                value={cards?.totalAdvertisements ?? 0}
                description="Нийт зар сурталчилгааны тоо"
                icon={<TrendingUp className="h-5 w-5" />}
                tone="violet"
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
              <ActivitySection activities={dashboard.userActivityByAction ?? []} />
              <RatingSection ratings={dashboard.servicePlaceRatings ?? []} />
            </div>

            <InsightsSection dashboard={dashboard} />

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Системийн товч мэдээлэл</p>
                    <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">Бүртгэл, идэвх, рейтингийн хураангуй</h2>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-800/70 bg-slate-900/70 p-4">
                    <p className="text-sm text-slate-400">Нийт үйлчилгээ</p>
                    <p className="mt-2 text-2xl font-semibold text-white">{formatNumber(cards?.totalServices ?? 0)}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-800/70 bg-slate-900/70 p-4">
                    <p className="text-sm text-slate-400">Нийт захиалга</p>
                    <p className="mt-2 text-2xl font-semibold text-white">{formatNumber(cards?.totalBookings ?? 0)}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-800/70 bg-slate-900/70 p-4">
                    <p className="text-sm text-slate-400">Идэвхгүй хэрэглэгчид</p>
                    <p className="mt-2 text-2xl font-semibold text-white">{formatNumber(cards?.inactiveUsers ?? 0)}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-800/70 bg-slate-900/70 p-4">
                    <p className="text-sm text-slate-400">Нийт үйлдэл</p>
                    <p className="mt-2 text-2xl font-semibold text-white">{formatNumber(cards?.totalActivities ?? 0)}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Сүүлийн үеийн тойм</p>
                    <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">Дэлгэрэнгүй мэдээлэл</h2>
                  </div>
                </div>

                <div className="mt-5">
                  {dashboard.userActivityByAction.length || dashboard.servicePlaceRatings.length ? (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-slate-800/70 bg-slate-900/70 p-4">
                        <p className="text-sm text-slate-400">Хамгийн идэвхтэй үйлдэл</p>
                        <p className="mt-2 text-lg font-semibold text-white">
                          {dashboard.userActivityByAction[0] ? dashboard.userActivityByAction[0].action : '—'}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-slate-800/70 bg-slate-900/70 p-4">
                        <p className="text-sm text-slate-400">Хамгийн өндөр үнэлгээтэй үйлчилгээний газар</p>
                        <p className="mt-2 text-lg font-semibold text-white">
                          {dashboard.servicePlaceRatings[0]?.name ?? '—'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <DashboardEmptyState
                      title="Одоогоор нэмэлт тойм мэдээлэл алга."
                      description="Өгөгдөл ирмэгц системийн товч мэдээлэл энд харагдана."
                      icon={<BarChart3 className="h-6 w-6" />}
                    />
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  const renderServicePlaces = () => <ServicePlacesManager />;

  const renderUsers = () => <AdminUsersPanel />;

  const renderAdvertisements = () => <AdminAdvertisementsPanel />;

  const renderCategories = () => <AdminCategoriesPanel />;

  const renderReports = () => <ReportsDashboard />;

  const renderSettings = () => (
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8">
        <h2 className="text-2xl font-semibold text-white">Системийн тохиргоо</h2>
        <p className="mt-2 text-slate-400">Гол тохиргоо харах, засах.</p>
      </div>

      {success ? (
        <div className="rounded-[2rem] border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            <span>{success}</span>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-[2rem] border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            <span>Системийн тохиргоо ачааллах үед алдаа гарлаа.</span>
          </div>
        </div>
      ) : null}

      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6">
        {loading ? (
          <div className="flex items-center justify-center py-10 text-slate-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Тохиргоо ачааллаж байна...
          </div>
        ) : settings.length ? (
          <div className="space-y-4">
            {settings.map((item) => {
              const meta = getSettingMeta(item.key);
              const currentValue = settingsDraft[item.key]?.value ?? item.value;

              return (
                <div key={item.id} className="rounded-3xl border border-slate-800/70 bg-slate-900/70 p-5">
                  <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
                    <div className="min-w-0">
                      <p className="text-base font-semibold text-white">{meta.label}</p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-400">{meta.description}</p>
                    </div>

                    <div className="w-full lg:w-[360px]">
                      {meta.type === 'boolean' ? (
                        <button
                          type="button"
                          onClick={() =>
                            setSettingsDraft((prev) => ({
                              ...prev,
                              [item.key]: {
                                value: String(!getSettingBooleanValue(currentValue)),
                              },
                            }))
                          }
                          className={[
                            'inline-flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition',
                            getSettingBooleanValue(currentValue)
                              ? 'border-emerald-400 bg-emerald-500/10 text-white'
                              : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500',
                          ].join(' ')}
                        >
                          <span className="font-medium">
                            {getSettingBooleanValue(currentValue) ? meta.trueLabel ?? 'Идэвхтэй' : meta.falseLabel ?? 'Идэвхгүй'}
                          </span>
                          <span
                            className={[
                              'relative inline-flex h-7 w-12 items-center rounded-full border transition',
                              getSettingBooleanValue(currentValue)
                                ? 'justify-end border-emerald-300 bg-emerald-400/30'
                                : 'justify-start border-slate-600 bg-slate-800',
                            ].join(' ')}
                            aria-hidden="true"
                          >
                            <span className="mx-1 h-5 w-5 rounded-full bg-white shadow-sm" />
                          </span>
                        </button>
                      ) : (
                        <input
                          type={meta.type}
                          value={currentValue}
                          onChange={(e) =>
                            setSettingsDraft((prev) => ({
                              ...prev,
                              [item.key]: {
                                value: e.target.value,
                              },
                            }))
                          }
                          placeholder={meta.placeholder}
                          className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                        />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={updateSettings}
                disabled={actionLoadingId === 'settings'}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
              >
                {actionLoadingId === 'settings' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                Хадгалах
              </button>
            </div>
          </div>
        ) : (
          <p className="text-slate-400">Тохиргооны мэдээлэл олдсонгүй.</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="flex">
        <aside className="hidden min-h-screen w-72 border-r border-slate-800/90 bg-slate-950/85 p-4 backdrop-blur-xl xl:block">
          <div className="p-4">
            <h1 className="text-xl font-semibold text-white">{t('admin.panelTitle') || 'Admin Panel'}</h1>
            <p className="mt-1 text-sm text-slate-500">Admin management console</p>
          </div>

          <nav className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    navigate(tab.id === 'support' ? '/admin/support' : '/admin');
                  }}
                  className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${
                    activeTab === tab.id ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-sm font-medium">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="flex-1 p-4 sm:p-6 xl:p-8">
          <div className="mb-6 xl:hidden">
            <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-4">
              <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.id);
                        navigate(tab.id === 'support' ? '/admin/support' : '/admin');
                      }}
                      className={`flex items-center gap-2 rounded-2xl px-3 py-3 text-left text-sm transition ${
                        activeTab === tab.id
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-900/70 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {error && activeTab !== 'dashboard' && activeTab !== 'settings' && activeTab !== 'reports' ? (
            <div className="mb-6 rounded-[2rem] border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                <span>{error}</span>
              </div>
            </div>
          ) : null}

          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'service-places' && renderServicePlaces()}
          {activeTab === 'users' && renderUsers()}
          {activeTab === 'advertisements' && renderAdvertisements()}
          {activeTab === 'categories' && renderCategories()}
          {activeTab === 'reports' && renderReports()}
          {activeTab === 'support' && <AdminSupportPanel />}
          {activeTab === 'settings' && renderSettings()}
        </main>
      </div>
    </div>
  );
}
