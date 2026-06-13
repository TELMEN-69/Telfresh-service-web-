import { useEffect, useMemo, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { getSafeImageSrc } from '../../utils/image';

interface CardMediaProps {
  src?: string | null;
  fallbackSrc?: string | null;
  alt: string;
  label?: string;
  subtitle?: string;
  className?: string;
  badge?: string;
  aspectClassName?: string;
}

export default function CardMedia({
  src,
  fallbackSrc,
  alt,
  label,
  subtitle,
  className = '',
  badge,
  aspectClassName = 'aspect-[4/3]',
}: CardMediaProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [visibleSrc, setVisibleSrc] = useState<string | null>(null);

  const safeSrc = useMemo(() => {
    const resolved = getSafeImageSrc(src, '');
    return resolved.length > 0 && resolved !== '/telfresh-default-image.svg' ? resolved : null;
  }, [src]);

  const safeFallbackSrc = useMemo(() => {
    const resolved = getSafeImageSrc(fallbackSrc, '');
    return resolved.length > 0 && resolved !== '/telfresh-default-image.svg' ? resolved : null;
  }, [fallbackSrc]);

  useEffect(() => {
    setIsLoaded(false);
    setHasError(false);
    setVisibleSrc(safeSrc || safeFallbackSrc);
  }, [safeFallbackSrc, safeSrc]);

  const showFallback = !visibleSrc || hasError;

  return (
    <div className={`relative overflow-hidden bg-slate-900 ${aspectClassName} ${className}`}>
      {!showFallback ? (
        <>
          {!isLoaded && <div className="absolute inset-0 animate-pulse bg-slate-800/90" />}
          <img
            src={visibleSrc}
            alt={alt}
            loading="lazy"
            onLoad={() => setIsLoaded(true)}
            onError={(event) => {
              const current = event.currentTarget.src;
              if (safeFallbackSrc && current !== safeFallbackSrc) {
                setVisibleSrc(safeFallbackSrc);
                setIsLoaded(false);
                setHasError(false);
                event.currentTarget.src = safeFallbackSrc;
                return;
              }

              setHasError(true);
              setIsLoaded(true);
            }}
            className={`h-full w-full object-cover transition duration-500 ${isLoaded ? 'opacity-100' : 'opacity-0'} group-hover:scale-[1.03]`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/5 to-transparent" />
        </>
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.18),transparent_35%),linear-gradient(135deg,rgba(15,23,42,1),rgba(8,15,31,1))]">
          <div className="flex max-w-[80%] flex-col items-center gap-3 text-center">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-200">
              <ImageOff className="h-6 w-6" />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">{label || 'Зураг оруулаагүй'}</p>
              {subtitle ? <p className="mt-1 text-xs text-slate-300">{subtitle}</p> : null}
            </div>
          </div>
        </div>
      )}

      {badge ? (
        <div className="absolute left-4 top-4 rounded-full border border-emerald-400/20 bg-slate-950/85 px-3 py-2 text-xs font-semibold text-emerald-300 backdrop-blur-xl">
          {badge}
        </div>
      ) : null}
    </div>
  );
}
