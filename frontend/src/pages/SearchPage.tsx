import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, Search } from 'lucide-react';
import LocationSuggestInput from '../components/LocationSuggestInput';
import { useAppContext } from '../context/AppContext';
import { useServices } from '../hooks/useServices';
import CardMedia from '../components/ui/CardMedia';
import { getServiceDisplayMeta } from '../utils/serviceCardHelpers';


export default function SearchPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    searchQuery,
    searchResults,
    t,
    searchLocation,
    searchTime,
    setSearchQuery,
    setSearchLocation,
    setSearchTime,
    clearSearch,
    performSearch,
  } = useAppContext();

  const { data: allServices = [], isLoading: servicesLoading } = useServices();
  const [page, setPage] = useState(1);
  const perPage = 12;

  const locationOptions = useMemo(() => {
    const opts = allServices.flatMap((s) =>
      [s.address, s.location, (s as { district?: string }).district].filter(Boolean),
    );
    return Array.from(new Set(opts)).slice(0, 30);
  }, [allServices]);

  // “Active filters” query-only биш: query/location/time аль аль нь байвал isSearching = true
  const isSearching = Boolean(
    (searchQuery && searchQuery.trim()) ||
      (searchLocation && searchLocation.trim()) ||
      (searchTime && searchTime.trim()),
  );

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const query = params.get('query') ?? '';
    const locationParam = params.get('location') ?? '';
    const timeParam = params.get('time') ?? '';

    if (!query && !locationParam && !timeParam) return;

    setSearchQuery(query);
    setSearchLocation(locationParam);
    setSearchTime(timeParam);
    setPage(1);
    performSearch(query, allServices, { location: locationParam, time: timeParam });
  }, [allServices, location.search, performSearch, setSearchLocation, setSearchQuery, setSearchTime]);

  const paginated = useMemo(
    () => searchResults.slice((page - 1) * perPage, page * perPage),
    [page, searchResults],
  );

  const resultsToDisplay = isSearching ? paginated : allServices;

  const handleSearch = () => {
    setPage(1);
    performSearch(searchQuery, allServices, { location: searchLocation, time: searchTime });
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-4xl font-semibold text-white">{t('search.title')}</h1>
            <p className="mt-3 text-slate-400">{t('search.subtitle')}</p>
          </div>
          <button
            onClick={clearSearch}
            className="rounded-full border border-slate-700 bg-slate-900/80 px-5 py-3 text-sm text-slate-200 transition hover:border-emerald-400 hover:text-white"
          >
            {t('search.clear')}
          </button>
        </div>

        {/* Minimal “pill bar” (2 дахь зураг шиг) */}
        <div className="mt-8 rounded-[2rem] border border-white/10 bg-white/95 p-2">
          <div className="flex items-stretch gap-0 rounded-[1.75rem] bg-white">
            <div className="flex flex-1 items-center gap-3 px-4 h-12">
              <Search className="h-4 w-4 text-emerald-500" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('search.searchPlaceholder')}
                className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500"
                aria-label={t('search.searchPlaceholder')}
              />
            </div>

            <div className="hidden sm:block w-px bg-slate-200/80" />

            <LocationSuggestInput
              value={searchLocation}
              onChange={setSearchLocation}
              placeholder={t('search.locationPlaceholder')}
              options={locationOptions}
              clearLabel={t('search.clear')}
            />

            <div className="hidden sm:block w-px bg-slate-200/80" />

            <div className="flex flex-1 items-center gap-3 px-4 h-12">
              <Clock className="h-4 w-4 text-emerald-500" />
              <input
                type="time"
                value={searchTime}
                onChange={(e) => setSearchTime(e.target.value)}
                className="w-full bg-transparent text-sm text-slate-900 outline-none"
                aria-label={t('hero.time')}
              />
            </div>

            <button
              onClick={handleSearch}
              className="mx-1 my-1 inline-flex items-center justify-center rounded-full bg-slate-900 px-6 h-10 text-sm font-semibold text-white transition hover:bg-black"
            >
              {t('search.findServices')}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-8 space-y-6">
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-6 text-slate-300">
          {servicesLoading
            ? t('search.loading')
            : isSearching
              ? `${resultsToDisplay.length} ${resultsToDisplay.length === 1 ? 'result' : 'results'} found`
              : `${resultsToDisplay.length} services available`}
        </div>

        {resultsToDisplay.length === 0 ? (
          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-10 text-center text-slate-400">{isSearching ? t('search.noResults') : 'No services available at the moment.'}</div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {resultsToDisplay.map((service) => {
              const display = getServiceDisplayMeta(service);

              return (
                <button
                  key={service.id}
                  onClick={() => navigate(`/service/${service.category || 'service'}/${service.id}`)}
                  className="group rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-4 text-left transition hover:border-emerald-400"
                >
                  <CardMedia
                    src={display.image}
                    fallbackSrc={display.fallbackImage}
                    alt={display.title}
                    badge={display.categoryLabel}
                    label="Зураг оруулаагүй"
                    subtitle={display.locationText}
                    aspectClassName="aspect-[4/3]"
                    className="rounded-3xl"
                  />
                  <div className="mt-4">
                    <p className="text-sm uppercase tracking-[0.3em] text-emerald-300">{display.categoryLabel}</p>
                    <h3 className="mt-2 line-clamp-2 text-xl font-semibold text-white">{display.title}</h3>
                    <p className="mt-2 line-clamp-2 text-slate-400">{display.description}</p>
                    <div className="mt-4 flex items-center justify-between text-sm text-slate-300">
                      <span>{display.locationText}</span>
                      <span className="inline-flex items-center gap-1">
                        {service.rating ?? 'N/A'} <ArrowRight className="h-4 w-4" />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
