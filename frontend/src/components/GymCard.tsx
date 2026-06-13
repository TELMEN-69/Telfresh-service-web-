import React from 'react';
import { Star, MapPin } from 'lucide-react';
import { Gym } from '../data/gyms';
import { getServiceImage } from '../utils/serviceImages';

interface GymCardProps {
  gym: Gym;
  onClick?: () => void;
}

const GymCard: React.FC<GymCardProps> = ({ gym, onClick }) => {
  const startingPrice = Math.min(...gym.packages.map(p => p.price));
  const thumbnailSrc = getServiceImage({
    id: gym.id,
    category: 'gym',
    title: gym.name,
    name: gym.name,
    image: gym.thumbnail,
    thumbnail: gym.thumbnail,
    gallery: gym.gallery,
  });

  return (
    <div
      onClick={onClick}
      className="group cursor-pointer overflow-hidden rounded-[2rem] border border-slate-800/90 bg-slate-900/85 shadow-lg shadow-slate-950/20 backdrop-blur-xl transition-all duration-300 hover:shadow-emerald-500/10 hover:shadow-xl hover:-translate-y-1"
    >
      {/* Thumbnail */}
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={thumbnailSrc}
          alt={gym.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
        <div className="absolute top-4 left-4 rounded-full bg-slate-950/85 px-3 py-2 text-xs font-semibold text-emerald-300 backdrop-blur-xl">
          Gym
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-4">
        {/* Header */}
        <div>
          <h3 className="text-xl font-semibold text-white group-hover:text-emerald-300 transition-colors line-clamp-2">
            {gym.name}
          </h3>
          <div className="flex items-center gap-1 mt-1 text-slate-400">
            <MapPin className="h-4 w-4 flex-shrink-0" />
            <span className="text-sm truncate">{gym.address}</span>
          </div>
        </div>

        {/* Rating and Reviews */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <span className="text-sm font-medium text-white">{gym.rating}</span>
          </div>
          <span className="text-sm text-slate-400">({gym.reviewsCount} reviews)</span>
        </div>

        {/* Price */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500 uppercase tracking-wider">Starting from</p>
            <p className="text-2xl font-bold text-emerald-400">₮{startingPrice.toLocaleString()}</p>
          </div>
        </div>

        {/* Amenities Badges */}
        <div className="flex flex-wrap gap-2">
          {gym.amenities.slice(0, 3).map((amenity, index) => (
            <span
              key={index}
              className="rounded-full bg-slate-800/80 px-3 py-1 text-xs text-slate-300 border border-slate-700/50"
            >
              {amenity}
            </span>
          ))}
          {gym.amenities.length > 3 && (
            <span className="rounded-full bg-slate-800/80 px-3 py-1 text-xs text-slate-400 border border-slate-700/50">
              +{gym.amenities.length - 3} more
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default GymCard;
