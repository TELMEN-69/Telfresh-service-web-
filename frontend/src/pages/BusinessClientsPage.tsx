import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Filter, Search, Sparkles, Users, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '../context/AppContext';
import { Booking, ServiceSummary } from '../types';
import { useBusinessServiceBookings } from '../hooks/useBusinessServiceBookings';

type SortKey = 'lastVisit' | 'spend' | 'visits' | 'name';

type CustomerRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  visits: number;
  spend: number;
  lastVisit: Date | null;
  lastStatus: Booking['status'] | null;
  avatarLetter: string;
};

function getBookingDate(booking: Booking): Date | null {
  if (booking.bookingDate) {
    const raw = booking.bookingDate instanceof Date ? booking.bookingDate : new Date(booking.bookingDate);
    if (!Number.isNaN(raw.getTime())) return raw;
  }

  if (booking.date && booking.time) {
    const raw = new Date(`${booking.date}T${booking.time}`);
    if (!Number.isNaN(raw.getTime())) return raw;
  }

  return null;
}

function getCustomerKey(booking: Booking): string {
  const phone = booking.customerPhone?.trim();
  if (phone) return `phone:${phone}`;

  const name = booking.customerName?.trim();
  if (name) return `name:${name.toLowerCase()}`;

  if (booking.user?.email) return `user:${booking.user.email.toLowerCase()}`;
  return `booking:${booking.id}`;
}

function getAvatarLetter(name: string): string {
  const letter = name.trim().charAt(0);
  return letter ? letter.toUpperCase() : 'U';
}

function formatDate(value: Date | null): string {
  if (!value) return '—';
  return value.toLocaleDateString();
}


function resolvePrice(service?: ServiceSummary | null): number {
  if (!service) return 0;
  const raw = service.price;
  if (typeof raw === 'number') return raw;
  const parsed = Number.parseFloat(String(raw));
  return Number.isFinite(parsed) ? parsed : 0;
}

function getStatusTone(status: Booking['status'] | null): string {
  switch (status) {
    case 'confirmed':
    case 'completed':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25';
    case 'pending':
      return 'bg-yellow-500/15 text-yellow-300 border-yellow-500/25';
    case 'cancelled':
      return 'bg-red-500/15 text-red-300 border-red-500/25';
    default:
      return 'bg-slate-500/15 text-slate-300 border-slate-500/25';
  }
}

function getStatusLabel(status: Booking['status'] | null): string {
  switch (status) {
    case 'confirmed':
      return 'Баталгаажсан';
    case 'completed':
      return 'Дууссан';
    case 'pending':
      return 'Хүлээгдэж буй';
    case 'cancelled':
      return 'Цуцлагдсан';
    default:
      return '—';
  }
}

export default function BusinessClientsPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { currentBusiness } = useAppContext();
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('lastVisit');
  const [statusFilter, setStatusFilter] = useState<'all' | Booking['status']>('all');

  const businessServices = useMemo(() => currentBusiness?.services ?? [], [currentBusiness?.services]);
  const serviceMap = useMemo(() => new Map(businessServices.map((service) => [service.id, service])), [businessServices]);
  const bookingsState = useBusinessServiceBookings(businessServices, Boolean(currentBusiness?.id));

  const customerRows = useMemo(() => {
    const rows = new Map<string, CustomerRow>();

    for (const booking of bookingsState.bookings) {
      if (booking.businessId && currentBusiness?.id && booking.businessId !== currentBusiness.id) continue;

      const key = getCustomerKey(booking);
      const previous = rows.get(key);
      const visitDate = getBookingDate(booking);
      const service = serviceMap.get(booking.serviceId);
      const spend = resolvePrice(service);

      const name = booking.customerName?.trim() || booking.user?.name?.trim() || booking.customerPhone?.trim() || 'Хэрэглэгч';
      const email = booking.user?.email?.trim() || booking.customerPhone?.trim() || '—';
      const phone = booking.customerPhone?.trim() || booking.user?.phone?.trim() || '—';

      if (!previous) {
        rows.set(key, {
          id: key,
          name,
          email,
          phone,
          visits: 1,
          spend,
          lastVisit: visitDate,
          lastStatus: booking.status,
          avatarLetter: getAvatarLetter(name),
        });
        continue;
      }

      const lastVisit = !previous.lastVisit || (visitDate && visitDate.getTime() > previous.lastVisit.getTime()) ? visitDate : previous.lastVisit;

      rows.set(key, {
        ...previous,
        name,
        email: previous.email === '—' ? email : previous.email,
        phone: previous.phone === '—' ? phone : previous.phone,
        visits: previous.visits + 1,
        spend: previous.spend + spend,
        lastVisit,
        lastStatus: lastVisit === visitDate ? booking.status : previous.lastStatus,
      });
    }

    return Array.from(rows.values())
      .filter((row) => {
        const hay = `${row.name} ${row.email} ${row.phone}`.toLowerCase();
        const matchesQuery = !query.trim() || hay.includes(query.trim().toLowerCase());
        const matchesStatus =
          statusFilter === 'all'
            ? true
            : row.lastStatus === statusFilter;
        return matchesQuery && matchesStatus;
      })
      .sort((left, right) => {
        switch (sortKey) {
          case 'spend':
            return right.spend - left.spend;
          case 'visits':
            return right.visits - left.visits;
          case 'name':
            return left.name.localeCompare(right.name);
          case 'lastVisit':
          default:
            return (right.lastVisit?.getTime() ?? 0) - (left.lastVisit?.getTime() ?? 0);
        }
      });
  }, [bookingsState.bookings, currentBusiness?.id, query, serviceMap, sortKey, statusFilter]);

  const totals = useMemo(() => {
    const uniqueCustomers = new Set(customerRows.map((row) => row.id));
    const spend = customerRows.reduce((sum, row) => sum + row.spend, 0);
    const repeatCustomers = customerRows.filter((row) => row.visits > 1).length;

    return {
      totalCustomers: uniqueCustomers.size,
      repeatCustomers,
      spend,
    };
  }, [customerRows]);

  const hasBusiness = Boolean(currentBusiness?.id);
  const hasData = bookingsState.bookings.length > 0;
  const loading = bookingsState.loading && !hasData;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold text-white">{t('businessClients.title')}</h1>
          <p className="mt-2 text-slate-400">{t('businessClients.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            onClick={() => navigate('/business/bookings')}
          >
            Өнөөдрийн захиалга
          </button>
          <button
            type="button"
            className="rounded-full border border-slate-700/60 bg-slate-950/40 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800/40 disabled:opacity-50"
            onClick={() => void bookingsState.refetch()}
            disabled={!hasBusiness}
          >
            Дахин ачаалах
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {[
          { label: 'Нийт үйлчлүүлэгч', value: totals.totalCustomers, icon: Users },
          { label: 'Давтан үйлчлүүлэгч', value: totals.repeatCustomers, icon: Sparkles },
          { label: 'Нийт орлого', value: `₮${totals.spend.toLocaleString()}`, icon: Wallet },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-300">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-slate-400">{card.label}</p>
                  <p className="mt-1 text-2xl font-semibold text-white">{card.value}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-7 rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
        {!hasBusiness ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center text-center">
            <Sparkles className="h-14 w-14 text-fuchsia-400/90" />
            <h2 className="mt-4 text-xl font-semibold text-white">Эхлээд бизнесээ үүсгэнэ үү</h2>
            <p className="mt-2 max-w-lg text-sm text-slate-500">
              Үйлчлүүлэгчийн жагсаалт нь таны бизнесийн захиалгын өгөгдлөөс автоматаар үүснэ.
            </p>
            <button
              type="button"
              className="mt-6 rounded-full border border-slate-700 bg-slate-900/50 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800/50"
              onClick={() => navigate('/business/create')}
            >
              Бизнес үүсгэх
            </button>
          </div>
        ) : loading ? (
          <div className="flex min-h-[320px] items-center justify-center text-slate-400">
            <div className="animate-pulse rounded-3xl border border-slate-800 bg-slate-900/60 px-6 py-4">
              Үйлчлүүлэгчийн мэдээлэл ачаалж байна...
            </div>
          </div>
        ) : bookingsState.error ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center text-center">
            <Sparkles className="h-14 w-14 text-rose-300/90" />
            <h2 className="mt-4 text-xl font-semibold text-white">Үйлчлүүлэгчийн мэдээлэл татаж чадсангүй</h2>
            <p className="mt-2 max-w-lg text-sm text-slate-500">{bookingsState.error}</p>
            <button
              type="button"
              className="mt-6 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
              onClick={() => void bookingsState.refetch()}
            >
              Дахин оролдох
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 rounded-full border border-slate-700/50 bg-slate-900/50 px-4 py-3">
                  <Search className="h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    className="w-full bg-transparent text-sm text-white placeholder:text-slate-500 outline-none"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Үйлчлүүлэгч хайх..."
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className={`rounded-full border px-4 py-3 text-sm font-semibold transition ${
                    statusFilter === 'all'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-slate-700/60 bg-slate-900/50 text-slate-200 hover:bg-slate-800/50'
                  }`}
                  onClick={() => setStatusFilter('all')}
                >
                  <Filter className="mr-2 inline-block h-4 w-4 -translate-y-px" />
                  Бүгд
                </button>

                {(['confirmed', 'completed', 'pending', 'cancelled'] as Booking['status'][]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`rounded-full border px-4 py-3 text-sm font-semibold transition ${
                      statusFilter === status
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                        : 'border-slate-700/60 bg-slate-900/50 text-slate-200 hover:bg-slate-800/50'
                    }`}
                    onClick={() => setStatusFilter(status)}
                  >
                    {getStatusLabel(status)}
                  </button>
                ))}

                <button
                  type="button"
                  className="rounded-full border border-slate-700/60 bg-slate-900/50 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-800/50"
                  onClick={() => {
                    setQuery('');
                    setSortKey('lastVisit');
                    setStatusFilter('all');
                  }}
                >
                  Шүүлтүүр цэвэрлэх
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-400">
              <button
                type="button"
                className={`rounded-full border px-3 py-2 transition ${
                  sortKey === 'lastVisit'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-slate-700/60 bg-slate-900/50 text-slate-300 hover:bg-slate-800/50'
                }`}
                onClick={() => setSortKey('lastVisit')}
              >
                Сүүлд ирсэн
              </button>
              <button
                type="button"
                className={`rounded-full border px-3 py-2 transition ${
                  sortKey === 'spend'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-slate-700/60 bg-slate-900/50 text-slate-300 hover:bg-slate-800/50'
                }`}
                onClick={() => setSortKey('spend')}
              >
                Орлогоор
              </button>
              <button
                type="button"
                className={`rounded-full border px-3 py-2 transition ${
                  sortKey === 'visits'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-slate-700/60 bg-slate-900/50 text-slate-300 hover:bg-slate-800/50'
                }`}
                onClick={() => setSortKey('visits')}
              >
                Захиалгын тоогоор
              </button>
              <button
                type="button"
                className={`rounded-full border px-3 py-2 transition ${
                  sortKey === 'name'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-slate-700/60 bg-slate-900/50 text-slate-300 hover:bg-slate-800/50'
                }`}
                onClick={() => setSortKey('name')}
              >
                Нэрээр
              </button>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full border-separate border-spacing-y-3 text-left">
                <thead>
                  <tr className="text-xs uppercase tracking-[0.25em] text-slate-500">
                    <th className="px-3 py-2">Үйлчлүүлэгч</th>
                    <th className="px-3 py-2">Холбоо барих</th>
                    <th className="px-3 py-2">Захиалга</th>
                    <th className="px-3 py-2">Нийт орлого</th>
                    <th className="px-3 py-2">Сүүлд ирсэн</th>
                  </tr>
                </thead>
                <tbody>
                  {customerRows.map((customer) => (
                    <tr key={customer.id} className="bg-slate-900/40 border border-slate-800/70 rounded-2xl">
                      <td className="px-3 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-slate-200/10 border border-slate-800/80 flex items-center justify-center text-slate-200 font-semibold">
                            {customer.avatarLetter}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-white truncate">{customer.name}</div>
                            <div className="text-sm text-slate-400 truncate">Сүүлчийн төлөв: {getStatusLabel(customer.lastStatus)}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4 text-sm text-slate-300">
                        <div className="truncate">{customer.email}</div>
                        <div className="truncate text-slate-500">{customer.phone}</div>
                      </td>
                      <td className="px-3 py-4 text-sm text-slate-300">{customer.visits}</td>
                      <td className="px-3 py-4 text-sm font-semibold text-white">₮{customer.spend.toLocaleString()}</td>
                      <td className="px-3 py-4 text-sm text-slate-300">
                        <div>{formatDate(customer.lastVisit)}</div>
                        <div className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs ${getStatusTone(customer.lastStatus)}`}>
                          {getStatusLabel(customer.lastStatus)}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {customerRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-8 text-center text-slate-400">
                        Үйлчлүүлэгч олдсонгүй.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>

            <div className="mt-6 rounded-[1.5rem] border border-slate-800/80 bg-slate-900/70 p-4 text-sm text-slate-400">
              Энэ жагсаалт нь таны бизнесийн захиалгын бодит өгөгдлөөс автоматаар үүсдэг. Үйлчлүүлэгч тус бүрийн дэлгэрэнгүй
              түүхийг одоогоор захиалгын самбар дээрээс харуулна.
            </div>
          </>
        )}
      </div>
    </div>
  );
}
