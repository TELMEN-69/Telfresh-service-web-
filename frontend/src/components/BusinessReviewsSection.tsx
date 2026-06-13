import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Star } from 'lucide-react';

import type { Review, Service } from '../types';
import { useAppContext } from '../context/AppContext';
import { reviewApi } from '../services/api';
import { serviceKeys } from '../hooks/useServices';

type ReviewWithService = {
  review: Review;
  service: Service;
};

const formatDate = (value?: string | Date): string | null => {
  if (!value) return null;

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleDateString('mn-MN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
};

const clampRating = (value: number): number => {
  if (!Number.isFinite(value)) return 0;
  if (value < 1) return 1;
  if (value > 5) return 5;
  return value;
};

export default function BusinessReviewsSection({ services }: { services: Service[] }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { user } = useAppContext();

  const businessServices = useMemo(() => {
    return Array.isArray(services) ? services : [];
  }, [services]);

  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(() => {
    return businessServices[0]?.id ?? null;
  });

  useEffect(() => {
    if (!businessServices.length) {
      setSelectedServiceId(null);
      return;
    }

    setSelectedServiceId((current) => {
      if (current && businessServices.some((service) => service.id === current)) {
        return current;
      }

      return businessServices[0]?.id ?? null;
    });
  }, [businessServices]);

  const selectedService = useMemo(() => {
    if (!selectedServiceId) return null;
    return businessServices.find((s) => s.id === selectedServiceId) ?? null;
  }, [businessServices, selectedServiceId]);

  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [localError, setLocalError] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');

  const aggregatedReviews = useMemo<ReviewWithService[]>(() => {
    const items: ReviewWithService[] = [];

    for (const s of businessServices) {
      const serviceReviews = Array.isArray(s.reviews) ? s.reviews : [];
      for (const r of serviceReviews) {
        items.push({ review: r, service: s });
      }
    }

    items.sort((a, b) => {
      const at = a.review.createdAt ? new Date(a.review.createdAt).getTime() : 0;
      const bt = b.review.createdAt ? new Date(b.review.createdAt).getTime() : 0;
      return bt - at;
    });

    return items;
  }, [businessServices]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) throw new Error('Та нэвтэрч орно уу.');
      if (!selectedServiceId) throw new Error('Сонгосон үйлчилгээ олдсонгүй.');

      const trimmedComment = comment.trim();
      const payload = {
        serviceId: selectedServiceId,
        rating: clampRating(rating),
        comment: trimmedComment.length > 0 ? trimmedComment : undefined,
      };

      return reviewApi.addReview(payload);
    },
    onSuccess: async () => {
      setLocalError('');
      setSuccessMessage('Сэтгэгдэл амжилттай илгээлээ.');
      setComment('');
      setRating(5);

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: serviceKeys.lists() }),
        selectedServiceId ? queryClient.invalidateQueries({ queryKey: serviceKeys.detail(selectedServiceId) }) : Promise.resolve(),
      ]);
    },
    onError: (err) => {
      setSuccessMessage('');
      const message =
        err instanceof Error ? err.message : typeof err === 'string' ? err : 'Сэтгэгдэл үлдээж чадсангүй.';
      setLocalError(message);
    },
  });

  useEffect(() => {
    if (!successMessage) return;

    const timer = window.setTimeout(() => setSuccessMessage(''), 3000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  return (
    <section className="mt-8 rounded-[2rem] border border-slate-800/90 bg-slate-900/40 p-6 backdrop-blur-xl">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-white">
        <Star className="h-6 w-6 text-amber-300" />
        Сэтгэгдэл хэсэг
      </h2>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <div className="space-y-4">
            {aggregatedReviews.length > 0 ? (
              aggregatedReviews.map(({ review, service }) => (
                <div
                  key={review.id}
                  className="rounded-2xl border border-slate-800/80 bg-slate-950/60 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <p className="font-semibold text-white">{review.user?.name || 'Нэргүй'}</p>

                    <div className="flex items-center gap-2 text-amber-400">
                      <Star className="h-4 w-4 fill-amber-400" />
                      <span className="text-sm">{review.rating.toFixed(1)}</span>
                    </div>
                  </div>

                  {review.comment && <p className="mt-2 text-sm text-slate-300">{review.comment}</p>}

                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <p className="text-xs text-slate-500">
                      Үйлчилгээ: {service.title || service.name || '—'}
                    </p>
                    {formatDate(review.createdAt) && (
                      <p className="text-xs text-slate-500">{formatDate(review.createdAt)}</p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">Одоогоор сэтгэгдэл алга байна.</p>
            )}
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/55 p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-white">Сэтгэгдэл үлдээх</h3>
                <p className="mt-1 text-sm text-slate-400">
                  Сэтгэгдэл нь тухайн бизнесийн үйлчилгээ дээр бүртгэгдэнэ.
                </p>
              </div>
            </div>

            {!user ? (
              <div className="mt-6 space-y-3">
                <p className="text-sm text-slate-300">Сэтгэгдэл үлдээхийн тулд нэвтэрсэн байх хэрэгтэй.</p>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="w-full rounded-xl bg-emerald-500 px-4 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  Нэвтрэх
                </button>
              </div>
            ) : (
              <>
                <div className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-[0.16em] text-slate-500">
                      Үйлчилгээ сонгох
                    </label>
                    <select
                      value={selectedServiceId ?? ''}
                      onChange={(e) => {
                        setSelectedServiceId(e.target.value || null);
                        setSuccessMessage('');
                        setLocalError('');
                      }}
                      className="mt-2 w-full rounded-xl border border-slate-800/90 bg-slate-900/50 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                    >
                      {businessServices.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title || s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-[0.16em] text-slate-500">
                      Үнэлгээ
                    </label>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {Array.from({ length: 5 }).map((_, idx) => {
                        const value = idx + 1;
                        const active = rating >= value;
                        return (
                          <button
                            key={value}
                            type="button"
                            onClick={() => setRating(value)}
                            aria-label={`${value} оноо`}
                            className="rounded-lg p-0.5 transition hover:scale-105"
                          >
                            <Star
                              className={`h-6 w-6 ${active ? 'fill-amber-400 text-amber-300' : 'text-slate-600'}`}
                            />
                          </button>
                        );
                      })}
                      <span className="ml-2 text-sm font-semibold text-white">{rating}/5</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-[0.16em] text-slate-500">
                      Сэтгэгдэл
                    </label>
                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      rows={4}
                      className="mt-2 w-full rounded-xl border border-slate-800/90 bg-slate-900/50 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                      placeholder="Өөрийн бодлоо бичээрэй..."
                    />
                  </div>

                  {successMessage ? (
                    <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
                      {successMessage}
                    </p>
                  ) : null}

                  {localError && (
                    <p className="rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                      {localError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => mutation.mutate()}
                    disabled={mutation.isPending || !selectedServiceId}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    {mutation.isPending ? 'Илгээж байна...' : 'Илгээх'}
                  </button>

                  {selectedService && (
                    <p className="text-xs text-slate-500">
                      Сонгосон үйлчилгээ: {selectedService.title || selectedService.name}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
