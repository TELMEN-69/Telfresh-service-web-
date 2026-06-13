import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  Clock3,
  DollarSign,
  Layers3,
  Megaphone,
  RefreshCw,
  Settings,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  Users,
  UserRound,
  BadgeCheck,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { bookingApi, teamApi } from '../services/api';
import { useBusinessServiceBookings } from '../hooks/useBusinessServiceBookings';
import { Booking, ServiceSummary, TeamMember } from '../types';
import { formatDurationMinutes } from '../utils/duration';
import { getServiceImage } from '../utils/serviceImages';
import {
  EmptyState,
  MiniTrendChart,
  QuickActionCard,
  SectionCard,
  SkeletonPanel,
  StatCard,
} from '../components/business-dashboard/BusinessDashboardPrimitives';

type TabType = 'dashboard' | 'bookings' | 'analytics' | 'settings';

function toISODateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function parseBookingDateTime(booking: Booking): Date | null {
  if (booking.date && booking.time) {
    const dt = new Date(`${booking.date}T${booking.time}`);
    if (!Number.isNaN(dt.getTime())) return dt;
  }

  if (booking.bookingDate) {
    const raw = booking.bookingDate instanceof Date ? booking.bookingDate : new Date(booking.bookingDate);
    if (!Number.isNaN(raw.getTime())) return raw;
  }

  if (booking.createdAt) {
    const raw = booking.createdAt instanceof Date ? booking.createdAt : new Date(booking.createdAt);
    if (!Number.isNaN(raw.getTime())) return raw;
  }

  return null;
}

function bookingDateKey(booking: Booking): string | null {
  const dt = parseBookingDateTime(booking);
  return dt ? toISODateKey(dt) : booking.date ?? null;
}

function formatTime(dt: Date | null, booking?: Booking): string {
  if (dt) {
    return dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  if (booking?.time) return booking.time;
  return '—';
}

function formatMoney(amount: number): string {
  return `₮${Math.max(0, Math.round(amount)).toLocaleString()}`;
}

function resolvePrice(service?: ServiceSummary | null): number {
  if (!service) return 0;
  const raw = service.price;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;

  const parsed = Number.parseFloat(String(raw));
  return Number.isFinite(parsed) ? parsed : 0;
}

function getStatusLabel(status: Booking['status']): string {
  switch (status) {
    case 'confirmed':
      return 'Баталгаажсан';
    case 'pending':
      return 'Хүлээгдэж буй';
    case 'completed':
      return 'Дууссан';
    case 'cancelled':
      return 'Цуцлагдсан';
    default:
      return status;
  }
}

function getStatusTone(status: Booking['status']): 'emerald' | 'amber' | 'rose' | 'slate' {
  switch (status) {
    case 'confirmed':
      return 'emerald';
    case 'pending':
      return 'amber';
    case 'cancelled':
      return 'rose';
    case 'completed':
    default:
      return 'slate';
  }
}

function getMemberInitials(member: TeamMember): string {
  const parts = member.name.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  if (parts.length === 0) return '??';
  return parts.map((part) => part[0]?.toUpperCase() ?? '?').join('');
}

function customerKey(booking: Booking): string {
  if (booking.userId) return `user:${booking.userId}`;
  if (booking.customerPhone) return `phone:${booking.customerPhone.trim().toLowerCase()}`;
  if (booking.customerName) return `name:${booking.customerName.trim().toLowerCase()}`;
  return `booking:${booking.id}`;
}

function getTrendDelta(current: number, previous: number): { label: string; tone: 'positive' | 'negative' | 'neutral' } {
  if (previous === 0) {
    if (current === 0) return { label: 'Өөрчлөлтгүй', tone: 'neutral' };
    return { label: '+100% vs өмнөх 7 хоног', tone: 'positive' };
  }

  const delta = ((current - previous) / previous) * 100;
  const sign = delta >= 0 ? '+' : '';
  return {
    label: `${sign}${Math.round(delta)}% vs өмнөх 7 хоног`,
    tone: delta > 0 ? 'positive' : delta < 0 ? 'negative' : 'neutral',
  };
}

function getDateWindowDaysBack(daysBack: number): Date {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - daysBack);
  return date;
}

export default function BusinessDashboardPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentBusiness } = useAppContext();

  const activeTab: TabType = useMemo(() => {
    if (location.pathname.startsWith('/business/bookings')) return 'bookings';

    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    if (tab === 'analytics' || tab === 'settings') return tab;

    return 'dashboard';
  }, [location.pathname, location.search]);

  const businessServices = useMemo(() => currentBusiness?.services ?? [], [currentBusiness?.services]);
  const serviceMap = useMemo(
    () => new Map(businessServices.map((service) => [service.id, service])),
    [businessServices]
  );

  const {
    bookings: businessBookings,
    loading: bookingsLoading,
    error: bookingsError,
    refetch: refetchBookings,
  } = useBusinessServiceBookings(businessServices, Boolean(currentBusiness?.id));

  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [teamLoading, setTeamLoading] = useState(false);
  const [teamError, setTeamError] = useState<string | null>(null);
  const [updatingBookingId, setUpdatingBookingId] = useState<string | null>(null);

  const businessId = currentBusiness?.id ?? '';
  const hasBusiness = Boolean(businessId);

  const loadTeamMembers = useCallback(async () => {
    if (!businessId) {
      setTeamMembers([]);
      setTeamError(null);
      setTeamLoading(false);
      return;
    }

    setTeamLoading(true);
    setTeamError(null);

    try {
      const members = await teamApi.fetchTeamMembers(businessId);
      setTeamMembers(Array.isArray(members) ? members : []);
    } catch (error) {
      setTeamMembers([]);
      setTeamError(error instanceof Error ? error.message : 'Багийн мэдээлэл ачаалж чадсангүй');
    } finally {
      setTeamLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    void loadTeamMembers();
  }, [loadTeamMembers]);

  const reloadDashboardData = useCallback(async () => {
    await Promise.all([refetchBookings(), loadTeamMembers()]);
  }, [loadTeamMembers, refetchBookings]);

  const updateBookingStatus = useCallback(
    async (bookingId: string, status: Booking['status']) => {
      setUpdatingBookingId(bookingId);
      try {
        await bookingApi.updateBookingStatusForBusinessOwner(bookingId, status);
        await refetchBookings();
      } catch (error) {
        setTeamError(error instanceof Error ? error.message : 'Захиалгын төлөв шинэчилж чадсангүй');
      } finally {
        setUpdatingBookingId(null);
      }
    },
    [refetchBookings]
  );

  const dashboardError = bookingsError || teamError;
  const isInitialLoading =
    hasBusiness && ((bookingsLoading && businessBookings.length === 0) || (teamLoading && teamMembers.length === 0));

  const todayKey = useMemo(() => toISODateKey(new Date()), []);
  const weekStart = useMemo(() => getDateWindowDaysBack(6), []);
  const previousWeekStart = useMemo(() => getDateWindowDaysBack(13), []);
  const previousWeekEnd = useMemo(() => getDateWindowDaysBack(7), []);

  const confirmedRelevantBookings = useMemo(() => {
    return businessBookings.filter((booking) => booking.status !== 'cancelled');
  }, [businessBookings]);

  const todaysBookings = useMemo(() => {
    return confirmedRelevantBookings.filter((booking) => bookingDateKey(booking) === todayKey);
  }, [confirmedRelevantBookings, todayKey]);

  const last7DaysBookings = useMemo(() => {
    return confirmedRelevantBookings.filter((booking) => {
      const dt = parseBookingDateTime(booking);
      return dt ? dt >= weekStart : false;
    });
  }, [confirmedRelevantBookings, weekStart]);

  const previous7DaysBookings = useMemo(() => {
    return confirmedRelevantBookings.filter((booking) => {
      const dt = parseBookingDateTime(booking);
      return dt ? dt >= previousWeekStart && dt < previousWeekEnd : false;
    });
  }, [confirmedRelevantBookings, previousWeekEnd, previousWeekStart]);

  const totalServices = businessServices.length;

  const serviceRatings = useMemo(() => {
    const ratings = businessServices
      .map((service) => (typeof service.rating === 'number' && Number.isFinite(service.rating) ? service.rating : null))
      .filter((rating): rating is number => rating !== null);

    if (ratings.length === 0) return 0;
    return ratings.reduce((sum, value) => sum + value, 0) / ratings.length;
  }, [businessServices]);

  const sevenDayRevenue = useMemo(() => {
    return last7DaysBookings.reduce((sum, booking) => {
      const service = serviceMap.get(booking.serviceId);
      const amount = resolvePrice(service ?? booking.service ?? null);
      if (booking.status === 'confirmed' || booking.status === 'completed') return sum + amount;
      return sum;
    }, 0);
  }, [last7DaysBookings, serviceMap]);

  const previousSevenDayRevenue = useMemo(() => {
    return previous7DaysBookings.reduce((sum, booking) => {
      const service = serviceMap.get(booking.serviceId);
      const amount = resolvePrice(service ?? booking.service ?? null);
      if (booking.status === 'confirmed' || booking.status === 'completed') return sum + amount;
      return sum;
    }, 0);
  }, [previous7DaysBookings, serviceMap]);

  const newCustomers7d = useMemo(() => {
    const firstSeen = new Map<string, Date>();

    for (const booking of businessBookings) {
      const dt = parseBookingDateTime(booking);
      if (!dt) continue;

      const key = customerKey(booking);
      const existing = firstSeen.get(key);
      if (!existing || dt < existing) {
        firstSeen.set(key, dt);
      }
    }

    return Array.from(firstSeen.values()).filter((date) => date >= weekStart).length;
  }, [businessBookings, weekStart]);

  const uniqueCustomers7d = useMemo(() => {
    const set = new Set<string>();
    for (const booking of last7DaysBookings) {
      set.add(customerKey(booking));
    }
    return set.size;
  }, [last7DaysBookings]);

  const activeServicesCount = useMemo(() => {
    return businessServices.filter((service) => service.status !== 'inactive').length;
  }, [businessServices]);

  const upcomingBookings = useMemo(() => {
    const now = new Date();

    return [...businessBookings]
      .filter((booking) => {
        if (booking.status !== 'confirmed' && booking.status !== 'pending') return false;
        const dt = parseBookingDateTime(booking);
        return dt ? dt >= now : false;
      })
      .sort((left, right) => {
        const leftTime = parseBookingDateTime(left)?.getTime() ?? 0;
        const rightTime = parseBookingDateTime(right)?.getTime() ?? 0;
        return leftTime - rightTime;
      })
      .slice(0, 5);
  }, [businessBookings]);

  const latestBookings = useMemo(() => {
    return [...businessBookings]
      .sort((left, right) => {
        const leftTime = parseBookingDateTime(left)?.getTime() ?? 0;
        const rightTime = parseBookingDateTime(right)?.getTime() ?? 0;
        return rightTime - leftTime;
      })
      .slice(0, 6);
  }, [businessBookings]);

  const weeklyRevenuePoints = useMemo(() => {
    return Array.from({ length: 7 }).map((_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));

      const dayKey = toISODateKey(date);
      const total = confirmedRelevantBookings.reduce((sum, booking) => {
        if (bookingDateKey(booking) !== dayKey) return sum;
        const service = serviceMap.get(booking.serviceId);
        const amount = resolvePrice(service ?? booking.service ?? null);
        if (booking.status === 'confirmed' || booking.status === 'completed') return sum + amount;
        return sum;
      }, 0);

      return {
        label: `${date.getDate()}`,
        value: total,
      };
    });
  }, [confirmedRelevantBookings, serviceMap]);

  const revenueTrend = useMemo(() => getTrendDelta(sevenDayRevenue, previousSevenDayRevenue), [
    previousSevenDayRevenue,
    sevenDayRevenue,
  ]);

  const serviceRanks = useMemo(() => {
    const rows = businessServices.map((service) => {
      const thisMonthRevenue = businessBookings.reduce((sum, booking) => {
        const dt = parseBookingDateTime(booking);
        if (!dt) return sum;
        if (dt < getDateWindowDaysBack(30)) return sum;
        if (booking.serviceId !== service.id) return sum;
        if (booking.status !== 'confirmed' && booking.status !== 'completed') return sum;
        return sum + resolvePrice(service);
      }, 0);

      const lastMonthRevenue = businessBookings.reduce((sum, booking) => {
        const dt = parseBookingDateTime(booking);
        if (!dt) return sum;
        const lastMonthStart = getDateWindowDaysBack(60);
        const lastMonthEnd = getDateWindowDaysBack(30);
        if (dt < lastMonthStart || dt >= lastMonthEnd) return sum;
        if (booking.serviceId !== service.id) return sum;
        if (booking.status !== 'confirmed' && booking.status !== 'completed') return sum;
        return sum + resolvePrice(service);
      }, 0);

      const bookingCount = businessBookings.filter((booking) => {
        const dt = parseBookingDateTime(booking);
        if (!dt) return false;
        return booking.serviceId === service.id && dt >= getDateWindowDaysBack(30);
      }).length;

      return {
        service,
        thisMonthRevenue,
        lastMonthRevenue,
        bookingCount,
      };
    });

    return rows.sort((left, right) => right.thisMonthRevenue - left.thisMonthRevenue);
  }, [businessBookings, businessServices]);

  const topTeamMember = useMemo(() => {
    if (teamMembers.length === 0) return null;

    return [...teamMembers].sort((left, right) => {
      const leftTime = left.createdAt ? new Date(left.createdAt).getTime() : 0;
      const rightTime = right.createdAt ? new Date(right.createdAt).getTime() : 0;
      return rightTime - leftTime;
    })[0];
  }, [teamMembers]);

  const topTeamMemberSummary = useMemo(() => {
    return {
      bookings: todaysBookings.length,
      rating: serviceRatings,
      revenue: sevenDayRevenue,
      teamSize: teamMembers.length,
    };
  }, [serviceRatings, sevenDayRevenue, teamMembers.length, todaysBookings.length]);

  const stats = useMemo(
    () => [
      {
        title: 'Өнөөдрийн захиалга',
        value: String(todaysBookings.length),
        helper: hasBusiness ? 'Өнөөдрийн идэвхтэй захиалгууд' : 'Бизнес сонгоогүй байна',
        icon: CalendarDays,
        delta: getTrendDelta(todaysBookings.length, previous7DaysBookings.length).label,
        deltaTone: getTrendDelta(todaysBookings.length, previous7DaysBookings.length).tone,
      },
      {
        title: 'Нийт үйлчилгээ',
        value: String(totalServices),
        helper: activeServicesCount > 0 ? `${activeServicesCount} идэвхтэй үйлчилгээ` : 'Идэвхтэй үйлчилгээ алга',
        icon: Store,
      },
      {
        title: '7 хоногийн орлого',
        value: formatMoney(sevenDayRevenue),
        helper: `${last7DaysBookings.length} захиалга дээр үндэслэв`,
        icon: DollarSign,
        delta: revenueTrend.label,
        deltaTone: revenueTrend.tone,
      },
      {
        title: 'Дундаж үнэлгээ',
        value: serviceRatings > 0 ? serviceRatings.toFixed(1) : '0.0',
        helper: serviceRatings > 0 ? 'Үйлчилгээний дундаж үнэлгээ' : 'Үнэлгээний data алга',
        icon: Star,
      },
      {
        title: 'Шинэ үйлчлүүлэгч',
        value: String(newCustomers7d),
        helper: `${uniqueCustomers7d} нийт үйлчлүүлэгч 7 хоногт`,
        icon: Users,
      },
    ],
    [
      activeServicesCount,
      hasBusiness,
      last7DaysBookings.length,
      newCustomers7d,
      previous7DaysBookings.length,
      revenueTrend.label,
      revenueTrend.tone,
      sevenDayRevenue,
      serviceRatings,
      totalServices,
      todaysBookings.length,
      uniqueCustomers7d,
    ]
  );

  const upcomingBookingItems = useMemo(() => {
    return upcomingBookings.map((booking) => {
      const service = serviceMap.get(booking.serviceId);
      const dt = parseBookingDateTime(booking);
      return {
        id: booking.id,
        time: formatTime(dt, booking),
        customer: booking.customerName || booking.user?.name || booking.userId || 'Хэрэглэгч',
        service: service?.name || service?.title || booking.service?.name || 'Үйлчилгээ',
        status: booking.status,
        amount: formatMoney(resolvePrice(service ?? booking.service ?? null)),
      };
    });
  }, [upcomingBookings, serviceMap]);

  const activityItems = useMemo(() => {
    return latestBookings.map((booking) => {
      const service = serviceMap.get(booking.serviceId);
      const dt = parseBookingDateTime(booking);
      return {
        id: booking.id,
        title: service?.name || service?.title || 'Үйлчилгээ',
        subtitle: booking.customerName || booking.user?.name || booking.userId || 'Хэрэглэгч',
        time: dt ? dt.toLocaleString() : '—',
        status: booking.status,
      };
    });
  }, [latestBookings, serviceMap]);

  const goTo = useCallback((path: string) => navigate(path), [navigate]);

  const renderDashboardHome = () => {
    if (isInitialLoading) {
      return (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="min-w-0">
                <SkeletonPanel lines={2} />
              </div>
            ))}
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <SkeletonPanel lines={4} />
            <SkeletonPanel lines={4} />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <SkeletonPanel lines={4} />
            <SkeletonPanel lines={3} />
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <section className="rounded-[2.25rem] border border-slate-800/90 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.16),transparent_28%),linear-gradient(180deg,rgba(15,23,42,0.96),rgba(2,6,23,0.98))] p-5 shadow-[0_26px_80px_rgba(15,23,42,0.32)] backdrop-blur-xl sm:p-6 lg:p-8">
          <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-200">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  {currentBusiness?.status === 'active' ? 'Идэвхтэй бизнес' : 'Business dashboard'}
                </span>

                <span className="inline-flex items-center gap-2 rounded-full border border-slate-700/70 bg-slate-900/80 px-3 py-1 text-xs font-medium text-slate-300">
                  <CalendarClock className="h-3.5 w-3.5 text-emerald-300" />
                  {new Date().toLocaleDateString('mn-MN', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>

              <h1 className="mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {currentBusiness?.name || 'Таны бизнес'}
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-400 sm:text-base">
                {currentBusiness?.category ? `${currentBusiness.category} · ` : ''}
                Өнөөдрийн борлуулалт, захиалга, үйлчилгээ, багийн идэвхийг нэг дороос харж, дараагийн action-аа хурдан авч
                хэрэгжүүлээрэй.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-slate-700/70 bg-slate-900/70 px-3 py-1 text-xs font-medium text-slate-300">
                  {totalServices} үйлчилгээ
                </span>
                <span className="rounded-full border border-slate-700/70 bg-slate-900/70 px-3 py-1 text-xs font-medium text-slate-300">
                  {teamMembers.length} багийн гишүүн
                </span>
                <span className="rounded-full border border-slate-700/70 bg-slate-900/70 px-3 py-1 text-xs font-medium text-slate-300">
                  {todaysBookings.length} өнөөдрийн захиалга
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 xl:justify-end">
              <button
                type="button"
                onClick={() => goTo('/business/services')}
                className="inline-flex items-center gap-2 rounded-full border border-slate-700/70 bg-slate-900/80 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-emerald-500/30 hover:text-white"
              >
                Үйлчилгээ удирдах
                <ChevronRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => goTo('/business/add')}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                <Sparkles className="h-4 w-4" />
                Үйлчилгээ нэмэх
              </button>
            </div>
          </div>
        </section>

        {dashboardError ? (
          <div className="rounded-[1.75rem] border border-amber-500/20 bg-amber-500/10 p-4 text-amber-100 shadow-[0_16px_40px_rgba(245,158,11,0.08)]">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-3">
                <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-3 text-amber-200">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold text-white">Dashboard data ачааллахад алдаа гарлаа</p>
                  <p className="mt-1 text-sm text-amber-100/80">
                    {bookingsError || teamError || 'Мэдээлэл татаж чадсангүй. Дахин оролдоно уу.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void reloadDashboardData()}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                <RefreshCw className="h-4 w-4" />
                Дахин оролдох
              </button>
            </div>
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {stats.map((stat) => (
            <div key={stat.title}>
              <StatCard
                title={stat.title}
                value={stat.value}
                helper={stat.helper}
                icon={stat.icon}
                delta={stat.delta}
                deltaTone={stat.deltaTone}
                empty={!hasBusiness}
              />
            </div>
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.35fr_0.95fr]">
          <SectionCard
            title="Сүүлийн 7 хоногийн орлого"
            subtitle="Compact chart card. 0₮ байсан ч layout эвдэрдэггүй."
            actionLabel="Борлуулалт"
            onAction={() => goTo('/business/sales')}
            actionTitle="Сүүлийн борлуулалтын дэлгэрэнгүй хуудас руу очих"
          >
            <MiniTrendChart
              points={weeklyRevenuePoints}
              label="Сүүлийн 7 хоног"
              total={formatMoney(sevenDayRevenue)}
              totalCaption={`${last7DaysBookings.length} захиалга · ${uniqueCustomers7d} үйлчлүүлэгч`}
              trendLabel={revenueTrend.label}
              trendTone={revenueTrend.tone}
            />
          </SectionCard>

          <SectionCard
            title="Ирэх захиалгууд"
            subtitle="Өнөөдөр болон дараах цагийн захиалгын preview."
            actionLabel="Захиалгууд"
            onAction={() => goTo('/business/bookings')}
            actionTitle="Захиалга удирдах хуудас руу очих"
          >
            {bookingsLoading && upcomingBookingItems.length === 0 ? (
              <SkeletonPanel lines={3} />
            ) : upcomingBookingItems.length > 0 ? (
              <div className="space-y-3">
                {upcomingBookingItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[1.35rem] border border-slate-800/80 bg-slate-950/75 p-4 shadow-[0_12px_24px_rgba(15,23,42,0.18)]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-white">
                          <Clock3 className="h-4 w-4 text-emerald-300" />
                          <p className="font-semibold">{item.time}</p>
                        </div>
                        <p className="mt-2 truncate text-sm font-medium text-white">{item.customer}</p>
                        <p className="mt-1 truncate text-sm text-slate-400">{item.service}</p>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <span className="inline-flex rounded-full border border-slate-700/70 bg-slate-900/80 px-3 py-1 text-xs font-semibold text-slate-200">
                          {getStatusLabel(item.status)}
                        </span>
                        <p className="text-sm font-semibold text-emerald-300">{item.amount}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={CalendarDays}
                title="Одоогоор ирэх захиалга алга"
                description="Шинэ захиалга үүсэхэд энд compact preview хэлбэрээр гарч ирнэ."
                actionLabel="Захиалгууд харах"
                onAction={() => goTo('/business/bookings')}
              />
            )}
          </SectionCard>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
          <SectionCard
            title="Захиалгын үйл ажиллагаа"
            subtitle="Latest booking events timeline."
            actionLabel="Аналитик"
            onAction={() => goTo('/business?tab=analytics')}
            actionTitle="Аналитик таб руу очих"
          >
            {bookingsLoading && activityItems.length === 0 ? (
              <SkeletonPanel lines={4} />
            ) : activityItems.length > 0 ? (
              <div className="space-y-3">
                {activityItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-4 rounded-[1.35rem] border border-slate-800/80 bg-slate-950/75 p-4"
                  >
                    <div className="mt-1 flex h-3 w-3 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_0_6px_rgba(16,185,129,0.12)]" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-white">{item.title}</p>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                            getStatusTone(item.status) === 'emerald'
                              ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-200'
                              : getStatusTone(item.status) === 'amber'
                                ? 'border-amber-500/20 bg-amber-500/10 text-amber-200'
                                : getStatusTone(item.status) === 'rose'
                                  ? 'border-rose-500/20 bg-rose-500/10 text-rose-200'
                                  : 'border-slate-700/70 bg-slate-900/80 text-slate-300'
                          }`}
                        >
                          {getStatusLabel(item.status)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-400">{item.subtitle}</p>
                      <p className="mt-2 text-xs text-slate-500">{item.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={CalendarClock}
                title="Одоогоор үйл ажиллагаа алга"
                description="Захиалгын шинэ үйлдэл орж ирэх үед timeline хэлбэрээр харагдана."
                actionLabel="Захиалга харах"
                onAction={() => goTo('/business/bookings')}
              />
            )}
          </SectionCard>

          <SectionCard
            title="Топ багийн гишүүн"
            subtitle="Business contract-д байгаа багийн мэдээллийг premium card хэлбэрээр харуулна."
            actionLabel="Баг"
            onAction={() => goTo('/business/team')}
            actionTitle="Багийн гишүүдийн хуудас руу очих"
          >
            {teamLoading && !topTeamMember ? (
              <SkeletonPanel lines={3} />
            ) : topTeamMember ? (
              <div className="space-y-4">
                <div className="rounded-[1.6rem] border border-slate-800/80 bg-slate-950/75 p-4">
                  <div className="flex items-start gap-4">
                    {topTeamMember.avatar ? (
                      <img
                        src={topTeamMember.avatar}
                        alt={topTeamMember.name}
                        className="h-14 w-14 rounded-2xl border border-slate-700/70 object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-700/70 bg-emerald-500/10 text-base font-semibold text-emerald-200">
                        {getMemberInitials(topTeamMember)}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-lg font-semibold text-white">{topTeamMember.name}</p>
                      <p className="mt-1 text-sm text-slate-400">{topTeamMember.email}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-200">
                          {topTeamMember.permissionRole}
                        </span>
                        <span className="rounded-full border border-slate-700/70 bg-slate-900/80 px-3 py-1 text-xs text-slate-300">
                          {topTeamMember.role}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-[1.35rem] border border-slate-800/80 bg-slate-950/75 p-4">
                    <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Bookings</p>
                    <p className="mt-2 text-2xl font-semibold text-white">{topTeamMemberSummary.bookings}</p>
                  </div>
                  <div className="rounded-[1.35rem] border border-slate-800/80 bg-slate-950/75 p-4">
                    <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Rating</p>
                    <p className="mt-2 text-2xl font-semibold text-white">
                      {topTeamMemberSummary.rating > 0 ? topTeamMemberSummary.rating.toFixed(1) : '0.0'}
                    </p>
                  </div>
                  <div className="rounded-[1.35rem] border border-slate-800/80 bg-slate-950/75 p-4">
                    <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Revenue</p>
                    <p className="mt-2 text-2xl font-semibold text-white">{formatMoney(topTeamMemberSummary.revenue)}</p>
                  </div>
                </div>

                <div className="rounded-[1.35rem] border border-slate-800/80 bg-slate-950/75 p-4 text-sm leading-6 text-slate-400">
                  Багийн гүйцэтгэлийн нарийвчилсан мэтгэлцээний өгөгдөл backend contract дээр тусдаа холбогдоогүй тул одоогоор
                  бизнесийн бодит booking/үнэлгээ/орлогын summary-г premium card дээр харуулж байна.
                </div>
              </div>
            ) : (
              <EmptyState
                icon={UserRound}
                title="Одоогоор багийн гишүүн алга"
                description="Багийн гишүүн нэммэгц энд avatar, мэдээлэл, ашигтай summary-г харах боломжтой."
                actionLabel="Багийн гишүүн нэмэх"
                onAction={() => goTo('/business/team')}
              />
            )}
          </SectionCard>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.45fr_0.95fr]">
          <SectionCard
            title="Топ үйлчилгээ"
            subtitle="Table-like ranking card. Data байхгүй үед premium empty state харуулна."
            actionLabel="Үйлчилгээ удирдах"
            onAction={() => goTo('/business/services')}
            actionTitle="Үйлчилгээний удирдлагын хуудас руу очих"
          >
            {businessServices.length === 0 ? (
              <EmptyState
                icon={Store}
                title="Одоогоор үйлчилгээ нэмээгүй байна"
                description="Үйлчилгээ нэмсний дараа сарын орлого, өмнөх сарын харьцуулалт, booking count харагдана."
                actionLabel="Үйлчилгээ нэмэх"
                onAction={() => goTo('/business/add')}
              />
            ) : (
              <div className="space-y-3">
                <div className="hidden grid-cols-12 gap-3 rounded-2xl px-4 pb-1 text-xs uppercase tracking-[0.24em] text-slate-500 md:grid">
                  <div className="col-span-5">Үйлчилгээ</div>
                  <div className="col-span-2 text-right">Энэ сар</div>
                  <div className="col-span-2 text-right">Өмнөх сар</div>
                  <div className="col-span-3 text-right">Захиалга</div>
                </div>

                {serviceRanks.slice(0, 5).map((row, index) => {
                  const service = row.service;
                  return (
                    <div
                      key={service.id}
                      className="grid gap-3 rounded-[1.35rem] border border-slate-800/80 bg-slate-950/75 p-4 md:grid-cols-12 md:items-center"
                    >
                      <div className="col-span-5 flex items-center gap-3 min-w-0">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-700/70 bg-slate-900/80 text-xs font-semibold text-slate-300">
                          {index + 1}
                        </span>

                        <img
                          src={getServiceImage(service)}
                          alt={service.name}
                          className="h-12 w-12 shrink-0 rounded-2xl border border-slate-700/70 object-cover"
                        />

                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">{service.name}</p>
                          <p className="mt-1 text-sm text-slate-400">
                            {formatDurationMinutes(service.duration)} · {service.status === 'inactive' ? 'Идэвхгүй' : 'Идэвхтэй'}
                          </p>
                        </div>
                      </div>

                      <div className="col-span-2 text-right text-sm font-semibold text-emerald-300 md:pr-1">
                        {formatMoney(row.thisMonthRevenue)}
                      </div>
                      <div className="col-span-2 text-right text-sm text-slate-300 md:pr-1">
                        {formatMoney(row.lastMonthRevenue)}
                      </div>
                      <div className="col-span-3 text-right text-sm text-slate-300">{row.bookingCount}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Шуурхай үйлдэл"
            subtitle="Dashboard дээрээс хамгийн хэрэгтэй page-ууд руу шууд үсрэх."
          >
            <div className="grid gap-3">
              <QuickActionCard
                icon={Sparkles}
                title="Үйлчилгээ нэмэх"
                description="Шинэ үйлчилгээ үүсгэх форм руу очно."
                onClick={() => goTo('/business/add')}
                tone="emerald"
                disabled={!hasBusiness}
                disabledReason="Бизнес сонгогдоогүй байна"
              />
              <QuickActionCard
                icon={CalendarDays}
                title="Захиалга харах"
                description="Өнөөдрийн болон ирэх захиалгаа удирдана."
                onClick={() => goTo('/business/bookings')}
                tone="slate"
                disabled={!hasBusiness}
                disabledReason="Бизнес сонгогдоогүй байна"
              />
              <QuickActionCard
                icon={Megaphone}
                title="Зар үүсгэх"
                description="Зар, урамшууллын хуудас руу шилжинэ."
                onClick={() => goTo('/business/segments')}
                tone="amber"
                disabled={!hasBusiness}
                disabledReason="Бизнес сонгогдоогүй байна"
              />
              <QuickActionCard
                icon={Settings}
                title="Тохиргоо засах"
                description="Бизнесийн тохиргооны таб руу очно."
                onClick={() => goTo('/business?tab=settings')}
                tone="slate"
                disabled={!hasBusiness}
                disabledReason="Бизнес сонгогдоогүй байна"
              />
            </div>
          </SectionCard>
        </div>
      </div>
    );
  };

  const renderBookingsPage = () => {
    const upcoming = upcomingBookings;
    const completed = [...businessBookings]
      .filter((booking) => booking.status === 'completed')
      .sort((left, right) => (parseBookingDateTime(right)?.getTime() ?? 0) - (parseBookingDateTime(left)?.getTime() ?? 0))
      .slice(0, 6);
    const cancelled = [...businessBookings]
      .filter((booking) => booking.status === 'cancelled')
      .sort((left, right) => (parseBookingDateTime(right)?.getTime() ?? 0) - (parseBookingDateTime(left)?.getTime() ?? 0))
      .slice(0, 6);

    const renderBookingRow = (booking: Booking) => {
      const service = serviceMap.get(booking.serviceId);
      const dt = parseBookingDateTime(booking);

      return (
        <div key={booking.id} className="rounded-[1.35rem] border border-slate-800/80 bg-slate-950/75 p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-white">{service?.name || service?.title || 'Үйлчилгээ'}</p>
              <p className="mt-1 text-sm text-slate-400">
                {booking.customerName || booking.user?.name || booking.userId || 'Хэрэглэгч'}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-4 w-4" />
                  {dt ? dt.toLocaleDateString() : booking.date ?? '—'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="h-4 w-4" />
                  {formatTime(dt, booking)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <DollarSign className="h-4 w-4" />
                  {formatMoney(resolvePrice(service ?? booking.service ?? null))}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-start gap-3 lg:items-end">
              <span className="inline-flex rounded-full border border-slate-700/70 bg-slate-900/80 px-3 py-1 text-xs font-semibold text-slate-200">
                {getStatusLabel(booking.status)}
              </span>

              {booking.status === 'pending' || booking.status === 'confirmed' ? (
                <div className="flex flex-wrap gap-2">
                  {booking.status === 'pending' ? (
                    <button
                      type="button"
                      onClick={() => void updateBookingStatus(booking.id, 'confirmed')}
                      disabled={updatingBookingId === booking.id}
                      className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Баталгаажуулах
                    </button>
                  ) : null}

                  {booking.status === 'confirmed' ? (
                    <button
                      type="button"
                      onClick={() => void updateBookingStatus(booking.id, 'completed')}
                      disabled={updatingBookingId === booking.id}
                      className="inline-flex items-center rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Дууссан болгох
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => void updateBookingStatus(booking.id, 'cancelled')}
                    disabled={updatingBookingId === booking.id}
                    className="inline-flex items-center rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Цуцлах
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      );
    };

    return (
      <div className="space-y-6">
        <section className="rounded-[2.25rem] border border-slate-800/90 bg-[linear-gradient(180deg,rgba(15,23,42,0.96),rgba(2,6,23,0.98))] p-6 shadow-[0_26px_80px_rgba(15,23,42,0.32)] backdrop-blur-xl">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-white">Захиалга удирдах</h1>
              <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-400">
                Ирэх, дууссан, цуцлагдсан захиалгыг premium list view дээр хянана.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void refetchBookings()}
                className="inline-flex items-center gap-2 rounded-full border border-slate-700/70 bg-slate-900/80 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-emerald-500/30 hover:text-white"
              >
                <RefreshCw className="h-4 w-4" />
                Шинэчлэх
              </button>
              <button
                type="button"
                onClick={() => goTo('/business/bookings')}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                <ChevronRight className="h-4 w-4" />
                Бүгдийг харах
              </button>
            </div>
          </div>
        </section>

        {bookingsLoading && businessBookings.length === 0 ? (
          <div className="grid gap-6 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="min-w-0">
                <SkeletonPanel lines={4} />
              </div>
            ))}
          </div>
        ) : bookingsError ? (
          <EmptyState
            icon={AlertTriangle}
            title="Захиалгын data татаж чадсангүй"
            description={bookingsError}
            actionLabel="Дахин оролдох"
            onAction={() => void refetchBookings()}
          />
        ) : (
          <div className="grid gap-6 xl:grid-cols-3">
            <SectionCard title="Ирэх захиалгууд" actionLabel="Самбар" onAction={() => goTo('/business')}>
              {upcoming.length > 0 ? <div className="space-y-3">{upcoming.map(renderBookingRow)}</div> : (
                <EmptyState
                  icon={CalendarDays}
                  title="Ирэх захиалга алга"
                  description="Шинэ захиалга баталгаажих үед энд харагдана."
                  actionLabel="Самбар руу буцах"
                  onAction={() => goTo('/business')}
                />
              )}
            </SectionCard>

            <SectionCard title="Дууссан захиалга">
              {completed.length > 0 ? <div className="space-y-3">{completed.map(renderBookingRow)}</div> : (
                <EmptyState
                  icon={BadgeCheck}
                  title="Дууссан захиалга алга"
                  description="Дууссан захиалгууд энд timeline мэт харагдана."
                />
              )}
            </SectionCard>

            <SectionCard title="Цуцлагдсан захиалга">
              {cancelled.length > 0 ? <div className="space-y-3">{cancelled.map(renderBookingRow)}</div> : (
                <EmptyState
                  icon={AlertTriangle}
                  title="Цуцлагдсан захиалга алга"
                  description="Цуцлагдсан захиалгууд энд тусдаа харагдана."
                />
              )}
            </SectionCard>
          </div>
        )}
      </div>
    );
  };

  const renderAnalytics = () => (
    <div className="space-y-6">
      <section className="rounded-[2.25rem] border border-slate-800/90 bg-[linear-gradient(180deg,rgba(15,23,42,0.96),rgba(2,6,23,0.98))] p-6 shadow-[0_26px_80px_rgba(15,23,42,0.32)] backdrop-blur-xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-white">Аналитик</h1>
            <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-400">
              Орлого, захиалгын өсөлт, үйлчлүүлэгчийн урсгалын товч тойм.
            </p>
          </div>

          <button
            type="button"
            onClick={() => goTo('/business/sales')}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            Борлуулалт
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <StatCard
          title="7 хоногийн орлого"
          value={formatMoney(sevenDayRevenue)}
          helper="Сүүлийн 7 хоногийн confirmed/completed захиалга"
          icon={TrendingUp}
          delta={revenueTrend.label}
          deltaTone={revenueTrend.tone}
        />
        <StatCard
          title="Өнөөдрийн захиалга"
          value={String(todaysBookings.length)}
          helper="Өнөөдрийн бүх идэвхтэй захиалга"
          icon={CalendarDays}
        />
        <StatCard
          title="Шинэ үйлчлүүлэгч"
          value={String(newCustomers7d)}
          helper="Сүүлийн 7 хоногт анх удаа ирсэн customer"
          icon={Users}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <SectionCard title="Revenue trend">
          <MiniTrendChart
            points={weeklyRevenuePoints}
            label="Сүүлийн 7 хоног"
            total={formatMoney(sevenDayRevenue)}
            totalCaption={`${last7DaysBookings.length} захиалга`}
            trendLabel={revenueTrend.label}
            trendTone={revenueTrend.tone}
          />
        </SectionCard>

        <SectionCard title="Аналитик summary">
          <div className="space-y-3">
            {[
              { label: 'Идэвхтэй үйлчилгээ', value: String(activeServicesCount) },
              { label: 'Нийт үйлчилгээ', value: String(totalServices) },
              { label: 'Багийн гишүүн', value: String(teamMembers.length) },
              { label: 'Үнэлгээ', value: serviceRatings > 0 ? serviceRatings.toFixed(1) : '0.0' },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between rounded-[1.35rem] border border-slate-800/80 bg-slate-950/75 px-4 py-3"
              >
                <span className="text-sm text-slate-400">{row.label}</span>
                <span className="text-sm font-semibold text-white">{row.value}</span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="space-y-6">
      <section className="rounded-[2.25rem] border border-slate-800/90 bg-[linear-gradient(180deg,rgba(15,23,42,0.96),rgba(2,6,23,0.98))] p-6 shadow-[0_26px_80px_rgba(15,23,42,0.32)] backdrop-blur-xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-white">Тохиргоо</h1>
            <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-400">
              Бизнесийн профайл, мэдэгдэл, тохиргоо руу шууд шилжинэ.
            </p>
          </div>

          <button
            type="button"
            onClick={() => goTo('/business/services')}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            Үйлчилгээ удирдах
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <SectionCard title="Хурдан тохиргоо">
          <div className="grid gap-3">
            <QuickActionCard
              icon={Settings}
              title="Тохиргоо засах"
              description="Business settings tab руу очно."
              onClick={() => goTo('/business?tab=settings')}
            />
            <QuickActionCard
              icon={Layers3}
              title="Зар & урамшуулал"
              description="Promotion/segment page нээх."
              onClick={() => goTo('/business/segments')}
              tone="amber"
            />
          </div>
        </SectionCard>

        <SectionCard title="Холбоотой page-ууд">
          <div className="grid gap-3">
            <QuickActionCard
              icon={Users}
              title="Багийн гишүүн"
              description="Team management page руу очно."
              onClick={() => goTo('/business/team')}
            />
            <QuickActionCard
              icon={TrendingUp}
              title="Sales & payments"
              description="Борлуулалт болон төлбөрийн дэлгэрэнгүй page."
              onClick={() => goTo('/business/sales')}
            />
          </div>
        </SectionCard>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'bookings':
        return renderBookingsPage();
      case 'analytics':
        return renderAnalytics();
      case 'settings':
        return renderSettings();
      case 'dashboard':
      default:
        return renderDashboardHome();
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {renderContent()}
    </div>
  );
}
