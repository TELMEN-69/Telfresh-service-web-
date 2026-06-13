import React from 'react';
import { Star, MapPin } from 'lucide-react';
import { MarketplaceService, CATEGORY_INFO } from '../../marketplace';
import {
  getMarketplaceCategoryLabel,
  normalizeWorkingHours,
} from '../../utils/serviceCardHelpers';
import CardMedia from '../ui/CardMedia';

interface ServiceCardProps {
  service: MarketplaceService;
  onClick?: () => void;
}

const ServiceCard: React.FC<ServiceCardProps> = ({ service, onClick }) => {
  if (!service) return null;

  const categoryInfo = CATEGORY_INFO[service.category as keyof typeof CATEGORY_INFO];
  const startingPrice =
    service.packages?.length > 0 ? Math.min(...service.packages.map((packageItem) => packageItem.price)) : 0;
  const workingHoursValue: unknown = (service as unknown as { workingHours?: unknown }).workingHours;
  const workingHoursLabel = normalizeWorkingHours(workingHoursValue) ?? 'Цагийн хуваарь оруулаагүй';
  const categoryLabel = getMarketplaceCategoryLabel(service);
  const reviewCount = typeof service.reviewsCount === 'number' ? service.reviewsCount : 0;
  const rating = typeof service.rating === 'number' ? service.rating : 0;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-[2rem] border border-slate-800/90 bg-slate-900/85 text-left shadow-lg shadow-slate-950/20 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-emerald-400/40 hover:shadow-xl hover:shadow-emerald-500/10 focus:outline-none focus:ring-2 focus:ring-emerald-400/40 focus:ring-offset-2 focus:ring-offset-slate-950"
    >
      <CardMedia
        src={service.thumbnail || service.gallery?.[0] || null}
        fallbackSrc={service.thumbnail || service.gallery?.[1] || service.gallery?.[0] || null}
        alt={service.name || 'Service'}
        badge={categoryInfo?.icon ? `${categoryInfo.icon} ${categoryInfo?.name || categoryLabel}` : categoryInfo?.name || categoryLabel}
        label="Зураг оруулаагүй"
        subtitle={categoryLabel}
        aspectClassName="aspect-[16/10]"
        className="shrink-0"
      />

      <div className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <p className="line-clamp-2 text-xl font-semibold leading-tight text-white transition-colors group-hover:text-emerald-300">
              {service.name || 'Үйлчилгээний нэр алга'}
            </p>
            {startingPrice > 0 ? (
              <span className="shrink-0 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-200">
                Эхлэх үнэ
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2 text-slate-300">
            <MapPin className="h-4 w-4 flex-shrink-0 text-emerald-300" />
            <span className="truncate text-sm">{service.address || 'Байршлын мэдээлэл алга'}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800/80 bg-slate-950/50 px-4 py-3">
          <div className="flex items-center gap-2 text-amber-300">
            <Star className="h-4 w-4 fill-current" />
            <span className="text-sm font-semibold text-white">{rating.toFixed(1)}</span>
            <span className="text-sm text-slate-400">({reviewCount} сэтгэгдэл)</span>
          </div>
          <div className="rounded-full bg-slate-900/80 px-3 py-1 text-xs font-medium text-slate-300">
            {workingHoursLabel}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {service.amenities?.slice(0, 3).map((amenity, index) => (
            <span key={index} className="rounded-full border border-slate-700/70 bg-slate-800/70 px-3 py-1 text-xs text-slate-200">
              {amenity}
            </span>
          ))}
          {service.amenities && service.amenities.length > 3 ? (
            <span className="rounded-full border border-slate-700/70 bg-slate-800/50 px-3 py-1 text-xs text-slate-400">
              +{service.amenities.length - 3} илүү
            </span>
          ) : null}
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-800/80 pt-4">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Эхлэх үнэ</p>
            {startingPrice > 0 ? (
              <p className="mt-1 text-2xl font-semibold text-emerald-300">₮{startingPrice.toLocaleString()}</p>
            ) : (
              <p className="mt-1 text-sm text-slate-400">Мэдээлэл алга</p>
            )}
          </div>
          <div className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-200">
            {categoryLabel}
          </div>
        </div>
      </div>
    </button>
  );
};

export default ServiceCard;
