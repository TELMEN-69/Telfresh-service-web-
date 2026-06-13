import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { MapPin, DollarSign, Star, Clock, Filter } from 'lucide-react';

// Export both names for backward compatibility
export default function SearchSection() {
  const { t } = useTranslation();

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="relative z-10 rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-emerald-300">{t('searchPage.advancedSearch')}</p>
            <h2 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">{t('searchPage.smartFiltering')}</h2>
            <p className="mt-3 max-w-2xl text-slate-400">{t('searchPage.refineResults')}</p>
          </div>
          <button className="inline-flex items-center gap-2 rounded-full bg-slate-900/90 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:bg-slate-800/90">
            <Filter className="h-4 w-4 text-emerald-300" />
            {t('searchPage.refineSearch')}
          </button>
        </div>

        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: 'easeOut' }} className="mt-8 grid gap-4 lg:grid-cols-4">
          <div className="rounded-[1.75rem] border border-slate-800/90 bg-slate-900/80 p-5">
            <div className="flex items-center gap-3 text-emerald-300">
              <MapPin className="h-5 w-5" />
              <span className="text-sm font-semibold">{t('searchPage.nearbyToggle')}</span>
            </div>
            <p className="mt-3 text-sm text-slate-400">{t('searchPage.nearbyDescription')}</p>
          </div>
          <div className="rounded-[1.75rem] border border-slate-800/90 bg-slate-900/80 p-5">
            <div className="flex items-center gap-3 text-emerald-300">
              <DollarSign className="h-5 w-5" />
              <span className="text-sm font-semibold">{t('searchPage.priceRange')}</span>
            </div>
            <div className="mt-4 space-y-3">
              <input type="range" className="w-full accent-emerald-400" defaultValue={40} min={20} max={120} />
              <p className="text-sm text-slate-400">{t('searchPage.priceDescription')}</p>
            </div>
          </div>
          <div className="rounded-[1.75rem] border border-slate-800/90 bg-slate-900/80 p-5">
            <div className="flex items-center gap-3 text-emerald-300">
              <Star className="h-5 w-5" />
              <span className="text-sm font-semibold">{t('searchPage.ratingFilter')}</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {['4+', '4.5+', '5.0'].map((tag) => (
                <span key={tag} className="rounded-full border border-slate-700 px-3 py-2 text-sm text-slate-200 transition hover:border-emerald-400 hover:text-emerald-200">
                  {tag}
                </span>
              ))}
            </div>
          </div>
          <div className="rounded-[1.75rem] border border-slate-800/90 bg-slate-900/80 p-5">
            <div className="flex items-center gap-3 text-emerald-300">
              <Clock className="h-5 w-5" />
              <span className="text-sm font-semibold">{t('searchPage.availability')}</span>
            </div>
            <p className="mt-3 text-sm text-slate-400">{t('searchPage.availabilityDescription')}</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// Export SearchBar as alias for backward compatibility
export { SearchSection as SearchBar };
