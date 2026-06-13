import { useEffect, useMemo, useState, type SyntheticEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Globe, Loader2, Mail, MapPin, Phone, Star, Users, Clock } from 'lucide-react';
import { serviceApi, userActivityApi } from '../services/api';
import { Service, ServicePackage, ServiceStaffMember } from '../types';
import { useAppContext } from '../context/AppContext';
import { CATEGORY_INFO } from '../marketplace';
import { fallbackServices } from '../data/fallbackServices';
import { formatDurationMinutes } from '../utils/duration';
import { getServiceImageSet } from '../utils/serviceImages';

type LoadState = 'idle' | 'loading' | 'success' | 'error';

type RouteParams = {
  category?: string;
  id?: string;
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SERVICE_FALLBACK_IMAGE = '/logo512.png';

function isUUID(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

function formatMoney(value?: number): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '0';
  return value.toLocaleString();
}

function formatLocation(location: Service['location']): string | null {
  if (!location) return null;
  if (typeof location === 'string') return location;
  const parts = [location.address, location.city].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : location.name;
}

function getCategoryName(category: Service['category'], fallback?: string): string {
  if (typeof category === 'string') return category;
  if (category && typeof category === 'object') return category.name;
  return fallback || 'Service';
}

function normalizeWorkingHours(workingHours: Service['workingHours']): string | null {
  if (!workingHours) return null;
  if (typeof workingHours === 'string') return workingHours;

  const entries = Object.entries(workingHours);
  if (entries.length === 0) return null;

  return entries
    .map(([day, hours]) => `${day}: ${hours.open} - ${hours.close}`)
    .join(' • ');
}

export default function DetailPage() {
  const navigate = useNavigate();
  const { category, id } = useParams<RouteParams>();
  const { markRecentlyViewed, user } = useAppContext();

  const [service, setService] = useState<Service | null>(null);
  const [state, setState] = useState<LoadState>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const fetchService = async () => {
      if (!id) {
        if (isMounted) {
          setState('error');
          setErrorMessage('Service ID is missing.');
        }
        return;
      }

      const serviceId = id;

      // If the app routes to placeholder/fallback services (e.g. id="1"),
      // the backend expects a UUID, so render locally instead of calling the API.
      if (!isUUID(serviceId)) {
        const local = fallbackServices.find((s) => s.id === serviceId);
        if (!local) {
          if (isMounted) {
            setState('error');
            setErrorMessage('Invalid service ID.');
          }
          return;
        }

        if (!isMounted) return;

        setService(local);
        markRecentlyViewed(local);
        setSelectedImageIndex(0);
        setState('success');
        return;
      }

      try {
        setState('loading');
        setErrorMessage('');
        const data = await serviceApi.fetchServiceById(serviceId);

        if (!isMounted) return;

        setService(data);
        markRecentlyViewed(data);
        setSelectedImageIndex(0);

        // Recommendation/trending activity logging
        // Semantics:
        // - trending: view_service/book/favorite -> entityType=service, entityId=serviceId
        // - recent-category: click_category/view_service/book/favorite -> entityType=category, entityId=categoryId
        if (user?.id) {
          try {
            await Promise.all([
              userActivityApi.logUserActivity({
                action: 'view_service',
                entityType: 'service',
                entityId: data.id,
              }),
              data.categoryId
                ? userActivityApi.logUserActivity({
                    action: 'view_service',
                    entityType: 'category',
                    entityId: data.categoryId,
                  })
                : Promise.resolve(),
            ]);
          } catch (e) {
            console.warn('Failed to log view_service activity:', e);
          }
        }

        setState('success');
      } catch (error) {
        if (!isMounted) return;

        // If backend lookup fails, try local fallback (helps during dev / stale links).
        const local = fallbackServices.find((s) => s.id === serviceId);
        if (local) {
          setService(local);
          markRecentlyViewed(local);
          setSelectedImageIndex(0);
          setState('success');
          return;
        }

        setState('error');
        setErrorMessage(error instanceof Error ? error.message : 'Failed to load service details.');
      }
    };

    fetchService();

    return () => {
      isMounted = false;
    };
  }, [id, markRecentlyViewed, user?.id]);

  const galleryImages = useMemo(() => {
    if (!service) return [];
    const { gallery } = getServiceImageSet({
      id: service.id,
      category: typeof service.category === 'string' ? service.category : service.category?.name,
      title: service.title,
      name: service.name,
      image: service.image,
      thumbnail: service.thumbnail,
      gallery: service.gallery,
      photos: service.photos,
    });
    return Array.from(new Set(gallery));
  }, [service]);

  const serviceName = service?.name || service?.title || 'Service';
  const categoryName = getCategoryName(service?.category, category);
  const selectedImage =
    galleryImages[selectedImageIndex] ||
    (service
      ? getServiceImageSet({
          id: service.id,
          category: typeof service.category === 'string' ? service.category : service.category?.name,
          title: service.title,
          name: service.name,
          image: service.image,
          thumbnail: service.thumbnail,
          gallery: service.gallery,
          photos: service.photos,
        }).heroImage
      : SERVICE_FALLBACK_IMAGE);
  const rating = typeof service?.rating === 'number' ? service.rating : null;
  const reviewsCount = typeof service?.reviewsCount === 'number' ? service.reviewsCount : 0;
  const bookingCount = typeof service?.bookingCount === 'number' ? service.bookingCount : 0;
  const packages = Array.isArray(service?.packages) ? service.packages : [];
  const staff = Array.isArray(service?.staff) ? service.staff : [];
  const amenities = Array.isArray(service?.amenities) ? service.amenities : [];
  const languages = Array.isArray(service?.languages) ? service.languages : [];
  const workingHours = normalizeWorkingHours(service?.workingHours);
  const locationLabel = formatLocation(service?.location);
  const businessAddress = service?.address || locationLabel;
  const categoryColor = CATEGORY_INFO[category as keyof typeof CATEGORY_INFO]?.color || 'from-slate-600 to-slate-900';
  const canBookNow = Boolean(service?.id && isUUID(service.id));

  const handleImageSelect = (index: number) => {
    setSelectedImageIndex(index);
  };

  const handleImageError = (event: SyntheticEvent<HTMLImageElement>) => {
    const image = event.currentTarget;
    if (image.src.endsWith(SERVICE_FALLBACK_IMAGE)) return;
    image.src = SERVICE_FALLBACK_IMAGE;
  };

  const handleBookNow = () => {
    if (!service?.id) return;
    if (!isUUID(service.id)) return;
    navigate(`/booking/${service.id}`);
  };

  if (state === 'loading' || state === 'idle') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
        <div className="text-center text-white">
          <Loader2 className="mx-auto mb-4 h-10 w-10 animate-spin text-emerald-400" />
          <p className="text-lg">Үйлчилгээний дэлгэрэнгүй мэдээлэл ачаалж байна...</p>
        </div>
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
        <div className="max-w-xl rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 text-center shadow-glow shadow-slate-950/20 backdrop-blur-xl">
          <h1 className="text-2xl font-semibold text-white">Үйлчилгээ ачаалж чадсангүй</h1>
          <p className="mt-3 text-slate-400">{errorMessage || 'Хүссэн үйлчилгээ олдсонгүй.'}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/50 px-5 py-3 font-semibold text-slate-200 hover:border-emerald-400"
            >
              <ArrowLeft className="h-4 w-4" />
              Буцах
            </button>
            <button
              onClick={() => navigate('/')}
              className="rounded-full bg-emerald-500 px-5 py-3 font-semibold text-slate-950 hover:bg-emerald-400"
            >
              Нүүр
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
        <div className="max-w-xl rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 text-center shadow-glow shadow-slate-950/20 backdrop-blur-xl">
          <h1 className="text-2xl font-semibold text-white">Үйлчилгээний мэдээлэл байхгүй</h1>
          <p className="mt-3 text-slate-400">Хариу хоосон ирсэн байна.</p>
          <button
            onClick={() => navigate('/')}
            className="mt-6 rounded-full bg-emerald-500 px-5 py-3 font-semibold text-slate-950 hover:bg-emerald-400"
          >
            Нүүр рүү буцах
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 pt-20">
      <div className="relative">
        <button
          onClick={() => navigate(-1)}
          className="absolute left-4 top-4 z-10 inline-flex items-center gap-2 rounded-full bg-slate-950/80 px-4 py-2 text-slate-300 backdrop-blur-xl transition hover:bg-slate-900 hover:text-white"
        >
          <ArrowLeft className="h-5 w-5" />
          Буцах
        </button>

        <div className="relative h-96 overflow-hidden rounded-b-[3rem] border-b border-slate-800/90">
          <img src={selectedImage} alt={serviceName} className="h-full w-full object-cover" onError={handleImageError} />
          <div className={`absolute inset-0 bg-gradient-to-t ${categoryColor} opacity-20`} />

          {galleryImages.length > 0 && (
            <div className="absolute bottom-4 left-4 right-4 flex gap-2 overflow-x-auto">
              {galleryImages.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  onClick={() => handleImageSelect(index)}
                  className={`h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg border-2 transition ${
                    selectedImageIndex === index
                      ? 'border-emerald-400 scale-110'
                      : 'border-slate-600 hover:border-slate-400'
                  }`}
                >
                  <img
                    src={image}
                    alt={`${serviceName} thumbnail ${index + 1}`}
                    className="h-full w-full object-cover"
                    onError={handleImageError}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2">
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-4xl font-bold text-white">{serviceName}</h1>
                  <p className="mt-2 text-slate-400">{categoryName}</p>
                </div>

                {rating !== null && (
                  <div className="flex items-center gap-2 rounded-full bg-slate-900/80 px-4 py-2 backdrop-blur-xl">
                    <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                    <span className="text-lg font-semibold text-white">{rating.toFixed(1)}</span>
                    <span className="text-sm text-slate-400">({reviewsCount})</span>
                  </div>
                )}
              </div>

              <p className="text-lg text-slate-300">{service.description || 'Тайлбар байхгүй.'}</p>
            </div>

            <section className="rounded-[2rem] border border-slate-800/90 bg-slate-900/50 p-6 backdrop-blur-xl">
              <h2 className="mb-4 text-xl font-semibold text-white">Тойм</h2>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-3">
                  {businessAddress && (
                    <div className="flex items-center gap-3">
                      <MapPin className="h-5 w-5 flex-shrink-0 text-emerald-400" />
                      <div>
                        <p className="text-sm text-slate-400">Байршил</p>
                        <p className="text-slate-200">{businessAddress}</p>
                      </div>
                    </div>
                  )}

                  {workingHours && (
                    <div className="flex items-center gap-3">
                      <Clock className="h-5 w-5 flex-shrink-0 text-emerald-400" />
                      <div>
                        <p className="text-sm text-slate-400">Ажлын цаг</p>
                        <p className="text-slate-200">{workingHours}</p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <Award className="h-5 w-5 flex-shrink-0 text-emerald-400" />
                    <div>
                      <p className="text-sm text-slate-400">Захиалга</p>
                      <p className="text-slate-200">{bookingCount} нийт захиалга</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  {typeof service.employeesCount === 'number' && (
                    <div className="flex items-center gap-3">
                      <Users className="h-5 w-5 flex-shrink-0 text-emerald-400" />
                      <div>
                        <p className="text-sm text-slate-400">Багийн хэмжээ</p>
                        <p className="text-slate-200">{service.employeesCount} гишүүн</p>
                      </div>
                    </div>
                  )}

                  {languages.length > 0 && (
                    <div className="flex items-center gap-3">
                      <Globe className="h-5 w-5 flex-shrink-0 text-emerald-400" />
                      <div>
                        <p className="text-sm text-slate-400">Хэлүүд</p>
                        <p className="text-slate-200">{languages.join(', ')}</p>
                      </div>
                    </div>
                  )}

                  {service.phone && (
                    <div className="flex items-center gap-3">
                      <Phone className="h-5 w-5 flex-shrink-0 text-emerald-400" />
                      <div>
                        <p className="text-sm text-slate-400">Утас</p>
                        <p className="text-slate-200">{service.phone}</p>
                      </div>
                    </div>
                  )}

                  {service.email && (
                    <div className="flex items-center gap-3">
                      <Mail className="h-5 w-5 flex-shrink-0 text-emerald-400" />
                      <div>
                        <p className="text-sm text-slate-400">И-мэйл</p>
                        <p className="break-all text-slate-200">{service.email}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {galleryImages.length > 0 && (
              <section className="rounded-[2rem] border border-slate-800/90 bg-slate-900/50 p-6 backdrop-blur-xl">
                <h2 className="mb-4 text-xl font-semibold text-white">Галерей</h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {galleryImages.map((image, index) => (
                    <img
                      key={`${image}-${index}`}
                      src={image}
                      alt={`${serviceName} gallery ${index + 1}`}
                      className="h-52 w-full rounded-3xl object-cover"
                      onError={handleImageError}
                    />
                  ))}
                </div>
              </section>
            )}

            <section className="rounded-[2rem] border border-slate-800/90 bg-slate-900/50 p-6 backdrop-blur-xl">
              <h2 className="mb-6 text-xl font-semibold text-white">Үнийн санал</h2>
              <div className="grid gap-3">
                {packages.length > 0 ? (
                  packages.map((pkg: ServicePackage, index: number) => (
                    <div
                      key={`${pkg.name}-${index}`}
                      className="flex items-center justify-between rounded-xl border border-slate-700/50 bg-slate-800/50 p-4 transition hover:border-emerald-500/50"
                    >
                      <div>
                        <h3 className="font-semibold text-white">{pkg.name}</h3>
                        <p className="text-sm text-slate-400">{pkg.duration}</p>
                      </div>
                      <p className="text-xl font-bold text-emerald-400">₮{formatMoney(pkg.price)}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-400">Одоогоор үнийн санал алга байна.</p>
                )}
              </div>
            </section>

            {amenities.length > 0 && (
              <section className="rounded-[2rem] border border-slate-800/90 bg-slate-900/50 p-6 backdrop-blur-xl">
                <h2 className="mb-4 text-xl font-semibold text-white">Давуу талууд</h2>
                <div className="grid gap-2 md:grid-cols-2">
                  {amenities.map((amenity) => (
                    <div key={amenity} className="flex items-center gap-2 text-slate-300">
                      <div className="h-2 w-2 rounded-full bg-emerald-400" />
                      <span>{amenity}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {staff.length > 0 && (
              <section className="rounded-[2rem] border border-slate-800/90 bg-slate-900/50 p-6 backdrop-blur-xl">
                <h2 className="mb-6 text-xl font-semibold text-white">Баг</h2>
                <div className="grid gap-6 md:grid-cols-2">
                  {staff.map((member: ServiceStaffMember, index: number) => (
                    <div
                      key={`${member.name}-${index}`}
                      className="rounded-xl border border-slate-700/50 bg-slate-800/50 p-4 transition hover:border-emerald-500/50"
                    >
                      <div className="mb-4 flex items-center gap-4">
                          <img
                            src={
                              member.image ||
                              getServiceImageSet({
                                id: service.id,
                                category: typeof service.category === 'string' ? service.category : service.category?.name,
                                title: service.title,
                                name: service.name,
                                image: service.image,
                                thumbnail: service.thumbnail,
                                gallery: service.gallery,
                                photos: service.photos,
                              }).heroImage
                            }
                            alt={member.name}
                            className="h-20 w-20 rounded-full object-cover"
                            onError={handleImageError}
                          />
                        <div>
                          <h3 className="font-semibold text-white">{member.name}</h3>
                          <p className="text-sm text-emerald-400">{member.role}</p>
                          <p className="mt-1 text-xs text-slate-400">{member.experience}</p>
                        </div>
                      </div>

                      {member.specialties.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {member.specialties.map((specialty) => (
                            <span
                              key={`${member.name}-${specialty}`}
                              className="rounded-full bg-slate-700/50 px-2 py-1 text-xs text-slate-300"
                            >
                              {specialty}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {typeof service.lat === 'number' && typeof service.lng === 'number' && (
              <section className="overflow-hidden rounded-[2rem] border border-slate-800/90 bg-slate-900/50 backdrop-blur-xl">
                <iframe
                  title="Service location map"
                  width="100%"
                  height="300"
                  style={{ border: 0, borderRadius: '20px' }}
                  src={`https://www.google.com/maps?q=${service.lat},${service.lng}&z=15&output=embed`}
                />
              </section>
            )}
          </div>

          <aside className="space-y-6">
            <div className="sticky top-24 rounded-[2rem] border border-slate-800/90 bg-gradient-to-br from-slate-900/80 to-slate-950/80 p-6 backdrop-blur-xl">
              <h2 className="mb-6 text-xl font-semibold text-white">Үйлчилгээний мэдээлэл</h2>

              <div className="space-y-4">
                <div>
                  <p className="text-sm text-slate-400">Үнэ</p>
                  <p className="text-3xl font-bold text-emerald-400">₮{formatMoney(service.price)}</p>
                </div>

                <div>
                  <p className="text-sm text-slate-400">Үргэлжлэх хугацаа</p>
                  <p className="text-slate-200">{formatDurationMinutes(service.duration)}</p>
                </div>

                {service.isApproved != null && (
                  <div>
                    <p className="text-sm text-slate-400">Зөвшөөрөл</p>
                    <p className="text-slate-200">{service.isApproved ? 'Зөвшөөрөгдсөн' : 'Хүлээгдэж буй'}</p>
                  </div>
                )}
              </div>

              <button
                onClick={handleBookNow}
                disabled={!canBookNow}
                className="mt-6 w-full rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-3 font-semibold text-white shadow-lg shadow-emerald-500/30 transition hover:from-emerald-600 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Одоо захиалах
              </button>
            </div>

            <div className="rounded-[2rem] border border-slate-800/90 bg-slate-900/50 p-6 backdrop-blur-xl">
              <h2 className="mb-4 text-lg font-semibold text-white">Сэтгэгдэл</h2>
              <div className="space-y-4">
                {Array.isArray(service.reviews) && service.reviews.length > 0 ? (
                  service.reviews.map((review) => (
                    <div key={review.id} className="space-y-2 rounded-2xl border border-slate-800/80 bg-slate-950/60 p-4">
                      <div className="flex items-center justify-between gap-4">
                        <p className="font-semibold text-white">{review.user?.name || 'Нэргүй'}</p>
                        <div className="flex items-center gap-1 text-amber-400">
                          <Star className="h-4 w-4 fill-amber-400" />
                          <span className="text-sm">{review.rating.toFixed(1)}</span>
                        </div>
                      </div>
                      {review.comment && <p className="text-sm text-slate-300">{review.comment}</p>}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-400">Одоогоор сэтгэгдэл алга байна.</p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
