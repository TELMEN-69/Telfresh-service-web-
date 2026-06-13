import { ComponentType } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Home,
  Settings,
  TrendingUp,
  DollarSign,
  CreditCard,
  Users,
  Layers3,
  Gem,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';

type BusinessTabId =
  | 'dashboard'
  | 'services'
  | 'bookings'
  | 'sales'
  | 'payments'
  | 'clients'
  | 'segments'
  | 'loyalty'
  | 'team'
  | 'analytics'
  | 'settings';

function getTabFromLocation(locationPathname: string, search: string): BusinessTabId {
  if (locationPathname.startsWith('/business/sales')) return 'sales';
  if (locationPathname.startsWith('/business/payments')) return 'payments';
  if (locationPathname.startsWith('/business/clients')) return 'clients';
  if (locationPathname.startsWith('/business/segments')) return 'segments';
  if (locationPathname.startsWith('/business/loyalty')) return 'loyalty';
  if (locationPathname.startsWith('/business/team')) return 'team';
  if (locationPathname.startsWith('/business/shifts')) return 'team';

  if (locationPathname.startsWith('/business/bookings')) return 'bookings';
  if (locationPathname.startsWith('/business/services')) return 'services';

  if (locationPathname.startsWith('/business')) {
    const params = new URLSearchParams(search);
    const tab = params.get('tab') as BusinessTabId | null;
    if (tab === 'analytics' || tab === 'settings') return tab;
    return 'dashboard';
  }

  return 'dashboard';
}

export default function BusinessSidebar() {
  const { darkMode } = useAppContext();
  const navigate = useNavigate();
  const location = useLocation();
  const activeTab = getTabFromLocation(location.pathname, location.search);

  const items: Array<{
    id: BusinessTabId;
    label: string;
    icon: ComponentType<{ className?: string }>;
    onClick: () => void;
  }> = [
    {
      id: 'dashboard',
      label: 'Самбар',
      icon: Home,
      onClick: () => navigate('/business'),
    },
    {
      id: 'services',
      label: 'Үйлчилгээ',
      icon: Settings,
      onClick: () => navigate('/business/services'),
    },
    {
      id: 'bookings',
      label: 'Захиалгууд',
      icon: CalendarDays,
      onClick: () => navigate('/business/bookings'),
    },
    {
      id: 'team',
      label: 'Ажилчид',
      icon: Users,
      onClick: () => navigate('/business/team'),
    },
    {
      id: 'sales',
      label: 'Sales',
      icon: DollarSign,
      onClick: () => navigate('/business/sales'),
    },
    {
      id: 'payments',
      label: 'Payments',
      icon: CreditCard,
      onClick: () => navigate('/business/payments'),
    },
    {
      id: 'clients',
      label: 'Clients',
      icon: Users,
      onClick: () => navigate('/business/clients'),
    },
    {
      id: 'segments',
      label: 'Зар & Урамшуулал',
      icon: Layers3,
      onClick: () => navigate('/business/segments'),
    },
    {
      id: 'loyalty',
      label: 'Loyalty',
      icon: Gem,
      onClick: () => navigate('/business/loyalty'),
    },
    {
      id: 'analytics',
      label: 'Аналитик',
      icon: TrendingUp,
      onClick: () => navigate('/business?tab=analytics'),
    },
    {
      id: 'settings',
      label: 'Тохиргоо',
      icon: Settings,
      onClick: () => navigate('/business?tab=settings'),
    },
  ];

  const isTeamMembersActive = location.pathname.startsWith('/business/team');
  const isShiftsActive = location.pathname.startsWith('/business/shifts');

  return (
    <div
      className={`sticky top-8 rounded-[2rem] border p-3 backdrop-blur-xl shadow-glow transition-colors ${
        darkMode
          ? 'border-slate-800/90 bg-slate-950/85 shadow-slate-950/20'
          : 'border-emerald-900/10 bg-white/90 shadow-[0_24px_80px_rgba(15,23,42,0.12)]'
      }`}
    >
      <nav className="space-y-1">
        {items.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={tab.onClick}
              className={`flex w-full items-center justify-center rounded-xl px-2 py-3 transition ${
                isActive
                  ? 'border border-emerald-400 bg-emerald-500/15 text-emerald-400'
                  : darkMode
                    ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
              }`}
              aria-label={tab.label}
              type="button"
            >
              <Icon className="h-6 w-6" />
            </button>
          );
        })}
      </nav>

      {activeTab === 'team' ? (
        <div className="mt-3 space-y-2 px-1">
          <button
            type="button"
            onClick={() => navigate('/business/team')}
            className={`w-full rounded-xl border px-3 py-2 text-left text-sm transition ${
              isTeamMembersActive
                ? 'border-emerald-400 bg-emerald-500/15 text-emerald-400'
                : darkMode
                  ? 'border-slate-700/70 bg-slate-900/50 text-slate-200 hover:bg-slate-800/60'
                  : 'border-emerald-900/10 bg-white/80 text-slate-700 hover:bg-emerald-50'
            }`}
          >
            Багийн гишүүд
          </button>

          <button
            type="button"
            onClick={() => navigate('/business/shifts')}
            className={`w-full rounded-xl border px-3 py-2 text-left text-sm transition ${
              isShiftsActive
                ? 'border-emerald-400 bg-emerald-500/15 text-emerald-400'
                : darkMode
                  ? 'border-slate-700/70 bg-slate-900/50 text-slate-200 hover:bg-slate-800/60'
                  : 'border-emerald-900/10 bg-white/80 text-slate-700 hover:bg-emerald-50'
            }`}
          >
            Ажлын хуваарь
          </button>
        </div>
      ) : null}
    </div>
  );
}
