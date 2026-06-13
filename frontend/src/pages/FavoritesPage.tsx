import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Heart, Loader2, MapPin, RefreshCw, Star, Trash2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { favoriteApi, type FavoriteBusinessApiItem, type FavoriteListResponse, type FavoriteServiceApiItem } from '../services/api';
import { getServiceImage } from '../utils/serviceImages';
import { getSafeImageSrc } from '../utils/image';

type FavoriteTab = 'all' | 'business' | 'service';

function formatLocation(location: unknown): string {
  if (typeof location === 'string') {
    return location || 'Байршил тодорхойгүй';
  }

  if (location && typeof location === 'object') {
    const loc = location as { address?: unknown; city?: unknown; name?: unknown };
    const address = typeof loc.address === 'string' ? loc.address.trim() : '';
    const city = typeof loc.city === 'string' ? loc.city.trim() : '';
    const name = typeof loc.name === 'string' ? loc.name.trim() : '';
    return address || city || name || 'Байршил тодорхойгүй';
  }

  return 'Байршил тодорхойгүй';
}

function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

function formatDate(value: string | Date): string {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('mn-MN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function isBusinessFavorite(item: FavoriteServiceApiItem | FavoriteBusinessApiItem): item is FavoriteBusinessApiItem {
  return item.type === 'business';
}

function isServiceFavorite(item: FavoriteServiceApiItem | FavoriteBusinessApiItem): item is FavoriteServiceApiItem {
  return item.type === 'service';
}

export default function FavoritesPage() {
  const { user } = useAppContext();
  const navigate = useNavigate();

  const [favorites, setFavorites] = useState<FavoriteListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isTogglingId, setIsTogglingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<FavoriteTab>('all');

  const loadFavorites = useCallback(async () => {
    if (!user?.id) {
      setFavorites(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload = await favoriteApi.fetchMyFavorites();
      setFavorites(payload);
    } catch (e) {
      setFavorites({ favorites: [], count: 0, serviceCount: 0, businessCount: 0 });
      setError(e instanceof Error ? e.message : 'Хадгалсан зүйлсийг ачаалж чадсангүй.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadFavorites();
  }, [loadFavorites]);

  const visibleFavorites = useMemo(() => {
    const items = favorites?.favorites ?? [];
    if (activeTab === 'business') return items.filter(isBusinessFavorite);
    if (activeTab === 'service') return items.filter(isServiceFavorite);
    return items;
  }, [activeTab, favorites]);

  const handleRemoveServiceFavorite = async (serviceId: string) => {
    setIsTogglingId(serviceId);
    setError(null);

    try {
      await favoriteApi.removeFavorite(serviceId);
      await loadFavorites();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Үйлчилгээг хадгалснаас хасаж чадсангүй.');
    } finally {
      setIsTogglingId(null);
    }
  };

  const handleRemoveBusinessFavorite = async (businessId: string) => {
    setIsTogglingId(businessId);
    setError(null);

    try {
      await favoriteApi.removeBusinessFavorite(businessId);
      await loadFavorites();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Байгууллагыг дагахаа болиход алдаа гарлаа.');
    } finally {
      setIsTogglingId(null);
    }
  };

  const totalCount = favorites?.count ?? 0;
  const serviceCount = favorites?.serviceCount ?? 0;
  const businessCount = favorites?.businessCount ?? 0;

  const tabs: Array<{ id: FavoriteTab; label: string; count: number }> = [
    { id: 'all', label: 'Бүгд', count: totalCount },
    { id: 'business', label: 'Байгууллага', count: businessCount },
    { id: 'service', label: 'Үйлчилгээ', count: serviceCount },
  ];

  if (!user) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-10 text-center shadow-glow shadow-slate-950/20 backdrop-blur-xl">
          <Heart className="mx-auto h-16 w-16 text-slate-600" />
          <h1 className="mt-4 text-3xl font-semibold text-white">Нэвтэрч орно уу</h1>
          <p className="mt-3 text-slate-400">Favorites-г харахын тулд эхлээд бүртгэлээрээ нэвтэрнэ үү.</p>
          <button
            onClick={() => navigate('/login')}
            className="mt-6 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            Нэвтрэх
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-6">
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-4xl font-semibold text-white">Миний хадгалсан зүйлс</h1>
              <p className="mt-3 text-slate-400">
                Дагасан байгууллага, хадгалсан үйлчилгээ бүгд энд харагдана.
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 sm:items-end">
              <div className="text-sm text-slate-400">
                <span className="font-semibold text-white">{totalCount}</span> хадгалсан зүйл
              </div>
              <button
                type="button"
                onClick={() => void loadFavorites()}
                className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/50 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-emerald-400 hover:text-emerald-100"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Шинэчлэх
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    active
                      ? 'border-emerald-400 bg-emerald-400/10 text-emerald-300'
                      : 'border-slate-800/80 bg-slate-900/40 text-slate-200 hover:border-emerald-400/40 hover:text-emerald-100'
                  }`}
                >
                  {tab.label}
                  <span className="rounded-full bg-slate-950/70 px-2 py-0.5 text-xs text-slate-400">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {error ? (
            <p className="mt-5 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {error}
            </p>
          ) : null}
        </div>

        {loading ? (
          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-10 text-center shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-emerald-400" />
            <p className="mt-4 text-slate-300">Хадгалсан зүйлс ачаалж байна...</p>
          </div>
        ) : visibleFavorites.length === 0 ? (
          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-10 text-center shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <Heart className="mx-auto h-16 w-16 text-slate-600" />
            <h2 className="mt-4 text-2xl font-semibold text-white">
              {activeTab === 'business'
                ? 'Дагасан байгууллага алга'
                : activeTab === 'service'
                  ? 'Хадгалсан үйлчилгээ алга'
                  : 'Одоогоор дуртай зүйл алга'}
            </h2>
            <p className="mt-2 text-slate-400">
              {activeTab === 'business'
                ? 'Business detail хуудас дээр “Дагах” дарвал энд харагдана.'
                : activeTab === 'service'
                  ? 'Үйлчилгээний карт дээр хадгалбал энд харагдана.'
                  : 'Байгууллага дагах эсвэл үйлчилгээ хадгалах үед энэ хэсэг автоматаар дүүрнэ.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {visibleFavorites.map((item) => {
              if (item.type === 'business') {
                return (
                  <article
                    key={item.id}
                    className="overflow-hidden rounded-[2rem] border border-slate-800/90 bg-slate-950/85 shadow-glow shadow-slate-950/20 backdrop-blur-xl"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-slate-900/80">
                      <img
                        src={getSafeImageSrc(item.business.imageUrl)}
                        alt={item.business.name}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="space-y-4 p-6">
                      <div>
                        <p className="text-xs uppercase tracking-[0.3em] text-emerald-300">Байгууллага</p>
                        <h3 className="mt-2 text-2xl font-semibold text-white">{item.business.name}</h3>
                        <p className="mt-2 line-clamp-2 text-sm text-slate-400">{item.business.description || 'Тайлбаргүй'}</p>
                      </div>

                      <div className="space-y-2 text-sm text-slate-300">
                        <div className="flex items-start gap-2">
                          <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                          <span>{item.business.category}</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                          <span>{formatLocation(item.business.address || item.business.city)}</span>
                        </div>
                        <div className="flex items-center gap-1 text-amber-300">
                          <Star className="h-4 w-4 fill-current" />
                          <span>
                            {typeof item.business.ratingAvg === 'number' ? item.business.ratingAvg.toFixed(1) : '—'}
                          </span>
                          <span className="text-slate-500">·</span>
                          <span>{item.business.reviewsCountTotal} үнэлгээ</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <Link
                          to={`/businesses/${item.businessId}`}
                          className="inline-flex items-center justify-center rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                        >
                          Дэлгэрэнгүй
                        </Link>

                        <button
                          type="button"
                          onClick={() => void handleRemoveBusinessFavorite(item.businessId)}
                          disabled={isTogglingId === item.businessId}
                          className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/50 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-red-400/60 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                          {isTogglingId === item.businessId ? 'Устгаж байна' : 'Дагахаа болих'}
                        </button>
                      </div>

                      <p className="text-xs text-slate-500">
                        Дагасан огноо: {formatDate(item.createdAt)}
                      </p>
                    </div>
                  </article>
                );
              }

              return (
                <article
                  key={item.id}
                  className="overflow-hidden rounded-[2rem] border border-slate-800/90 bg-slate-950/85 shadow-glow shadow-slate-950/20 backdrop-blur-xl"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-slate-900/80">
                    <img
                      src={getServiceImage(item.service)}
                      alt={item.service.title || item.service.name}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="space-y-4 p-6">
                    <div>
                      <p className="text-xs uppercase tracking-[0.3em] text-emerald-300">Үйлчилгээ</p>
                      <h3 className="mt-2 text-2xl font-semibold text-white">{item.service.title || item.service.name}</h3>
                      <p className="mt-2 line-clamp-2 text-sm text-slate-400">
                        {item.service.description || 'Тайлбаргүй'}
                      </p>
                    </div>

                    <div className="space-y-2 text-sm text-slate-300">
                      <div className="flex items-start gap-2">
                        <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                        <span>{item.service.category || 'Үйлчилгээ'}</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                        <span>{formatLocation(item.service.location)}</span>
                      </div>
                      <div className="flex items-center gap-1 text-amber-300">
                        <Star className="h-4 w-4 fill-current" />
                        <span>{typeof item.service.rating === 'number' ? item.service.rating.toFixed(1) : '—'}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => navigate(`/booking/${item.serviceId}`)}
                        className="inline-flex items-center justify-center rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                      >
                        Одоо захиалах
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleRemoveServiceFavorite(item.serviceId)}
                        disabled={isTogglingId === item.serviceId}
                        className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/50 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-red-400/60 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                        {isTogglingId === item.serviceId ? 'Устгаж байна' : 'Устгах'}
                      </button>
                    </div>

                    <p className="text-xs text-slate-500">
                      Хадгалсан огноо: {formatDate(item.createdAt)}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
