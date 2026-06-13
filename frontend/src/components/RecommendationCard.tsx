import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Star, Heart } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { getServiceDisplayMeta } from '../utils/serviceCardHelpers';
import CardMedia from './ui/CardMedia';

interface RecommendationCardProps {
  id: string;
  serviceId?: string;
  name: string;
  description: string;
  price: number;
  category: { id: string; name: string };
  categoryName?: string;
  businessName?: string;
  imageUrl?: string | null;
  location: { latitude: number; longitude: number; address?: string };
  rating?: number;
  score: number;
  scoreMax?: number;
  reason?: string;
  breakdown?: {
    interest: number;
    activity: number;
    location: number;
    rating: number;
    trending: number;
  };
  reasons: string[];
  averageRating: string;
  reviewCount: number;
  favoriteCount: number;
  locationLabel?: string;
  onClick?: () => void;
}

const getReasonColor = (reason: string): string => {
  const normalized = reason.toLowerCase();

  if (normalized.includes('interest') || normalized.includes('сонирх')) {
    return 'bg-green-500/20 text-green-300 border-green-500/30';
  }
  if (normalized.includes('nearby') || normalized.includes('ойролц') || normalized.includes('байршил')) {
    return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
  }
  if (normalized.includes('rated') || normalized.includes('үнэлгээ')) {
    return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
  }
  if (normalized.includes('trending') || normalized.includes('тренд')) {
    return 'bg-red-500/20 text-red-300 border-red-500/30';
  }
  if (normalized.includes('recently viewed') || normalized.includes('сүүлийн')) {
    return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
  }

  if (normalized.includes('recommended for you') || normalized.includes('танд тохир')) {
    return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
  }

  if (normalized.includes('popular service') || normalized.includes('алдартай')) {
    return 'bg-slate-500/20 text-slate-300 border-slate-500/30';
  }

  return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
};

export default function RecommendationCard({
  id,
  name,
  description,
  price,
  category,
  location,
  rating,
  score,
  reason,
  reasons,
  averageRating,
  reviewCount,
  favoriteCount,
  scoreMax,
  locationLabel,
  onClick,
  imageUrl,
}: RecommendationCardProps) {
  const { t } = useAppContext();

  const hasInterestReason = reasons.some((reason) => {
    const normalized = reason.toLowerCase();
    return normalized.includes('interest') || normalized.includes('сонирх');
  });
  const inferredMaxScore = hasInterestReason ? 13 : 4;
  const display = getServiceDisplayMeta(
    {
      id,
      name,
      title: name,
      description,
      price,
      category: category.name,
      location,
      imageUrl,
      rating,
    } as any,
  );

  const maxScore =
    typeof scoreMax === 'number' && Number.isFinite(scoreMax) && scoreMax > 0 ? scoreMax : inferredMaxScore;

  const scorePercentage = maxScore > 0 ? (score / maxScore) * 100 : 0;
  const clampedScorePercentage = Math.min(100, Math.max(0, scorePercentage));

  const getReasonLabel = (reason: string): string => {
    const normalized = reason.toLowerCase();

    if (normalized.includes('interest') || normalized.includes('сонирх')) return t('recommendationCard.reasons.interest');
    if (normalized.includes('nearby') || normalized.includes('ойролц') || normalized.includes('байршил'))
      return t('recommendationCard.reasons.nearby');
    if (normalized.includes('rated') || normalized.includes('үнэлгээ'))
      return t('recommendationCard.reasons.rated');
    if (normalized.includes('trending') || normalized.includes('тренд'))
      return t('recommendationCard.reasons.trending');
    if (normalized.includes('recently viewed') || normalized.includes('сүүлийн'))
      return t('recommendationCard.reasons.recentlyViewed');

    if (normalized.includes('recommended for you') || normalized.includes('танд тохир'))
      return t('recommendationCard.reasons.recommendedForYou');

    if (normalized.includes('popular service') || normalized.includes('алдартай'))
      return t('recommendationCard.reasons.popularService');

    return reason;
  };

  const scoreLabel = typeof rating === 'number' && Number.isFinite(rating) ? rating.toFixed(1) : averageRating;

  return (
    <motion.article
      whileHover={{ y: -8, scale: 1.02 }}
      transition={{ type: 'spring', stiffness: 240, damping: 18 }}
      className="group cursor-pointer overflow-hidden rounded-[2rem] border border-slate-800/90 bg-slate-900/85 shadow-lg shadow-slate-950/20 backdrop-blur-xl"
      onClick={onClick}
    >
      <CardMedia
        src={display.image}
        fallbackSrc={display.fallbackImage}
        alt={name}
        badge={display.categoryLabel}
        label="Зураг оруулаагүй"
        subtitle={display.categoryKey ? `${display.categoryKey} үйлчилгээ` : undefined}
        aspectClassName="aspect-[4/3]"
        className="bg-slate-800"
      />

      <div className="space-y-4 p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-2 text-lg font-semibold text-white">{display.title}</h3>
            <span className="shrink-0 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-200">
              {score.toFixed(0)}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400 line-clamp-2">{display.description}</p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1 text-sm text-amber-300">
            <Star className="h-4 w-4 fill-current" />
            {scoreLabel} ({reviewCount} {t('recommendationCard.reviewsLabel')})
          </div>
          <div className="flex items-center gap-1 text-sm text-red-300">
            <Heart className="h-4 w-4 fill-current" />
            {favoriteCount}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-300">{t('recommendationCard.scoreLabel')}</span>
            <span className="font-semibold text-emerald-300">
              {score}/{maxScore}
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-700">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-300"
              style={{ width: `${clampedScorePercentage}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {reasons.map((item, index) => (
            <span
              key={index}
              className={`rounded-full border px-2 py-1 text-xs font-medium ${getReasonColor(item)}`}
            >
              {getReasonLabel(item)}
            </span>
          ))}

          {reason ? (
            <span className={`rounded-full border px-2 py-1 text-xs font-medium ${getReasonColor(reason)}`}>
              {getReasonLabel(reason)}
            </span>
          ) : null}

          {locationLabel ? (
            <span className="rounded-full border border-blue-500/30 bg-blue-500/20 px-2 py-1 text-xs font-medium text-blue-300">
              {locationLabel}
            </span>
          ) : null}
        </div>

        {location.address && (
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <MapPin className="h-3 w-3" />
            {location.address}
          </div>
        )}
      </div>
    </motion.article>
  );
}
