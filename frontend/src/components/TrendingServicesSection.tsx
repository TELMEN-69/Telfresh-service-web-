import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import ServiceCard from './cards/ServiceCard';
import { MarketplaceService, ServiceCategory, CATEGORY_INFO } from '../marketplace';

interface TrendingServicesSectionProps {
  title: string;
  subtitle: string;
  services: MarketplaceService[];
  category: ServiceCategory;
  limit?: number;
}

export default function TrendingServicesSection({
  title,
  subtitle,
  services,
  category,
  limit = 8,
}: TrendingServicesSectionProps) {
  const navigate = useNavigate();
  const categoryInfo = CATEGORY_INFO[category];
  const visibleServices = services.slice(0, limit);

  const handleClick = (id: string) => {
    navigate(`/service/${category}/${id}`);
  };

  const handleViewAll = () => {
    navigate(`/${category}`);
  };

  const viewAllLabel = `Бүх ${categoryInfo?.name || category} үйлчилгээг харах`;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-[2.5rem] border border-slate-800/90 bg-slate-950/85 p-5 shadow-glow shadow-slate-950/20 backdrop-blur-xl sm:p-6 lg:p-8">
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              {categoryInfo?.name || 'Ангилал'}
            </div>
            <h2 className="mt-4 text-3xl font-semibold text-white sm:text-4xl">{title}</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">{subtitle}</p>
          </div>

          <button
            onClick={handleViewAll}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/80 px-5 text-sm font-medium text-slate-200 transition hover:border-emerald-400/50 hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
          >
            {viewAllLabel}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {visibleServices.length === 0 ? (
          <div className="rounded-[2rem] border border-dashed border-slate-700/80 bg-slate-900/50 p-10 text-center">
            <p className="text-lg font-semibold text-white">Одоогоор мэдээлэл алга.</p>
            <p className="mt-2 text-sm text-slate-400">Энэ ангилалд одоогоор харуулах үйлчилгээ байхгүй байна.</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {visibleServices.map((service) => (
              <ServiceCard key={service.id} service={service} onClick={() => handleClick(service.id)} />
            ))}
          </div>
        )}

        {services.length > limit ? (
          <div className="mt-8 flex justify-center">
            <button
              onClick={handleViewAll}
              className="inline-flex h-11 items-center justify-center rounded-full border border-emerald-400/20 bg-emerald-400/10 px-5 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-400/15 hover:text-white"
            >
              Бүгдийг харах
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
