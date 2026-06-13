import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, MapPin, RefreshCw, LocateFixed, Sparkles } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { getRecommendations, Recommendation } from '../services/recommendationService';
import RecommendationCard from './RecommendationCard';
import LocationSuggestInput from './LocationSuggestInput';

const RECOMMENDATION_PREVIEW_COUNT = 6;

type RecommendationLocationSource = 'browser' | 'manual' | 'none';

export default function RecommendationSection() {
  const { t, services } = useAppContext();
  const navigate = useNavigate();
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [browserLocation, setBrowserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [manualLocation, setManualLocation] = useState('');
  const [locationSource, setLocationSource] = useState<RecommendationLocationSource>('none');
  const [locationAttempted, setLocationAttempted] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const locationOptions = useMemo(() => {
    const rawOptions = services.flatMap((service) =>
      [
        service.address,
        service.location,
        service.district,
        typeof service.location === 'object' && service.location && 'address' in service.location
          ? service.location.address
          : undefined,
      ].filter((value): value is string => typeof value === 'string' && value.trim().length > 0),
    );

    return Array.from(new Set(rawOptions)).slice(0, 30);
  }, [services]);

  const activeLocationText = useMemo(() => {
    if (locationSource === 'manual') {
      return manualLocation.trim();
    }

    if (locationSource === 'browser' && browserLocation) {
      return 'Одоогийн байршил';
    }

    return '';
  }, [browserLocation, locationSource, manualLocation]);

  const fetchRecommendations = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const useManualLocation = locationSource === 'manual' && manualLocation.trim().length > 0;
      const useBrowserLocation = locationSource === 'browser' && browserLocation !== null;

      const data = await getRecommendations({
        limit: RECOMMENDATION_PREVIEW_COUNT,
        ...(useBrowserLocation
          ? { lat: browserLocation?.latitude, lng: browserLocation?.longitude }
          : {}),
        ...(useManualLocation ? { locationText: manualLocation.trim() } : {}),
      });

      setRecommendations(data);
    } catch (err) {
      setError(t('recommendation.errors.loadFailed'));
      console.error('Error fetching recommendations:', err);
    } finally {
      setLoading(false);
    }
  }, [browserLocation, locationSource, manualLocation, t]);

  const requestBrowserLocation = useCallback(() => {
    setLocationLoading(true);
    setLocationError(null);

    if (!navigator.geolocation) {
      setLocationLoading(false);
      setLocationError('Таны browser байршил дэмжихгүй байна.');
      setLocationSource('manual');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setBrowserLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setManualLocation('');
        setLocationSource('browser');
        setLocationAttempted(true);
        setLocationLoading(false);
        setLocationError(null);
      },
      (geoError) => {
        console.warn('Geolocation error:', geoError);
        setLocationLoading(false);
        setLocationAttempted(true);
        setLocationSource((prev) => (prev === 'manual' ? prev : 'none'));
        setLocationError('Одоогийн байршлыг ашиглах боломжгүй байна. Гараар байршил сонгоно уу.');
      },
      { timeout: 8000 },
    );
  }, []);

  useEffect(() => {
    requestBrowserLocation();
  }, [requestBrowserLocation]);

  useEffect(() => {
    if (!locationAttempted) return;
    void fetchRecommendations();
  }, [fetchRecommendations, locationAttempted]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleInterestsUpdated = () => {
      void fetchRecommendations();
    };

    window.addEventListener('telfresh_recommendations_updated', handleInterestsUpdated);
    window.addEventListener('telfresh_user_interests_updated', handleInterestsUpdated);

    return () => {
      window.removeEventListener('telfresh_recommendations_updated', handleInterestsUpdated);
      window.removeEventListener('telfresh_user_interests_updated', handleInterestsUpdated);
    };
  }, [fetchRecommendations]);

  const handleCardClick = (categoryId: string, serviceId: string) => {
    navigate(`/service/${categoryId}/${serviceId}`);
  };

  const handleRefresh = () => {
    void fetchRecommendations();
  };

  const handleUseMyLocation = () => {
    setManualLocation('');
    setLocationSource('browser');
    setLocationError(null);
    requestBrowserLocation();
  };

  const handleManualLocationChange = (next: string) => {
    setManualLocation(next);

    if (next.trim().length > 0) {
      setLocationSource('manual');
      setLocationError(null);
      return;
    }

    setLocationSource(browserLocation ? 'browser' : 'none');
  };

  const handleClearLocation = () => {
    setManualLocation('');
    setBrowserLocation(null);
    setLocationSource('none');
    setLocationError(null);
  };

  const visibleRecommendations = useMemo(
    () => recommendations.slice(0, RECOMMENDATION_PREVIEW_COUNT),
    [recommendations],
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-4 shadow-glow shadow-slate-950/20 backdrop-blur-xl sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.3em] text-emerald-300">
              {t('recommendation.personalized')}
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">
              {t('recommendation.recommendedForYou')}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Эхний дэлгэц дээр таны сонирхол болон байршилд нийцэх 3–6 үйлчилгээний preview.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={loading || locationLoading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/80 px-4 text-sm font-medium text-slate-200 transition hover:border-emerald-400/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
            >
              <RefreshCw className={`h-4 w-4 ${(loading || locationLoading) ? 'animate-spin' : ''}`} />
              {t('recommendation.refresh')}
            </button>

            <button
              type="button"
              onClick={() => navigate('/search')}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 text-sm font-medium text-emerald-200 transition hover:bg-emerald-400/15 hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
            >
              Бүгдийг харах
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-5 rounded-[1.75rem] border border-slate-800/80 bg-slate-950/80 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-stretch">
            <div className="min-w-0 flex-1">
              <LocationSuggestInput
                value={manualLocation}
                onChange={handleManualLocationChange}
                placeholder="Байршил сонгох"
                options={locationOptions}
                clearLabel="Цэвэрлэх"
              />
            </div>

            <div className="flex flex-col gap-2 sm:flex-row lg:w-auto">
              <button
                type="button"
                onClick={handleUseMyLocation}
                className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 text-sm font-medium text-emerald-200 transition hover:bg-emerald-400/15 hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
              >
                <LocateFixed className="h-4 w-4" />
                Миний байршлыг ашиглах
              </button>

              <button
                type="button"
                onClick={handleClearLocation}
                className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/80 px-4 text-sm font-medium text-slate-200 transition hover:border-emerald-400/40 hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
              >
                <Sparkles className="h-4 w-4" />
                Цэвэрлэх
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
            {locationLoading ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-emerald-200">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                Байршил тодорхойлж байна...
              </span>
            ) : null}

            {locationError ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1 text-amber-200">
                <AlertCircle className="h-3.5 w-3.5" />
                {locationError}
              </span>
            ) : null}

            {activeLocationText ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/80 px-3 py-1 text-slate-200">
                <MapPin className="h-3.5 w-3.5 text-emerald-300" />
                {locationSource === 'browser'
                  ? 'Одоогийн байршил ашиглагдаж байна'
                  : `Таны сонгосон байршил: ${activeLocationText}`}
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/80 px-3 py-1 text-slate-300">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                Байршлын шүүлт ашиглаагүй байна
              </span>
            )}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative z-10 mt-5 overflow-hidden rounded-[1.75rem] bg-slate-950/80 p-3 sm:p-4"
        >
          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="animate-pulse overflow-hidden rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70"
                >
                  <div className="h-40 bg-slate-800/80" />
                  <div className="space-y-3 p-4">
                    <div className="h-3 w-24 rounded bg-slate-800/80" />
                    <div className="h-4 w-4/5 rounded bg-slate-800/80" />
                    <div className="h-3 w-full rounded bg-slate-800/80" />
                    <div className="h-3 w-2/3 rounded bg-slate-800/80" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="rounded-[1.5rem] border border-red-500/20 bg-red-500/10 p-5 text-center">
              <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
              <p className="mt-3 text-sm text-red-200">{error}</p>
              <button
                onClick={handleRefresh}
                className="mt-4 inline-flex h-10 items-center justify-center rounded-full border border-red-400/20 bg-red-400/10 px-4 text-sm font-semibold text-red-200 transition hover:bg-red-400/15"
              >
                Дахин оролдох
              </button>
            </div>
          ) : recommendations.length === 0 ? (
            <div className="rounded-[1.5rem] border border-dashed border-slate-700/80 bg-slate-900/50 p-6 text-center text-slate-400">
              <MapPin className="mx-auto h-10 w-10" />
              <p className="mt-3 text-sm font-semibold text-white">Танд тохирох санал одоогоор алга</p>
              <p className="mt-1 text-sm">
                Сонирхол нэмэх, үйлчилгээ үзэх, эсвэл байршлын шүүлтээр дахин оролдоно уу.
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visibleRecommendations.map((recommendation) => (
                  <RecommendationCard
                    key={recommendation.id}
                    {...recommendation}
                    locationLabel={
                      recommendation.breakdown.location > 0
                        ? locationSource === 'manual'
                          ? 'Таны сонгосон байршилд ойр'
                          : 'Ойролцоо байршилтай'
                        : undefined
                    }
                    onClick={() =>
                      handleCardClick(
                        recommendation.category.id,
                        recommendation.serviceId ?? recommendation.id,
                      )
                    }
                  />
                ))}
              </div>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-200">
                  {recommendations.length} үйлчилгээ олдлоо
                </div>

                <button
                  onClick={handleRefresh}
                  className="inline-flex h-10 items-center justify-center rounded-full border border-slate-700/80 bg-slate-900/80 px-4 text-sm font-semibold text-slate-200 transition hover:border-emerald-400/40 hover:text-white"
                >
                  Шинэчлэх
                </button>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </section>
  );
}
