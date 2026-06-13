import React from 'react';
import { useNavigate } from 'react-router-dom';
import GymCard from './GymCard';

interface TrendingSectionProps {
  title: string;
  subtitle: string;
  gyms: any[];
  category?: string;
}

export default function TrendingGymsSection({ title, subtitle, gyms, category = 'gym' }: TrendingSectionProps) {
  const navigate = useNavigate();

  const handleClick = (businessId: number) => {
    const categoryMap: { [key: string]: string } = {
      'Gym': 'gym',
      'Spa': 'spa',
      'Hair Salon': 'hair-salon',
      'Nail Salon': 'nail-salon',
      'Barber Shop': 'barber',
      'Massage Center': 'massage',
      'Yoga Studio': 'yoga',
    };
    
    const cat = gyms.length > 0 ? categoryMap[gyms[0].category] || category : category;
    navigate(`/${cat}/${businessId}`);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-12 text-center">
        <h2 className="text-4xl font-semibold text-white">{title}</h2>
        <p className="mt-4 text-xl text-slate-400">{subtitle}</p>
      </div>

      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {gyms.slice(0, 8).map((business) => (
          <GymCard
            key={business.id}
            gym={business}
            onClick={() => handleClick(business.id)}
          />
        ))}
      </div>
    </section>
  );
}