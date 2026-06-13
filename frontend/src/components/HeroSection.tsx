import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Clock, Search, Sparkles } from 'lucide-react';
import { useServices } from '../hooks/useServices';
import { useAppContext } from '../context/AppContext';
import LocationSuggestInput from './LocationSuggestInput';

interface HeroSectionProps {
  categories: string[];
}

export default function HeroSection({ categories: _categories }: HeroSectionProps) {
  const {
    searchQuery,
    setSearchQuery,
    searchLocation,
    setSearchLocation,
    searchTime,
    setSearchTime,
    clearSearch,
    setSelectedCategory,
    t,
  } = useAppContext();

  const { data: services = [] } = useServices();

  const locationOptions = useMemo(() => {
    const opts = services.flatMap((s) =>
      [s.address, s.location, (s as { district?: string }).district].filter(Boolean),
    );
    return Array.from(new Set(opts)).slice(0, 30);
  }, [services]);

  const handleSearch = () => {
    setSelectedCategory('All');

    const resultsSection = document.getElementById('home-search-results');
    resultsSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className="px-4 pt-5 sm:px-6 sm:pt-6 lg:px-8 lg:pt-7">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="overflow-hidden rounded-[2rem] border border-slate-800/90 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.12),transparent_28%),linear-gradient(180deg,rgba(15,23,42,0.98),rgba(2,6,23,0.98))] shadow-glow shadow-slate-950/25 backdrop-blur-xl"
        >
          <div className="flex flex-col gap-4 px-4 py-4 sm:px-5 sm:py-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.28em] text-emerald-200">
                <Sparkles className="h-3.5 w-3.5" />
                Премиум self-care search
              </div>

              <h1 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl lg:text-4xl">
                Хүссэн үйлчилгээгээ хурдан ол
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400 sm:text-base">
                Search, байршил, цагийг нэг дороос шүүж, хамгийн тохирох үйлчилгээг эхний дэлгэц дээр харна уу.
              </p>
            </div>

            <button
              onClick={() => {
                clearSearch();
                const resultsSection = document.getElementById('home-search-results');
                resultsSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="inline-flex h-11 items-center justify-center rounded-full border border-slate-700/80 bg-slate-900/80 px-4 text-sm font-semibold text-slate-200 transition hover:border-emerald-400/40 hover:text-white"
            >
              {t('search.clear')}
            </button>
          </div>

          <div className="px-4 pb-4 sm:px-5 sm:pb-5">
            <div className="rounded-[1.5rem] border border-slate-800/90 bg-slate-950/90 p-2">
              <div className="flex flex-col gap-2 rounded-[1.25rem] bg-slate-950/95 p-1 sm:flex-row sm:items-stretch sm:gap-0 sm:p-0">
                <div className="flex min-h-12 flex-1 items-center gap-3 rounded-2xl border border-slate-700/80 bg-slate-950/95 px-4 shadow-inner shadow-black/20 transition focus-within:border-emerald-400/50 focus-within:ring-2 focus-within:ring-emerald-400/20 sm:rounded-r-none">
                  <Search className="h-4 w-4 shrink-0 text-emerald-300" />
                  <input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    className="w-full bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
                    placeholder="Үйлчилгээ, хот, түлхүүр үгээр хайх"
                    aria-label={t('search.searchPlaceholder')}
                  />
                </div>

                <div className="hidden sm:block w-px bg-slate-800/80" />

                <LocationSuggestInput
                  value={searchLocation}
                  onChange={setSearchLocation}
                  placeholder="Байршил сонгох"
                  options={locationOptions}
                  clearLabel={t('search.clear')}
                />

                <div className="hidden sm:block w-px bg-slate-800/80" />

                <div className="flex min-h-12 flex-1 items-center gap-3 rounded-2xl border border-slate-700/80 bg-slate-950/95 px-4 shadow-inner shadow-black/20 transition focus-within:border-emerald-400/50 focus-within:ring-2 focus-within:ring-emerald-400/20 sm:rounded-none">
                  <Clock className="h-4 w-4 shrink-0 text-emerald-300" />
                  <input
                    type="time"
                    value={searchTime}
                    onChange={(event) => setSearchTime(event.target.value)}
                    className="w-full bg-transparent text-sm text-slate-100 outline-none [color-scheme:dark]"
                    aria-label={t('hero.time')}
                  />
                </div>

                <button
                  onClick={handleSearch}
                  className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400 px-6 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:ring-offset-2 focus:ring-offset-slate-950 sm:rounded-l-none"
                >
                  {t('search.findServices')}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
