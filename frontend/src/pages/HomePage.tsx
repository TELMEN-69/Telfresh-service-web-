import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck2, Heart, RefreshCw, Sparkles } from 'lucide-react';
import HeroSection from '../components/HeroSection';
import HomeSearchResultsSection from '../components/HomeSearchResultsSection';
import RecommendationSection from '../components/RecommendationSection';
import UserInterestSelection from '../components/UserInterestSelection';
import { useAppContext } from '../context/AppContext';
import { useServices } from '../hooks/useServices';

export default function HomePage() {
  const navigate = useNavigate();
  const {
    user,
    categories,
    favorites,
    recentlyViewed,
    bookings,
    t,
    searchQuery,
    searchLocation,
    searchTime,
    shouldShowInterestOnboarding,
    dismissInterestOnboarding,
  } = useAppContext();
  const { data: services = [], isLoading } = useServices();

  const statusMessage = isLoading ? t('common.loading') : '';

  const today = useMemo(() => {
    const value = new Date();
    value.setHours(0, 0, 0, 0);
    return value;
  }, []);

  const upcomingCount = useMemo(() => {
    return bookings.filter((booking) => {
      if (booking.status === 'cancelled') return false;

      const bookingDate = booking.bookingDate
        ? new Date(booking.bookingDate)
        : booking.date
          ? new Date(booking.time ? `${booking.date}T${booking.time}` : booking.date)
          : null;

      if (!bookingDate || Number.isNaN(bookingDate.getTime())) return false;

      bookingDate.setHours(0, 0, 0, 0);
      return bookingDate >= today;
    }).length;
  }, [bookings, today]);

  const quickActions = [
    {
      title: 'Хадгалсан үйлчилгээ',
      value: favorites.length,
      icon: Heart,
      onClick: () => navigate('/favorites'),
    },
    {
      title: 'Удахгүй болох захиалга',
      value: upcomingCount,
      icon: CalendarCheck2,
      onClick: () => navigate('/bookings'),
    },
    {
      title: 'Сүүлд үзсэн үйлчилгээ',
      value: recentlyViewed.length,
      icon: Sparkles,
      onClick: () => navigate('/profile'),
    },
  ];

  return (
    <>
      {user?.role === 'user' && shouldShowInterestOnboarding ? (
        <UserInterestSelection
          mode="modal"
          onSkip={dismissInterestOnboarding}
          onClose={dismissInterestOnboarding}
          onSaved={dismissInterestOnboarding}
        />
      ) : null}
      {statusMessage ? (
        <section className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
          <div className="rounded-[1.25rem] border border-slate-800/90 bg-slate-950/90 px-4 py-3 text-center text-sm text-slate-200 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            {statusMessage}
          </div>
        </section>
      ) : null}

      <HeroSection categories={categories} />

      <section className="mx-auto max-w-7xl px-4 pb-2 sm:px-6 lg:px-8">
        <div className="grid gap-3 md:grid-cols-3">
          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <button
                key={action.title}
                type="button"
                onClick={action.onClick}
                className="group flex items-center gap-4 rounded-[1.5rem] border border-slate-800/90 bg-slate-950/85 px-4 py-3 text-left shadow-glow shadow-slate-950/10 backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-emerald-400/40 hover:bg-slate-900/90"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300 transition group-hover:bg-emerald-400/15 group-hover:text-emerald-200">
                  <Icon className="h-5 w-5" />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-slate-400">{action.title}</span>
                  <span className="mt-1 block text-xl font-semibold text-white">{action.value}</span>
                </span>

                <span className="rounded-full border border-slate-700/80 bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-300">
                  View
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <HomeSearchResultsSection
        services={services}
        searchQuery={searchQuery}
        searchLocation={searchLocation}
        searchTime={searchTime}
      />

      {user ? (
        <RecommendationSection />
      ) : (
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-6 text-center shadow-glow shadow-slate-950/20 backdrop-blur-xl sm:p-8">
            <p className="text-xs uppercase tracking-[0.32em] text-emerald-300">{t('profile.personalizeFeed')}</p>
            <h2 className="mt-3 text-2xl font-semibold text-white sm:text-3xl">{t('profile.loginToSave')}</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">
              {t('profile.connectProfile')}
            </p>

            <button
              type="button"
              onClick={() => navigate('/login')}
              className="mt-5 inline-flex h-11 items-center justify-center rounded-full border border-emerald-400/20 bg-emerald-400/10 px-5 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-400/15 hover:text-white"
            >
              {t('auth.login')}
            </button>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
        <div className="rounded-[1.75rem] border border-slate-800/90 bg-slate-950/85 p-5 text-sm leading-7 text-slate-400 shadow-glow shadow-slate-950/10 backdrop-blur-xl">
          {t('search.subtitle')}
          <button
            type="button"
            onClick={() => navigate('/search')}
            className="ml-3 inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/80 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-emerald-400/40 hover:text-white"
          >
            <RefreshCw className="h-4 w-4" />
            Бүх үр дүнг харах
          </button>
        </div>
      </section>
    </>
  );
}
