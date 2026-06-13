import { useMemo } from 'react';
import { CalendarDays, Clock, CheckCircle, AlertCircle, XCircle, TrendingUp } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { Booking, Service } from '../types';
import { formatDurationMinutes } from '../utils/duration';

const statusConfig = {
  pending: { icon: AlertCircle, color: 'text-yellow-400', bg: 'bg-yellow-500/10', label: 'Pending' },
  confirmed: { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10', label: 'Confirmed' },
  completed: { icon: CheckCircle, color: 'text-blue-400', bg: 'bg-blue-500/10', label: 'Completed' },
  cancelled: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', label: 'Cancelled' },
};

export default function BusinessOverview() {
  const { currentBusiness, getBookingsByBusinessId, user } = useAppContext();

  // Get bookings for current business
  const businessBookings = useMemo(() => {
    if (!currentBusiness) return [];
    return getBookingsByBusinessId(currentBusiness.id);
  }, [currentBusiness, getBookingsByBusinessId]);

  // Get services for current business
  const businessServices = useMemo(() => {
    return currentBusiness?.services || [];
  }, [currentBusiness]);

  // Calculate stats
  const stats = useMemo(() => {
    const total = businessBookings.length;
    const pending = businessBookings.filter((b) => b.status === 'pending').length;
    const confirmed = businessBookings.filter((b) => b.status === 'confirmed').length;
    const completed = businessBookings.filter((b) => b.status === 'completed').length;

    return { total, pending, confirmed, completed };
  }, [businessBookings]);

  // Get recent bookings (last 5)
  const recentBookings = useMemo(() => {
    return businessBookings.slice(-5).reverse();
  }, [businessBookings]);

  // Get service name by ID
  const getServiceName = (serviceId: string): string => {
    const service = businessServices.find((s) => s.id === serviceId);
    return service?.name || service?.title || 'Unknown Service';
  };

  // Check if user is a businessman
  const isBusinessman = user?.role === 'businessman';

  if (!isBusinessman) {
    return (
      <div className="min-h-screen bg-slate-950 text-white px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-8 text-center shadow-xl shadow-slate-950/20 backdrop-blur-xl">
            <p className="text-slate-400">This feature is only available for business owners.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl">
        <div>
          <p className="text-sm uppercase tracking-[0.35em] text-slate-500">Business Overview</p>
          <h1 className="mt-3 text-3xl font-semibold text-white">{currentBusiness?.name || 'Your Business'}</h1>
          <p className="max-w-2xl text-slate-400">{currentBusiness?.description || 'Manage your services and bookings'}</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[1.75rem] border border-slate-800/90 bg-slate-950/90 p-5 shadow-xl shadow-slate-950/20 backdrop-blur-xl transition hover:-translate-y-1 hover:border-white/10">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-slate-500">Total Bookings</p>
              <p className="mt-3 text-3xl font-semibold text-white">{stats.total}</p>
            </div>
            <div className="h-12 w-12 rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-500 shadow-lg shadow-slate-950/20" />
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-slate-800/90 bg-slate-950/90 p-5 shadow-xl shadow-slate-950/20 backdrop-blur-xl transition hover:-translate-y-1 hover:border-white/10">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-slate-500">Confirmed</p>
              <p className="mt-3 text-3xl font-semibold text-white">{stats.confirmed}</p>
            </div>
            <div className="h-12 w-12 rounded-3xl bg-gradient-to-br from-blue-500 to-cyan-500 shadow-lg shadow-slate-950/20" />
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-slate-800/90 bg-slate-950/90 p-5 shadow-xl shadow-slate-950/20 backdrop-blur-xl transition hover:-translate-y-1 hover:border-white/10">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-slate-500">Pending</p>
              <p className="mt-3 text-3xl font-semibold text-white">{stats.pending}</p>
            </div>
            <div className="h-12 w-12 rounded-3xl bg-gradient-to-br from-yellow-500 to-orange-500 shadow-lg shadow-slate-950/20" />
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-slate-800/90 bg-slate-950/90 p-5 shadow-xl shadow-slate-950/20 backdrop-blur-xl transition hover:-translate-y-1 hover:border-white/10">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-slate-500">Services</p>
              <p className="mt-3 text-3xl font-semibold text-white">{businessServices.length}</p>
            </div>
            <div className="h-12 w-12 rounded-3xl bg-gradient-to-br from-violet-500 to-fuchsia-500 shadow-lg shadow-slate-950/20" />
          </div>
        </div>
      </div>

      {/* Services and Recent Bookings */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Services List */}
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl">
          <h2 className="text-2xl font-semibold text-white mb-6">Your Services</h2>
          {businessServices.length === 0 ? (
            <p className="text-slate-400">No services yet. Create one to get started.</p>
          ) : (
            <div className="space-y-3">
              {businessServices.map((service) => (
                <div
                  key={service.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-700/50 bg-slate-900/50 p-4 transition hover:border-slate-600"
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-white truncate">{service.name || service.title}</h3>
                    <p className="mt-1 text-sm text-slate-400">₮ {service.price?.toLocaleString() || '0'}</p>
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/80 px-3 py-1 text-sm text-slate-300">
                    <Clock className="h-3 w-3" />
                    {formatDurationMinutes(service.duration)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Bookings */}
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl">
          <h2 className="text-2xl font-semibold text-white mb-6">Recent Bookings</h2>
          {recentBookings.length === 0 ? (
            <p className="text-slate-400">No bookings yet. Your customers' bookings will appear here.</p>
          ) : (
            <div className="space-y-3">
              {recentBookings.map((booking) => {
                const statusInfo = statusConfig[booking.status as keyof typeof statusConfig] || statusConfig.pending;
                const StatusIcon = statusInfo.icon;

                return (
                  <div
                    key={booking.id}
                    className="flex items-center gap-4 rounded-xl border border-slate-700/50 bg-slate-900/50 p-4 transition hover:border-slate-600"
                  >
                    <div className={`rounded-full ${statusInfo.bg} p-2`}>
                      <StatusIcon className={`h-4 w-4 ${statusInfo.color}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-white truncate">{booking.customerName}</h3>
                      <p className="mt-1 text-sm text-slate-400 truncate">{getServiceName(booking.serviceId)}</p>
                      <div className="mt-2 flex items-center gap-4 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <CalendarDays className="h-3 w-3" />
                          {booking.date}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {booking.time}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${statusInfo.bg} ${statusInfo.color}`}
                      >
                        {statusInfo.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
