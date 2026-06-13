import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Star, MapPin, Clock, CheckCircle } from 'lucide-react';
import { gyms } from '../data/gyms';

export default function GymDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [selectedImage, setSelectedImage] = useState(0);

  const gym = gyms.find(g => g.id === id);

  if (!gym) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Gym not found</h1>
          <button
            onClick={() => navigate('/')}
            className="text-emerald-400 hover:text-emerald-300 transition"
          >
            Go back home
          </button>
        </div>
      </div>
    );
  }

  const galleryImages = Array.isArray(gym.gallery) ? gym.gallery : [];
  const hasGallery = galleryImages.length > 0;
  const displayImage = galleryImages[selectedImage] ?? galleryImages[0] ?? '/telfresh-default-image.svg';

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800/50">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="h-5 w-5" />
            Back
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-12">
        {/* Header & Gallery */}
        <section>
          <div className="space-y-6">
            {/* Title and Rating */}
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">{gym.name}</h1>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1">
                  <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                  <span className="text-lg font-medium text-white">{gym.rating}</span>
                  <span className="text-slate-400">({gym.reviewsCount} reviews)</span>
                </div>
                <div className="flex items-center gap-1 text-slate-400">
                  <MapPin className="h-4 w-4" />
                  <span>{gym.address}, {gym.district}</span>
                </div>
              </div>
            </div>

            {/* Gallery */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="aspect-[4/3] overflow-hidden rounded-[2rem] border border-slate-800/90">
              <img
                src={displayImage}
                alt={gym.name}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              {hasGallery && galleryImages.slice(1, 5).map((image, index) => (
                <div
                  key={index}
                  className={`aspect-square overflow-hidden rounded-[1.5rem] border cursor-pointer transition ${
                    selectedImage === index + 1
                      ? 'border-emerald-400 ring-2 ring-emerald-400/20'
                      : 'border-slate-800/90 hover:border-slate-700'
                  }`}
                  onClick={() => setSelectedImage(index + 1)}
                >
                  <img
                    src={image}
                    alt={`${gym.name} ${index + 2}`}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
            </div>
          </div>
        </section>

        {/* Overview */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h2 className="text-2xl font-semibold text-white mb-4">Overview</h2>
              <p className="text-slate-300 leading-relaxed">{gym.description}</p>
            </div>

            {/* Amenities */}
            <div>
              <h3 className="text-xl font-semibold text-white mb-4">Amenities</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {gym.amenities.map((amenity, index) => (
                  <div key={index} className="flex items-center gap-2 text-slate-300">
                    <CheckCircle className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                    <span className="text-sm">{amenity}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Hours */}
            <div className="rounded-[2rem] border border-slate-800/90 bg-slate-900/85 p-6 backdrop-blur-xl">
              <div className="flex items-center gap-2 mb-4">
                <Clock className="h-5 w-5 text-emerald-400" />
                <h3 className="text-lg font-semibold text-white">Working Hours</h3>
              </div>
              <p className="text-slate-300">{gym.workingHours}</p>
            </div>

            {/* Quick Stats */}
            <div className="rounded-[2rem] border border-slate-800/90 bg-slate-900/85 p-6 backdrop-blur-xl">
              <h3 className="text-lg font-semibold text-white mb-4">Quick Stats</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-slate-400">Rating</span>
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="text-white">{gym.rating}</span>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Reviews</span>
                  <span className="text-white">{gym.reviewsCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">District</span>
                  <span className="text-white">{gym.district}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section>
          <h2 className="text-2xl font-semibold text-white mb-6">Membership Packages</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {gym.packages.map((pkg, index) => (
              <div
                key={index}
                className="rounded-[2rem] border border-slate-800/90 bg-slate-900/85 p-6 backdrop-blur-xl hover:border-emerald-400/50 transition"
              >
                <div className="mb-4">
                  <h3 className="text-xl font-semibold text-white">{pkg.name}</h3>
                  <p className="text-slate-400 text-sm">{pkg.duration}</p>
                </div>
                <div className="mb-6">
                  <p className="text-3xl font-bold text-emerald-400">₮{pkg.price.toLocaleString()}</p>
                </div>
                <button onClick={() => navigate(`/booking/${id}`)} className="w-full rounded-full bg-emerald-400 px-6 py-3 text-slate-950 font-semibold hover:bg-emerald-300 transition">
                  Book Now
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Map */}
        <section>
          <h2 className="text-2xl font-semibold text-white mb-6">Location</h2>
          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-900/85 p-6 backdrop-blur-xl">
            <div className="aspect-[16/9] w-full overflow-hidden rounded-[1.5rem]">
              {gym.lat != null && gym.lng != null ? (
                <iframe
                  title="map"
                  width="100%"
                  height="100%"
                  style={{ border: 0, borderRadius: "20px" }}
                  src={`https://www.google.com/maps?q=${gym.lat},${gym.lng}&z=15&output=embed`}
                  allowFullScreen
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-slate-950 text-slate-400">
                  Байршлын мэдээлэл алга
                </div>
              )}
            </div>
            <div className="mt-4 flex items-start gap-3">
              <MapPin className="h-5 w-5 text-emerald-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-white font-medium">{gym.address}</p>
                <p className="text-slate-400">{gym.district} District, Ulaanbaatar</p>
              </div>
            </div>
          </div>
        </section>

        {/* Reviews */}
        <section>
          <h2 className="text-2xl font-semibold text-white mb-6">Reviews</h2>
          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-900/85 p-6 backdrop-blur-xl">
            <div className="text-center py-12">
              <Star className="h-12 w-12 text-amber-400 mx-auto mb-4" />
              <p className="text-slate-400">Reviews will be displayed here</p>
              <p className="text-sm text-slate-500 mt-2">Coming soon...</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
