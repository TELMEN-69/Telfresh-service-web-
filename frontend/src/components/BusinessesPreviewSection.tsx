import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, MapPin, Star } from 'lucide-react';
import { Service } from '../types';
import { useTranslation } from 'react-i18next';
import { buildBusinessDisplay } from '../utils/businessDisplay';

export default function BusinessesPreviewSection({ services }: { services: Service[] }) {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const businesses = useMemo(() => {
    const map = new Map<string, Service[]>();

    for (const s of services) {
      const id = s.businessId || s.locationId || s.id;
      if (!id) continue;

      const list = map.get(id);
      if (list) list.push(s);
      else map.set(id, [s]);
    }

    return Array.from(map.values())
      .map((items) => buildBusinessDisplay(items))
      .filter((item): item is NonNullable<typeof item> => item != null)
      .sort((a, b) => {
        const ra = typeof a.ratingAvg === 'number' ? a.ratingAvg : -1;
        const rb = typeof b.ratingAvg === 'number' ? b.ratingAvg : -1;
        if (rb !== ra) return rb - ra;
        return (b.reviewsCountTotal || 0) - (a.reviewsCountTotal || 0);
      });
  }, [services]);

  const top = businesses;

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.32em] text-emerald-300">{t('businesses.title', 'Бизнесүүд')}</p>
          <h2 className="mt-3 text-4xl font-semibold text-white">{t('businesses.subtitle', 'Газраа сонгоод захиалга хийнэ үү')}</h2>
        </div>

        <button
          onClick={() => navigate('/businesses')}
          className="rounded-full bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500"
        >
          Бүгдийг харах
        </button>
      </div>

      {top.length === 0 ? (
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-10 text-center text-slate-400">
          Одоогоор бизнес олдсонгүй.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {top.map((b) => (
            <button
              key={b.id}
              onClick={() => navigate(`/businesses/${encodeURIComponent(b.id)}`)}
              className="group text-left rounded-[2rem] border border-slate-800/90 bg-slate-900/60 p-6 shadow-glow shadow-slate-950/10 backdrop-blur-xl transition hover:border-emerald-400/60 hover:bg-slate-900/80"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-emerald-400">
                    <Building2 className="h-5 w-5" />
                    <span className="text-xs font-semibold uppercase tracking-[0.25em]">Business</span>
                  </div>

                  <h3 className="mt-3 truncate text-2xl font-semibold text-white">{b.name}</h3>

                  <div className="mt-2 flex items-center gap-2 text-slate-300">
                    <MapPin className="h-4 w-4 text-emerald-300" />
                    <span className="truncate text-sm">{b.address || 'Байршлын мэдээлэл алга'}</span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  {typeof b.ratingAvg === 'number' && (
                    <div className="inline-flex items-center gap-2 rounded-full bg-slate-950/50 px-4 py-2 border border-slate-800/80">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      <span className="font-semibold text-white">{b.ratingAvg.toFixed(1)}</span>
                    </div>
                  )}

                  <div className="text-xs font-semibold text-slate-400">{b.servicesCount} үйлчилгээ</div>
                </div>
              </div>

              <div className="mt-5 text-sm text-slate-400 group-hover:text-slate-200 transition">
                Ерөнхий мэдээлэл → Захиалах → Үйлчилгээ сонгох
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
