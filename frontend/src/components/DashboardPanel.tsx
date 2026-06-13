import { useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, Heart, Sparkles } from 'lucide-react';
import { Service, User } from '../types';
import { getServiceImage } from '../utils/serviceImages';

interface DashboardPanelProps {
  user: User;
  recentViews: Service[];
  favoriteCount: number;
  upcomingCount: number;
  rewardPoints?: string | null;
}

export default function DashboardPanel({
  user,
  recentViews,
  favoriteCount,
  upcomingCount,
  rewardPoints,
}: DashboardPanelProps) {
  const navigate = useNavigate();

  const summaryCards = [
    { label: 'Удахгүй болох захиалгууд', value: upcomingCount ?? 0, icon: Clock },
    { label: 'Хадгалсан дуртай', value: favoriteCount ?? 0, icon: Heart },
    { label: 'Шагналын үнэлгээ', value: rewardPoints ?? 'Мэдээлэл алга', icon: Sparkles },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-[2.5rem] border border-slate-800/90 bg-slate-950/85 p-5 shadow-glow shadow-slate-950/20 backdrop-blur-xl sm:p-6 lg:p-8">
        <div className="flex flex-col gap-6 xl:flex-row">
          <div className="flex-1 rounded-[2rem] border border-slate-800/90 bg-slate-900/80 p-5 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="text-sm uppercase tracking-[0.32em] text-emerald-300">Тавтай морилно уу</p>
                <h2 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">
                  Сайн уу, {user?.name || 'Хэрэглэгч'}.
                </h2>
                <p className="mt-3 text-sm leading-7 text-slate-400 sm:text-base">
                  Танд зориулсан хувийн самбар. Захиалга, дуртай үйлчилгээ, сүүлд үзсэн зүйлсээ нэг дороос хянаарай.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="inline-flex h-11 items-center justify-center rounded-full border border-slate-700/80 bg-slate-950/80 px-4 text-sm font-medium text-slate-200 transition hover:border-emerald-400/50 hover:text-white"
              >
                Профайл харах
              </button>
            </div>

            <div className="mt-8 grid gap-3 md:grid-cols-3">
              {summaryCards.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="rounded-[1.5rem] border border-slate-800/80 bg-slate-950/80 p-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-emerald-400/10 p-3 text-emerald-300">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm text-slate-400">{item.label}</p>
                        <p className="mt-1 text-2xl font-semibold text-white">{item.value}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 rounded-[1.75rem] border border-slate-800/90 bg-slate-900/80 p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Сүүлд хийсэн үйлдлүүд</p>
                  <h3 className="mt-2 text-xl font-semibold text-white">Таны хамгийн сүүлийн сонголтууд</h3>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/activity')}
                  className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-400/15 hover:text-white"
                >
                  Бүгдийг үзэх
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-3">
                {recentViews.length > 0 ? (
                  recentViews.slice(0, 3).map((service) => {
                    const image = getServiceImage({
                      id: service.id,
                      category: typeof service.category === 'string' ? service.category : service.category?.name,
                      title: service.title,
                      name: service.name,
                      image: service.image,
                      thumbnail: service.thumbnail,
                      gallery: service.gallery,
                      photos: service.photos,
                    });

                    const title = service.title || service.name || 'Service';
                    const category =
                      typeof service.category === 'string'
                        ? service.category
                        : service.category?.name || 'General';

                    return (
                      <div key={service.id} className="rounded-3xl border border-slate-800/90 bg-slate-950/95 p-4">
                        <div className="flex items-center gap-4">
                          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/90">
                            <img src={image} alt={title} className="h-full w-full object-cover" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="text-sm text-slate-400">Сүүлд үзсэн</p>
                            <p className="truncate font-semibold text-white">{title}</p>
                          </div>

                          <span className="shrink-0 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-200">
                            {category}
                          </span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-700/80 bg-slate-950/50 p-6 text-center text-sm text-slate-400">
                    Одоогоор сүүлд хийсэн үйлдэл алга.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
