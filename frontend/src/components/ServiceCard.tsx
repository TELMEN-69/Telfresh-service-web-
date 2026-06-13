import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Heart, MapPin, Star } from 'lucide-react';
import { Service } from '../types';
import { ImageSourceLike } from '../utils/serviceImages';
import {
  getServiceDisplayMeta,
} from '../utils/serviceCardHelpers';
import CardMedia from './ui/CardMedia';

interface ServiceCardProps {
  service: ImageSourceLike & Partial<Service>;
  onBookNow?: () => void;
}

export default function ServiceCard({ service, onBookNow }: ServiceCardProps) {
  const { t } = useTranslation();
  const display = getServiceDisplayMeta(service);
  const locationText = display.locationText;

  const handleCardClick = () => {
    onBookNow?.();
  };

  const handleBookNowClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onBookNow?.();
  };

  const priceValue = typeof service.price === 'number' && Number.isFinite(service.price) ? service.price : 0;
  const ratingValue = typeof service.rating === 'number' && Number.isFinite(service.rating) ? service.rating : 0;
  const reviewCount = typeof service.reviewsCount === 'number' ? service.reviewsCount : 0;
  const durationValue = typeof service.duration === 'number' && Number.isFinite(service.duration) ? service.duration : null;

  return (
    <motion.article
      whileHover={{ y: -8, scale: 1.02 }}
      transition={{ type: 'spring', stiffness: 240, damping: 18 }}
      className="group cursor-pointer overflow-hidden rounded-[2rem] border border-slate-800/90 bg-slate-900/85 shadow-lg shadow-slate-950/20 backdrop-blur-xl"
      onClick={handleCardClick}
    >
      <CardMedia
        src={display.image}
        fallbackSrc={display.fallbackImage}
        alt={display.title}
        badge={display.categoryLabel}
        label="Өндөр чанартай зураг удахгүй нэмэгдэнэ"
        subtitle={display.categoryKey ? `${display.categoryKey} үйлчилгээ` : undefined}
        aspectClassName="aspect-[4/3]"
        className="bg-slate-800"
      />

      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="line-clamp-2 text-xl font-semibold leading-tight text-white">{display.title}</h3>
            <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-400">{display.description}</p>
          </div>

          <button
            type="button"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-700/80 bg-slate-950/80 text-slate-100 transition hover:border-emerald-400/50 hover:bg-emerald-400 hover:text-slate-950"
            aria-label="Хадгалах"
          >
            <Heart className="h-5 w-5 text-slate-200" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4 text-sm text-slate-400">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-4 w-4 flex-shrink-0" />
            <span className="truncate">{locationText}</span>
          </span>

          <span className="inline-flex items-center gap-1 text-amber-300">
            <Star className="h-4 w-4 fill-current" />
            <span className="font-semibold text-white">{ratingValue.toFixed(1)}</span>
            <span className="text-slate-400">({reviewCount})</span>
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 pt-3">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">{t('service.from')}</p>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <p className="text-2xl font-semibold text-white">₮{priceValue.toLocaleString()}</p>
              {durationValue ? (
                <span className="rounded-full border border-slate-700/80 bg-slate-950/70 px-3 py-1 text-xs font-semibold text-slate-300">
                  {durationValue} мин
                </span>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={handleBookNowClick}
            className="rounded-3xl bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 focus:ring-offset-slate-900"
          >
            {t('service.bookNow')}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
