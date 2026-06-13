import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, Search } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import type { Service } from '../types';
import CardMedia from './ui/CardMedia';
import { getServiceDisplayMeta, resolveCategoryKey } from '../utils/serviceCardHelpers';

interface HomeSearchResultsSectionProps {
  services: Service[];
  searchQuery: string;
  searchLocation: string;
  searchTime: string;
}

function buildSearchableText(service: Service): string {
  const extendedService = service as Service & {
    business?: {
      name?: string;
      title?: string;
      description?: string;
      category?: string;
    };
    businessName?: string;
    categoryName?: string;
    location?: string;
    district?: string;
    address?: string;
  };

  return [
    service.name,
    service.title,
    service.description,
    service.category,
    extendedService.categoryName,
    extendedService.business?.name,
    extendedService.business?.title,
    extendedService.business?.description,
    extendedService.business?.category,
    extendedService.businessName,
    service.location,
    extendedService.location,
    service.address,
    extendedService.address,
    extendedService.district,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

const INITIAL_VISIBLE_COUNT = 6;

export default function HomeSearchResultsSection({
  services,
  searchQuery,
  searchLocation,
  searchTime,
}: HomeSearchResultsSectionProps) {
  const navigate = useNavigate();
  const { t, clearSearch } = useAppContext();
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const normalizedLocation = searchLocation.trim().toLowerCase();

  const filteredServices = useMemo(() => {
    return services.filter((service) => {
      const searchableText = buildSearchableText(service);

      const matchesQuery = !normalizedQuery || searchableText.includes(normalizedQuery);
      const matchesLocation = !normalizedLocation || searchableText.includes(normalizedLocation);

      return matchesQuery && matchesLocation;
    });
  }, [normalizedLocation, normalizedQuery, services]);

  const isSearching = Boolean(normalizedQuery || normalizedLocation || searchTime.trim());

  const viewAllUrl = useMemo(() => {
    if (!isSearching) return '/search';

    const params = new URLSearchParams();

    if (searchQuery.trim()) params.set('query', searchQuery.trim());
    if (searchLocation.trim()) params.set('location', searchLocation.trim());
    if (searchTime.trim()) params.set('time', searchTime.trim());

    const queryString = params.toString();
    return queryString ? `/search?${queryString}` : '/search';
  }, [isSearching, searchLocation, searchQuery, searchTime]);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_COUNT);
  }, [searchQuery, searchLocation, searchTime]);

  const visibleServices = useMemo(
    () => filteredServices.slice(0, visibleCount),
    [filteredServices, visibleCount],
  );

  const hasMore = filteredServices.length > visibleCount;
  const resultLabel = isSearching ? 'Хайлтын үр дүн' : 'Танд тохирсон';
  const countLabel = `${filteredServices.length} үйлчилгээ олдлоо`;

  const handleShowMore = () => {
    setVisibleCount((current) => current + INITIAL_VISIBLE_COUNT);
  };

  const handleViewAll = () => {
    navigate(viewAllUrl);
  };

  const handleClear = () => {
    clearSearch();
    setVisibleCount(INITIAL_VISIBLE_COUNT);
  };

  return (
    <section id="home-search-results" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-6 sm:px-6 lg:px-8">
      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-4 shadow-glow shadow-slate-950/20 backdrop-blur-xl sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.3em] text-emerald-300">
              {isSearching ? t('search.title') : t('search.subtitle')}
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">{resultLabel}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Хайлтын үр дүнг нүүр дээр товч preview хэлбэрээр харуулж, илүү хурдан шийдвэр гаргаарай.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-sm font-semibold text-emerald-200">
              <Search className="h-4 w-4" />
              {countLabel}
            </div>

            {isSearching ? (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/80 px-4 text-sm font-medium text-slate-200 transition hover:border-emerald-400/50 hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
              >
                {t('search.clear')}
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleViewAll}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/80 px-4 text-sm font-medium text-slate-200 transition hover:border-emerald-400/50 hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
            >
              Бүгдийг харах
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {filteredServices.length === 0 ? (
          <div className="mt-6 rounded-[1.5rem] border border-dashed border-slate-700/80 bg-slate-900/50 p-6 text-center text-slate-400">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-700/80 bg-slate-950/70 text-slate-500">
              <MapPin className="h-4 w-4" />
            </div>
            <p className="mt-3 text-base font-semibold text-white">Илэрц олдсонгүй</p>
            <p className="mt-2 text-sm text-slate-400">Өөр түлхүүр үг эсвэл байршил сонгоно уу.</p>
            {isSearching ? (
              <button
                type="button"
                onClick={handleClear}
                className="mt-4 inline-flex h-10 items-center justify-center rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-400/15 hover:text-white"
              >
                Цэвэрлэх
              </button>
            ) : null}
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleServices.map((service) => {
                const display = getServiceDisplayMeta(service);
                const category = resolveCategoryKey(service.category, service.title, service.name) || 'service';

                return (
                  <article
                    key={service.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate(`/service/${category}/${service.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        navigate(`/service/${category}/${service.id}`);
                      }
                    }}
                    className="group rounded-[1.75rem] border border-slate-800/90 bg-slate-900/85 p-3 text-left transition hover:-translate-y-0.5 hover:border-emerald-400/40 hover:bg-slate-900/95 focus:outline-none focus:ring-2 focus:ring-emerald-400/40 focus:ring-offset-2 focus:ring-offset-slate-950"
                  >
                    <CardMedia
                      src={display.image}
                      fallbackSrc={display.fallbackImage}
                      alt={display.title}
                      badge={display.categoryLabel}
                      label="Зураг оруулаагүй"
                      subtitle={display.locationText}
                      aspectClassName="aspect-[16/10]"
                      className="rounded-2xl"
                    />

                    <div className="mt-3">
                      <p className="text-xs uppercase tracking-[0.28em] text-emerald-300">{display.categoryLabel}</p>
                      <h3 className="mt-2 line-clamp-2 text-lg font-semibold leading-tight text-white">
                        {display.title}
                      </h3>

                      <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-400">
                        {display.description}
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-3 text-sm text-slate-300">
                        <span className="truncate line-clamp-1">{display.locationText}</span>
                        <span className="inline-flex items-center gap-1">
                          {service.rating ?? 'N/A'}
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {hasMore ? (
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={handleShowMore}
                  className="inline-flex h-11 items-center justify-center rounded-full border border-emerald-400/20 bg-emerald-400/10 px-5 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-400/15 hover:text-white"
                >
                  Илүү харах
                </button>

                <button
                  type="button"
                  onClick={handleViewAll}
                  className="inline-flex h-11 items-center justify-center rounded-full border border-slate-700/80 bg-slate-900/80 px-5 text-sm font-semibold text-slate-200 transition hover:border-emerald-400/40 hover:text-white"
                >
                  Бүх үр дүнг харах
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
