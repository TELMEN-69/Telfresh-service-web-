import { ChangeEvent, type ComponentType, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Building2,
  CalendarDays,
  ChevronRight,
  CircleAlert,
  Clock3,
  Heart,
  ImagePlus,
  LayoutDashboard,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  User,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { authApi } from '../services/api';
import { isSafeImageSrc } from '../utils/image';
import { Booking } from '../types';

type RoleKind = 'user' | 'businessman' | 'admin';

type StatCard = {
  label: string;
  value: string;
  hint: string;
  icon: ComponentType<{ className?: string }>;
  accent: 'emerald' | 'cyan' | 'amber';
};

type ShortcutCard = {
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  href: string;
  accent: 'emerald' | 'cyan';
};

function getBookingDateTime(booking: Booking) {
  if (booking.bookingDate) {
    const dt = booking.bookingDate instanceof Date ? booking.bookingDate : new Date(booking.bookingDate);
    if (!Number.isNaN(dt.getTime())) return dt;
  }

  if (booking.date && booking.time) {
    const dt = new Date(`${booking.date}T${booking.time}`);
    if (!Number.isNaN(dt.getTime())) return dt;
  }

  return null;
}

function formatBookingLabel(booking: Booking) {
  const dt = getBookingDateTime(booking);
  if (!dt) return 'Удахгүй болох захиалга';

  const now = new Date();
  const diffDays = Math.floor(
    (Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()) -
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) /
      (1000 * 60 * 60 * 24)
  );

  const timeLabel = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
  if (diffDays === 0) return `Өнөөдөр, ${timeLabel}`;
  if (diffDays === 1) return `Маргааш, ${timeLabel}`;
  return dt.toLocaleDateString('mn-MN', { month: '2-digit', day: '2-digit' });
}

function roleLabel(role?: RoleKind | null) {
  switch (role) {
    case 'admin':
      return 'Админ';
    case 'businessman':
      return 'Бизнес эрхлэгч';
    default:
      return 'Хэрэглэгч';
  }
}

function isValidAvatarSource(value: string) {
  return value.trim().length === 0 || isSafeImageSrc(value);
}

function isValidPhoneNumber(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return /^\+?[0-9\s()-]{7,20}$/.test(trimmed);
}

function StatCardView({ label, value, hint, icon: Icon, accent }: StatCard) {
  const accentClass =
    accent === 'cyan'
      ? 'border-cyan-400/20 bg-cyan-500/10 text-cyan-300'
      : accent === 'amber'
        ? 'border-amber-400/20 bg-amber-500/10 text-amber-300'
        : 'border-emerald-400/20 bg-emerald-500/10 text-emerald-300';

  return (
    <div className="rounded-3xl border border-slate-800/90 bg-slate-950/80 p-5 shadow-[0_18px_40px_rgba(2,6,23,0.22)] transition-colors">
      <div className="flex items-start gap-4">
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${accentClass}`}>
          <Icon className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">{hint}</p>
        </div>
      </div>
    </div>
  );
}

function ShortcutCardButton({ title, description, icon: Icon, href, accent }: ShortcutCard) {
  const navigate = useNavigate();
  const accentClass =
    accent === 'cyan'
      ? 'group-hover:border-cyan-400/40 group-hover:bg-cyan-500/10'
      : 'group-hover:border-emerald-400/40 group-hover:bg-emerald-500/10';

  return (
    <button
      type="button"
      onClick={() => navigate(href)}
      className="group w-full rounded-[1.75rem] border border-slate-800/90 bg-slate-950/80 p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-emerald-400/40 hover:shadow-[0_20px_50px_rgba(16,185,129,0.10)]"
    >
      <div className="flex items-start gap-4">
        <div
          className={[
            'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/90 text-emerald-300 transition',
            accentClass,
          ].join(' ')}
        >
          <Icon className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold text-white">{title}</h3>
            <ChevronRight className="h-4 w-4 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-emerald-300" />
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">{description}</p>
        </div>
      </div>
    </button>
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/80 p-8 shadow-[0_20px_50px_rgba(2,6,23,0.25)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-4">
            <div className="h-8 w-20 rounded-full bg-slate-800/90" />
            <div className="h-11 w-72 max-w-full rounded-2xl bg-slate-800/90" />
            <div className="h-5 w-[min(100%,38rem)] rounded-full bg-slate-800/80" />
          </div>
          <div className="flex gap-3">
            <div className="h-11 w-24 rounded-full bg-slate-800/90" />
            <div className="h-11 w-28 rounded-full bg-slate-800/90" />
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="space-y-6">
          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/80 p-7">
            <div className="flex flex-col gap-6 sm:flex-row">
              <div className="h-28 w-28 rounded-full bg-slate-800/90" />
              <div className="flex-1 space-y-3">
                <div className="h-8 w-56 rounded-full bg-slate-800/90" />
                <div className="h-5 w-64 rounded-full bg-slate-800/80" />
                <div className="h-5 w-44 rounded-full bg-slate-800/80" />
                <div className="grid gap-4 pt-4 sm:grid-cols-3">
                  <div className="h-28 rounded-3xl bg-slate-800/80" />
                  <div className="h-28 rounded-3xl bg-slate-800/80" />
                  <div className="h-28 rounded-3xl bg-slate-800/80" />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/80 p-7">
            <div className="space-y-3">
              <div className="h-7 w-48 rounded-full bg-slate-800/90" />
              <div className="h-5 w-96 max-w-full rounded-full bg-slate-800/80" />
            </div>

            <div className="mt-6 space-y-5">
              <div className="h-32 rounded-3xl bg-slate-800/80" />
              <div className="h-32 rounded-3xl bg-slate-800/80" />
              <div className="h-12 w-full rounded-full bg-slate-800/80" />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-1">
            <div className="h-36 rounded-3xl bg-slate-800/80" />
            <div className="h-36 rounded-3xl bg-slate-800/80" />
            <div className="h-36 rounded-3xl bg-slate-800/80" />
          </div>

          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/80 p-7">
            <div className="h-7 w-40 rounded-full bg-slate-800/90" />
            <div className="mt-4 space-y-4">
              <div className="h-28 rounded-[1.5rem] bg-slate-800/80" />
              <div className="h-28 rounded-[1.5rem] bg-slate-800/80" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyProfileState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 text-center shadow-[0_20px_50px_rgba(2,6,23,0.22)]">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-slate-700 bg-slate-900/90 text-amber-300">
        <CircleAlert className="h-7 w-7" />
      </div>
      <h2 className="mt-5 text-2xl font-semibold text-white">Профайлын мэдээлэл олдсонгүй.</h2>
      <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
        Профайл мэдээлэл ачааллах боломжгүй байна. Нэвтрэлтийн мэдээллээ шалгаад дахин оролдоно уу.
      </p>

      <button
        type="button"
        onClick={onRetry}
        className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
      >
        <RefreshCcw className="h-4 w-4" />
        Дахин оролдох
      </button>
    </div>
  );
}

export default function ProfilePage() {
  const {
    user,
    setUser,
    favorites,
    recentlyViewed,
    bookings,
    currentBusiness,
    isAdmin,
    isBusinessman,
    userInterests,
  } = useAppContext();

  const navigate = useNavigate();

  const [avatarUrl, setAvatarUrl] = useState(user?.avatar ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [isHydrated, setIsHydrated] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [avatarError, setAvatarError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    setAvatarUrl(user?.avatar ?? '');
    setAvatarLoadFailed(false);
    setPhone(user?.phone ?? '');
    setProfileError('');
    setProfileSuccess('');
    setAvatarError('');
    setPhoneError('');
  }, [user?.avatar, user?.phone, user?.id]);

  const upcomingBooking = useMemo(() => {
    const now = new Date();
    return [...bookings]
      .filter((booking) => {
        if (booking.status !== 'confirmed' && booking.status !== 'pending') return false;
        const dt = getBookingDateTime(booking);
        return dt ? dt >= now : false;
      })
      .sort((a, b) => (getBookingDateTime(a)?.getTime() ?? 0) - (getBookingDateTime(b)?.getTime() ?? 0))[0];
  }, [bookings]);

  const isUser = !isBusinessman && !isAdmin;
  const currentRole = roleLabel(user?.role as RoleKind | undefined);
  const interestCount = userInterests.length;
  const interestSummary =
    interestCount > 0
      ? `${interestCount} сонирхол сонгосон`
      : 'Танд илүү тохирох үйлчилгээ санал болгохын тулд сонирхлоо сонгоно уу';

  const userStats: StatCard[] = [
    { label: 'Дуртай үйлчилгээ', value: String(favorites.length), hint: 'Хадгалсан зүйлс', icon: Heart, accent: 'emerald' },
    { label: 'Сүүлд үзсэн', value: String(recentlyViewed.length), hint: 'Сүүлийн идэвх', icon: Sparkles, accent: 'cyan' },
    {
      label: 'Дараагийн захиалга',
      value: upcomingBooking ? '1' : '0',
      hint: upcomingBooking ? formatBookingLabel(upcomingBooking) : 'Одоогоор алга',
      icon: CalendarDays,
      accent: 'amber',
    },
  ];

  const businessmanStats: StatCard[] = [
    {
      label: 'Үйлчилгээ',
      value: String(currentBusiness?.services.filter((s) => s.status !== 'inactive').length ?? 0),
      hint: 'Идэвхтэй үйлчилгээ',
      icon: Building2,
      accent: 'emerald',
    },
    {
      label: 'Нийт',
      value: String(currentBusiness?.services.length ?? 0),
      hint: currentBusiness?.address ?? 'Хаяг оруулаагүй',
      icon: LayoutDashboard,
      accent: 'cyan',
    },
    {
      label: 'Төлөв',
      value: currentBusiness ? 'Бэлэн' : 'Сонгоогүй',
      hint: currentBusiness ? 'Бизнес самбар руу орно' : 'Бизнес үүсгэх шаардлагатай',
      icon: ShieldCheck,
      accent: 'amber',
    },
  ];

  const adminStats: StatCard[] = [
    { label: 'Эрх', value: 'Admin', hint: 'Системийн эрх', icon: ShieldCheck, accent: 'cyan' },
    { label: 'Дэмжлэг', value: '24/7', hint: 'Хүсэлт, санал', icon: Star, accent: 'emerald' },
    { label: 'Төлөв', value: 'Бэлэн', hint: 'Аналитик менежмент', icon: LayoutDashboard, accent: 'amber' },
  ];

  const stats = isBusinessman ? businessmanStats : isAdmin ? adminStats : userStats;

  const shortcutCards: ShortcutCard[] = isAdmin
    ? [
        {
          title: 'Админ самбар',
          description: 'Хүсэлт, хэрэглэгч, зөвшөөрөл.',
          icon: ShieldCheck,
          href: '/admin',
          accent: 'emerald',
        },
        {
          title: 'Аналитик',
          description: 'Төлөвлөгөө, статистик хяналт.',
          icon: BarChart3,
          href: '/analytics',
          accent: 'cyan',
        },
      ]
    : isBusinessman
      ? [
          {
            title: 'Бизнес dashboard',
            description: 'Үзүүлэлт, захиалга, хураангуй.',
            icon: LayoutDashboard,
            href: '/business',
            accent: 'emerald',
          },
          {
            title: 'Үйлчилгээ удирдах',
            description: 'Нэмэх, засах, идэвхжүүлэх.',
            icon: Building2,
            href: '/business/services',
            accent: 'cyan',
          },
        ]
      : [
          {
            title: 'Сонирхол тохируулах',
            description:
              interestCount > 0
                ? `${interestCount} сонирхол сонгосон`
                : 'Танд илүү тохирох үйлчилгээ санал болгохын тулд сонирхлоо сонгоно уу',
            icon: Sparkles,
            href: '/interests',
            accent: 'emerald',
          },
          {
            title: 'Захиалгууд',
            description: 'Удахгүй болох болон өнгөрсөн захиалгаа харна уу.',
            icon: CalendarDays,
            href: '/bookings',
            accent: 'cyan',
          },
        ];

  const avatarInitial = (user?.name ?? 'U').trim().charAt(0).toUpperCase();
  const hasVerifiedBadge = user?.isActive !== false;

  const validateProfileFields = () => {
    const nextAvatar = avatarUrl.trim();
    const nextPhone = phone.trim();

    let isValid = true;
    setAvatarError('');
    setPhoneError('');
    setProfileError('');

    if (nextAvatar && !isValidAvatarSource(nextAvatar)) {
      setAvatarError('Зургийн холбоос зөв оруулна уу.');
      isValid = false;
    }

    if (nextPhone && !isValidPhoneNumber(nextPhone)) {
      setPhoneError('Утасны дугаар зөв оруулна уу.');
      isValid = false;
    }

    return isValid;
  };

  const handleAvatarFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
        setAvatarError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async () => {
    if (!user || isSavingProfile) return;

    if (!validateProfileFields()) {
      return;
    }

    const trimmedAvatar = avatarUrl.trim();
    const trimmedPhone = phone.trim();

    const payload: { phone?: string; avatar?: string } = {};
    if (trimmedPhone) payload.phone = trimmedPhone;
    if (trimmedAvatar) payload.avatar = trimmedAvatar;

    if (Object.keys(payload).length === 0) {
      setProfileSuccess('Профайл амжилттай шинэчлэгдлээ.');
      window.setTimeout(() => setProfileSuccess(''), 3000);
      return;
    }

    setIsSavingProfile(true);
    setProfileError('');
    setProfileSuccess('');

    try {
      const updatedUser = await authApi.updateProfile(payload);
      setUser(updatedUser);
      setProfileSuccess('Профайл амжилттай шинэчлэгдлээ.');
      window.setTimeout(() => setProfileSuccess(''), 3000);
    } catch {
      setProfileError('Профайл шинэчлэх үед алдаа гарлаа.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSubmitBusinessRequest = () => {
    navigate('/settings');
  };

  if (!isHydrated) {
    return (
      <section className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        <ProfileSkeleton />
      </section>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        <EmptyProfileState onRetry={() => navigate('/login')} />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
      <div className="space-y-6">
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-[0_22px_55px_rgba(2,6,23,0.24)] backdrop-blur-xl sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-300">
                <User className="h-4 w-4" />
                {currentRole}
              </div>

              <div className="space-y-3">
                <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">Профайл</h1>
                <p className="max-w-3xl text-sm leading-relaxed text-slate-400 sm:text-base">
                  Профайл, захиалга, тохиргоогоо удирдана уу. Хэрэглэгчийн төрлөөс хамаарч өөр өөр хяналтын хэсэг харагдана.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/settings')}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-slate-700/90 bg-slate-900/80 px-5 py-3 text-sm font-semibold text-white transition hover:border-emerald-400/40 hover:bg-slate-900 sm:flex-none"
              >
                <Settings className="h-4 w-4" />
                Тохиргоо
              </button>
              <button
                type="button"
                onClick={() => void handleSaveProfile()}
                disabled={isSavingProfile}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
              >
                {isSavingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <ChevronRight className="h-4 w-4" />}
                {isSavingProfile ? 'Хадгалж байна...' : 'Хадгалах'}
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div className="space-y-6">
            <div className="rounded-[2rem] border border-slate-800/90 bg-gradient-to-br from-slate-900 via-slate-950 to-emerald-950/30 p-6 shadow-[0_22px_60px_rgba(2,6,23,0.24)] backdrop-blur-xl sm:p-7">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                <div className="relative mx-auto sm:mx-0">
                  <div className="absolute inset-0 rounded-full bg-emerald-400/25 blur-xl" />
                  <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-emerald-400/70 bg-slate-900 p-1 shadow-[0_0_0_6px_rgba(16,185,129,0.08)]">
                    {avatarUrl.trim() && !avatarLoadFailed ? (
                      <img
                        src={avatarUrl}
                        alt={user?.name ?? 'Хэрэглэгч'}
                        className="h-full w-full rounded-full object-cover"
                        onError={() => {
                          setAvatarLoadFailed(true);
                        }}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center rounded-full bg-slate-900 text-4xl font-semibold text-emerald-300">
                        {avatarInitial}
                      </div>
                    )}
                    {!avatarUrl.trim() ? null : (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/0">
                        <span className="sr-only">Profile avatar</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{user?.name ?? 'Admin User 2'}</h2>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-200">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {currentRole}
                    </span>
                    {hasVerifiedBadge ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-200">
                        <BadgeCheck className="h-3.5 w-3.5" />
                        Баталгаажсан
                      </span>
                    ) : null}
                  </div>

                  <div className="grid gap-3 text-sm text-slate-300 sm:grid-cols-2">
                    <div className="flex items-center gap-2 rounded-2xl border border-slate-800/80 bg-slate-950/60 px-4 py-3">
                      <Mail className="h-4 w-4 shrink-0 text-slate-500" />
                      <span className="min-w-0 truncate">{user?.email ?? 'example@telfresh.mn'}</span>
                    </div>
                    <div className="flex items-center gap-2 rounded-2xl border border-slate-800/80 bg-slate-950/60 px-4 py-3">
                      <Phone className="h-4 w-4 shrink-0 text-slate-500" />
                      <span className="min-w-0 truncate">{user?.phone || 'Тохируулаагүй'}</span>
                    </div>
                    <div className="flex items-center gap-2 rounded-2xl border border-slate-800/80 bg-slate-950/60 px-4 py-3">
                      <MapPin className="h-4 w-4 shrink-0 text-slate-500" />
                      <span className="min-w-0 truncate">
                        {isBusinessman && currentBusiness?.address ? currentBusiness.address : 'Tel Fresh premium dashboard'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 rounded-2xl border border-slate-800/80 bg-slate-950/60 px-4 py-3">
                      <Clock3 className="h-4 w-4 shrink-0 text-slate-500" />
                      <span className="min-w-0 truncate">
                        {isAdmin ? 'Системийн админ' : isBusinessman ? 'Бизнес удирдлага' : 'Хэрэглэгчийн төв'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <span className="inline-flex rounded-full border border-slate-700/90 bg-slate-900/70 px-3 py-1 text-xs font-medium text-slate-200">
                      Профайл
                    </span>
                    <span className="inline-flex rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-200">
                      Идэвхтэй бүртгэл
                    </span>
                  </div>

                  {isUser ? (
                    <div className="rounded-3xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-4 text-sm leading-relaxed text-emerald-100">
                      <p className="font-semibold text-white">{interestSummary}</p>
                      <p className="mt-1 text-emerald-100/85">
                        Сонирхлоо сонгосноор санал болгож буй үйлчилгээ илүү нарийвчлалтай болно.
                      </p>
                    </div>
                  ) : null}

                  <div className="grid gap-4 pt-2 sm:grid-cols-3">
                    {stats.map(({ label, value, hint, icon, accent }) => (
                      <div key={label}>
                        <StatCardView label={label} value={value} hint={hint} icon={icon} accent={accent} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-[0_22px_55px_rgba(2,6,23,0.24)] backdrop-blur-xl sm:p-7">
              <div className="space-y-2">
                <h2 className="text-2xl font-semibold tracking-tight text-white">Профайл тохиргоо</h2>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
                  Avatar болон утасны дугаараа шинэчилж, профайлаа илүү бүрэн болгоорой.
                </p>
              </div>

              <form
                className="mt-6 space-y-6"
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleSaveProfile();
                }}
              >
                <div className="space-y-2">
                  <label htmlFor="avatar-url" className="text-sm font-semibold text-slate-200">
                    Зураг сонгох
                  </label>
                  <p className="text-sm text-slate-400">Зургийн холбоос оруулж профайлын зургаа шинэчилнэ.</p>

                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <input
                      id="avatar-url"
                      type="url"
                      value={avatarUrl}
                      onChange={(event) => {
                        setAvatarUrl(event.target.value);
                        if (avatarError) setAvatarError('');
                      }}
                      className="w-full rounded-3xl border border-slate-700/90 bg-slate-900/75 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
                      placeholder="https://example.com/avatar.jpg"
                      aria-invalid={Boolean(avatarError)}
                    />
                    <label
                      htmlFor="avatar-file"
                      className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-slate-700/90 bg-slate-900/80 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-emerald-400/40 hover:bg-slate-900"
                    >
                      <ImagePlus className="h-4 w-4" />
                      Файл сонгох
                    </label>
                    <input
                      id="avatar-file"
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarFileChange}
                      className="hidden"
                    />
                  </div>

                  <p className="text-sm text-slate-500">Хоосон орхивол одоогийн зураг хэвээр үлдэнэ.</p>
                  {avatarError ? <p className="text-sm text-rose-300">{avatarError}</p> : null}
                </div>

                <div className="space-y-2">
                  <label htmlFor="phone" className="text-sm font-semibold text-slate-200">
                    Утасны дугаар
                  </label>
                  <p className="text-sm text-slate-400">Холбогдох утасны дугаараа оруулна уу.</p>
                  <input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(event) => {
                      setPhone(event.target.value);
                      if (phoneError) setPhoneError('');
                    }}
                    className="w-full rounded-3xl border border-slate-700/90 bg-slate-900/75 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
                    placeholder="+976 9999 9999"
                    aria-invalid={Boolean(phoneError)}
                  />
                  <p className="text-sm text-slate-500">Хоосон орхивол дугаар шинэчлэгдэхгүй.</p>
                  {phoneError ? <p className="text-sm text-rose-300">{phoneError}</p> : null}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSavingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                    {isSavingProfile ? 'Хадгалж байна...' : 'Өөрчлөлт хадгалах'}
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/interests')}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-700/90 bg-slate-900/75 px-6 py-3 text-sm font-semibold text-white transition hover:border-emerald-400/40 hover:bg-slate-900"
                  >
                    <Sparkles className="h-4 w-4" />
                    Сонирхол тохируулах
                  </button>
                </div>
              </form>

              {profileError ? (
                <p className="mt-5 rounded-3xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                  {profileError}
                </p>
              ) : null}
              {profileSuccess ? (
                <p className="mt-5 rounded-3xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                  {profileSuccess}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-[0_22px_55px_rgba(2,6,23,0.24)] backdrop-blur-xl sm:p-7">
              <div className="space-y-2">
                <h2 className="text-2xl font-semibold tracking-tight text-white">
                  {isBusinessman ? 'Бизнес төв' : 'Админ төв'}
                </h2>
                <p className="text-sm leading-relaxed text-slate-400">
                  {isBusinessman
                    ? 'Эндээс бизнесийн самбар, үйлчилгээ, захиалгаа шууд нээнэ.'
                    : 'Эндээс admin-ийн хэрэгтэй самбарууд руу орно.'}
                </p>
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {shortcutCards.map((card) => (
                  <div key={card.title}>
                    <ShortcutCardButton {...card} />
                  </div>
                ))}
              </div>
            </div>

            {!isBusinessman && !isAdmin ? (
              <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-[0_22px_55px_rgba(2,6,23,0.24)] backdrop-blur-xl sm:p-7">
                <div className="space-y-2">
                  <h2 className="text-2xl font-semibold tracking-tight text-white">Танд зориулсан хураангуй</h2>
                  <p className="text-sm leading-relaxed text-slate-400">
                    Энд таны идэвх, хадгалсан зүйлс, дараагийн захиалгыг нэг дор харуулж байна.
                  </p>
                </div>

                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  <div className="rounded-[1.75rem] border border-slate-800/90 bg-slate-900/75 p-5">
                    <Heart className="h-5 w-5 text-emerald-300" />
                    <p className="mt-3 text-lg font-semibold text-white">Таалагдсан</p>
                    <p className="mt-2 text-sm text-slate-400">{favorites.length} үйлчилгээ хадгалсан</p>
                  </div>
                  <div className="rounded-[1.75rem] border border-slate-800/90 bg-slate-900/75 p-5">
                    <CalendarDays className="h-5 w-5 text-emerald-300" />
                    <p className="mt-3 text-lg font-semibold text-white">Дараагийн захиалга</p>
                    <p className="mt-2 text-sm text-slate-400">
                      {upcomingBooking ? formatBookingLabel(upcomingBooking) : 'Одоогоор алга'}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {isUser ? (
              <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-[0_22px_55px_rgba(2,6,23,0.24)] backdrop-blur-xl sm:p-7">
                <div className="space-y-2">
                  <h2 className="text-2xl font-semibold tracking-tight text-white">Бизнес эрхлэгч болох хүсэлт</h2>
                  <p className="text-sm leading-relaxed text-slate-400">
                    Бизнес эрхлэгч болох хүсэлт илгээх тохиргоо одоо Settings page дээр шилжсэн. Тэндээс хүсэлтээ илгээнэ.
                  </p>
                </div>

                <div className="mt-5 rounded-3xl border border-slate-800 bg-slate-900/50 p-5 text-sm leading-relaxed text-slate-300">
                  <p>• Settings page дээр хүсэлтийн дэлгэрэнгүй form байрлаж байна.</p>
                  <p className="mt-2">• Батлагдсаны дараа бизнес dashboard автоматаар нээгдэнэ.</p>
                </div>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-slate-400">Шинэ хүсэлт илгээх бол Settings page руу очно уу.</p>
                  <button
                    type="button"
                    onClick={() => handleSubmitBusinessRequest()}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                  >
                    <ArrowRight className="h-4 w-4" />
                    Settings руу очих
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
