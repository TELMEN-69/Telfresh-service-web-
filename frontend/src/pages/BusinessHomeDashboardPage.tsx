import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { bookingApi } from '../services/api';
import { Booking, Service } from '../types';
import { useAppContext } from '../context/AppContext';

function toISODateKey(d: Date) {
  return d.toISOString().slice(0, 10); // YYYY-MM-DD
}

function parseBookingDateTime(booking: Booking): Date | null {
  if (booking.date && booking.time) {
    const dt = new Date(`${booking.date}T${booking.time}`);
    if (!Number.isNaN(dt.getTime())) return dt;
  }

  if (booking.bookingDate) {
    const raw = booking.bookingDate instanceof Date ? booking.bookingDate : new Date(booking.bookingDate);
    if (!Number.isNaN(raw.getTime())) return raw;
  }

  if (booking.createdAt) {
    const dt = new Date(booking.createdAt instanceof Date ? booking.createdAt : booking.createdAt);
    if (!Number.isNaN(dt.getTime())) return dt;
  }

  return null;
}

function bookingDateKey(b: Booking): string | null {
  if (b.date) return String(b.date);

  const dt = parseBookingDateTime(b);
  return dt ? toISODateKey(dt) : null;
}

function formatMinutes(dt: Date) {
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function statusToMn(status: Booking['status']) {
  switch (status) {
    case 'confirmed':
      return 'Баталгаажсан';
    case 'pending':
      return 'Хүлээгдэж буй';
    case 'completed':
      return 'Дууссан';
    case 'cancelled':
      return 'Цуцлагдсан';
    default:
      return status;
  }
}

function statusPillClass(status: Booking['status']) {
  if (status === 'confirmed') return 'bg-blue-600/10 text-blue-300 border border-blue-600/20';
  if (status === 'pending') return 'bg-yellow-500/10 text-yellow-200 border border-yellow-500/20';
  if (status === 'cancelled') return 'bg-red-500/10 text-red-200 border border-red-500/20';
  return 'bg-slate-500/10 text-slate-200 border border-slate-500/20';
}

type LineChartProps = { values: number[] };
function LineChart({ values }: LineChartProps) {
  const width = 520;
  const height = 190;
  const paddingLeft = 36;
  const paddingRight = 14;
  const paddingTop = 12;
  const paddingBottom = 26;

  const max = Math.max(1, ...values);
  const min = 0;

  const xForIndex = (i: number) => {
    const innerWidth = width - paddingLeft - paddingRight;
    if (values.length === 1) return paddingLeft + innerWidth / 2;
    return paddingLeft + (innerWidth * i) / (values.length - 1);
  };

  const yForValue = (v: number) => {
    const innerHeight = height - paddingTop - paddingBottom;
    const t = (v - min) / (max - min);
    return height - paddingBottom - innerHeight * t;
  };

  const points = values.map((v, i) => `${xForIndex(i)},${yForValue(v)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full">
      {[0, 20, 40, 60, 80].map((t) => {
        const y = yForValue(t);
        return (
          <line
            key={t}
            x1={paddingLeft}
            y1={y}
            x2={width - paddingRight}
            y2={y}
            stroke="#334155"
            strokeWidth="1"
          />
        );
      })}

      <polyline points={points} fill="none" stroke="#16a34a" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      {values.map((v, i) => (
        <circle key={i} cx={xForIndex(i)} cy={yForValue(v)} r={6} fill="white" stroke="#16a34a" strokeWidth="3" />
      ))}

      <text x={10} y={height - 60} fill="#94a3b8" fontSize="14">
        ₮
      </text>
    </svg>
  );
}

type BarChartProps = { values: number[] };
function BarChart({ values }: BarChartProps) {
  const width = 320;
  const height = 170;
  const paddingLeft = 18;
  const paddingRight = 10;
  const paddingTop = 16;
  const paddingBottom = 24;

  const max = Math.max(1, ...values);
  const barAreaWidth = width - paddingLeft - paddingRight;
  const gap = 10;
  const barWidth = values.length > 0 ? Math.max(10, (barAreaWidth - gap * (values.length - 1)) / values.length) : 10;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full">
      {values.map((v, i) => {
        const t = v / max;
        const innerHeight = height - paddingTop - paddingBottom;
        const barHeight = innerHeight * t;
        const x = paddingLeft + i * (barWidth + gap);
        const y = height - paddingBottom - barHeight;
        return <rect key={i} x={x} y={y} width={barWidth} height={barHeight} rx={6} fill="#16a34a" opacity={0.9} />;
      })}
    </svg>
  );
}

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function addDays(d: Date, days: number) {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

export default function BusinessHomeDashboardPage() {
  const navigate = useNavigate();
  const { currentBusiness } = useAppContext();

  const businessServices: Service[] = useMemo(() => currentBusiness?.services ?? [], [currentBusiness?.services]);
  const serviceIds = useMemo(() => businessServices.map((s) => s.id).sort(), [businessServices]);

  const [businessBookings, setBusinessBookings] = useState<Booking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      if (serviceIds.length === 0) {
        setBusinessBookings([]);
        return;
      }

      setBookingsLoading(true);
      try {
        const results = await Promise.all(serviceIds.map((id) => bookingApi.fetchServiceBookings(id)));
        const flattened = results.flat();

        if (!cancelled) setBusinessBookings(flattened);
      } catch {
        if (!cancelled) setBusinessBookings([]);
      } finally {
        if (!cancelled) setBookingsLoading(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [serviceIds]);

  const serviceById = useMemo(() => {
    const m = new Map<string, Service>();
    for (const s of businessServices) m.set(s.id, s);
    return m;
  }, [businessServices]);

  const confirmedBookings = useMemo(() => businessBookings.filter((b) => b.status === 'confirmed'), [businessBookings]);

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const last7DayKeys = useMemo(() => Array.from({ length: 7 }, (_, i) => toISODateKey(addDays(today, i - 6))), [today]);

  const revenueByDay = useMemo(() => {
    const sums = new Map<string, number>();
    for (const k of last7DayKeys) sums.set(k, 0);

    for (const b of confirmedBookings) {
      const key = bookingDateKey(b);
      if (!key) continue;
      if (!sums.has(key)) continue;

      const svc = serviceById.get(b.serviceId);
      const price = typeof svc?.price === 'number' ? svc.price : Number(svc?.price ?? 0);
      sums.set(key, (sums.get(key) ?? 0) + (Number.isFinite(price) ? price : 0));
    }

    return last7DayKeys.map((k) => sums.get(k) ?? 0);
  }, [confirmedBookings, last7DayKeys, serviceById]);

  const next7DayKeys = useMemo(() => Array.from({ length: 7 }, (_, i) => toISODateKey(addDays(today, i))), [today]);

  const upcomingCountsByDay = useMemo(() => {
    const sums = new Map<string, number>();
    for (const k of next7DayKeys) sums.set(k, 0);

    for (const b of confirmedBookings) {
      const key = bookingDateKey(b);
      if (!key) continue;
      if (!sums.has(key)) continue;
      sums.set(key, (sums.get(key) ?? 0) + 1);
    }

    return next7DayKeys.map((k) => sums.get(k) ?? 0);
  }, [confirmedBookings, next7DayKeys]);

  const todaysBookings = useMemo(() => confirmedBookings.filter((b) => bookingDateKey(b) === toISODateKey(today)), [confirmedBookings, today]);

  const activityList = useMemo(() => {
    return confirmedBookings
      .filter((b) => {
        const key = bookingDateKey(b);
        if (!key) return false;
        return key >= toISODateKey(today);
      })
      .slice()
      .sort((a, b) => {
        const da = parseBookingDateTime(a)?.getTime() ?? 0;
        const db = parseBookingDateTime(b)?.getTime() ?? 0;
        return da - db;
      })
      .slice(0, 3);
  }, [confirmedBookings, today]);

  const upcomingAppointments = useMemo(() => {
    const toKey = (d: Date) => toISODateKey(d);
    const maxKey = toKey(addDays(today, 6));

    return confirmedBookings
      .filter((b) => {
        const key = bookingDateKey(b);
        if (!key) return false;
        const minKey = toKey(today);
        return key >= minKey && key <= maxKey;
      })
      .slice()
      .sort((a, b) => {
        const da = parseBookingDateTime(a)?.getTime() ?? 0;
        const db = parseBookingDateTime(b)?.getTime() ?? 0;
        return da - db;
      })
      .slice(0, 5);
  }, [confirmedBookings, today]);

  const nowMonth = useMemo(() => monthKey(today), [today]);
  const prevMonth = useMemo(() => monthKey(addDays(today, -30)), [today]);

  const topServices = useMemo(() => {
    const rows = businessServices.map((s) => ({ service: s, thisMonth: 0, lastMonth: 0 }));

    const index = new Map<string, number>();
    rows.forEach((r, i) => index.set(r.service.id, i));

    for (const b of confirmedBookings) {
      const key = bookingDateKey(b);
      if (!key) continue;

      const dt = parseBookingDateTime(b);
      if (!dt) continue;

      const mk = monthKey(dt);
      const idx = index.get(b.serviceId);
      if (idx === undefined) continue;

      if (mk === nowMonth) rows[idx].thisMonth += 1;
      if (mk === prevMonth) rows[idx].lastMonth += 1;
    }

    return rows;
  }, [businessServices, confirmedBookings, nowMonth, prevMonth]);

  const thisMonthRevenue = useMemo(() => {
    let sum = 0;

    for (const b of confirmedBookings) {
      const dt = parseBookingDateTime(b);
      if (!dt) continue;
      if (monthKey(dt) !== nowMonth) continue;

      const svc = serviceById.get(b.serviceId);
      const price = typeof svc?.price === 'number' ? svc.price : Number(svc?.price ?? 0);
      sum += Number.isFinite(price) ? price : 0;
    }

    return sum;
  }, [confirmedBookings, nowMonth, serviceById]);

  return (
    <div className="min-h-screen bg-slate-950 text-white px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-black leading-tight">{currentBusiness?.name || 'Таны бизнес'}</h1>
            <p className="mt-2 text-slate-400">Үйлчилгээ ба захиалгаа удирдах бизнесийн самбар</p>
          </div>

          <button
            onClick={() => navigate('/business/services')}
            className="rounded-full border border-slate-700/60 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-emerald-400 hover:bg-slate-800/60 hover:text-emerald-100"
          >
            Үйлчилгээ удирдах
          </button>
        </div>

        {bookingsLoading ? (
          <div className="rounded-2xl border border-slate-800/90 bg-slate-950/85 p-6 text-slate-300">Захиалгын мэдээлэл ачаалж байна...</div>
        ) : null}

        {/* Row 1 */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-800/90 bg-slate-950/85 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold">Сүүлийн борлуулалт</h2>
                <p className="mt-1 text-slate-400">Сүүлийн 7 хоног</p>
              </div>
              <button className="rounded-full border border-slate-700/60 px-3 py-1 text-sm text-slate-200 hover:bg-slate-800/60 transition">⋮</button>
            </div>

            <div className="mt-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-4xl font-black">₮{revenueByDay.reduce((a, b) => a + b, 0).toLocaleString()}</p>
                <p className="mt-1 text-slate-400 text-sm">Захиалга: {confirmedBookings.length}</p>
              </div>
            </div>

            <div className="mt-3">
              <LineChart values={revenueByDay} />
            </div>

            <div className="mt-2 flex items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-emerald-500" /> Орлого
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-slate-950/85 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold">Ирэх захиалгууд</h2>
                <p className="mt-1 text-slate-400">Дараагийн 7 хоног</p>
              </div>
              <button className="rounded-full border border-slate-700/60 px-3 py-1 text-sm text-slate-200 hover:bg-slate-800/60 transition">⋮</button>
            </div>

            <div className="mt-8 w-60 mx-auto">
              <BarChart values={upcomingCountsByDay} />
            </div>

            {upcomingAppointments.length === 0 ? (
              <div className="mt-6 text-center">
                <p className="text-2xl font-black">Таны хуваарь хоосон байна</p>
                <p className="mt-1 text-slate-400 text-sm">Захиалга нэмснээр энд харагдана.</p>
              </div>
            ) : (
              <div className="mt-6">
                <div className="space-y-3">
                  {upcomingAppointments.map((b) => {
                    const dt = parseBookingDateTime(b);
                    const key = dt ? toISODateKey(dt) : bookingDateKey(b);
                    const svc = serviceById.get(b.serviceId);
                    return (
                      <div
                        key={b.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/70 p-3 bg-slate-900/40"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{svc?.name || svc?.title || 'Үйлчилгээ'}</p>
                          <p className="text-sm text-slate-400 truncate">
                            {key} {dt ? `• ${formatMinutes(dt)}` : ''}
                          </p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusPillClass(b.status)}`}>{statusToMn(b.status)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Row 2 */}
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-800/90 bg-slate-950/85 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Захиалгын үйл ажиллагаа</h2>
              <button className="rounded-full border border-slate-700/60 px-3 py-1 text-sm text-slate-200 hover:bg-slate-800/60 transition">Бүгдийг харах</button>
            </div>

            <div className="mt-5 divide-y divide-slate-800/70">
              {activityList.length === 0 ? (
                <div className="py-10 text-center text-slate-500">Одоогоор үйл ажиллагаа алга.</div>
              ) : (
                activityList.map((b) => {
                  const dt = parseBookingDateTime(b);
                  const svc = serviceById.get(b.serviceId);
                  return (
                    <div key={b.id} className="flex items-start justify-between gap-3 py-4">
                      <div className="min-w-0">
                        <p className="text-sm text-slate-400">
                          {dt
                            ? `${dt.getDate().toString().padStart(2, '0')} ${dt.toLocaleString('mn-MN', { month: 'short' })}`
                            : bookingDateKey(b)}
                          {dt ? ` • ${formatMinutes(dt)}` : ''}
                        </p>
                        <p className="mt-1 text-lg font-bold truncate">{svc?.name || svc?.title || 'Үйлчилгээ'}</p>
                        <p className="mt-1 text-sm text-slate-400 truncate">Үйлчлүүлэгч: {b.userId || 'Хэрэглэгч'}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusPillClass(b.status)}`}>
                        {b.status === 'confirmed' ? 'Захиалсан' : statusToMn(b.status)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-slate-950/85 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Өнөөдрийн дараагийн захиалгууд</h2>
              <button
                onClick={() => navigate('/business/bookings')}
                className="rounded-full border border-slate-700/60 bg-slate-900/70 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-800/60"
              >
                Захиалга
              </button>
            </div>

            <div className="mt-10 flex flex-col items-center text-center">
              {todaysBookings.length === 0 ? (
                <>
                  <CalendarDays className="h-14 w-14 text-slate-200" />
                  <p className="mt-2 text-2xl font-black">Өнөөдөр захиалга байхгүй</p>
                  <p className="mt-1 text-slate-400 text-sm">Календар руу орж захиалга нэмээрэй.</p>
                </>
              ) : (
                <div className="w-full space-y-3">
                  {todaysBookings.slice(0, 3).map((b) => {
                    const dt = parseBookingDateTime(b);
                    const svc = serviceById.get(b.serviceId);
                    return (
                      <div
                        key={b.id}
                        className="rounded-xl border border-slate-800/70 bg-slate-900/40 p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{svc?.name || svc?.title || 'Үйлчилгээ'}</p>
                          <p className="text-sm text-slate-400">{dt ? formatMinutes(dt) : ''}</p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusPillClass(b.status)}`}>{statusToMn(b.status)}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Row 3 */}
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-800/90 bg-slate-950/85 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <h2 className="text-2xl font-bold">Топ үйлчилгээ</h2>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="text-left text-sm font-bold">
                    <th className="py-3 pr-3 border-b border-slate-800/70">Үйлчилгээ</th>
                    <th className="py-3 pr-3 border-b border-slate-800/70 text-right">Энэ сар</th>
                    <th className="py-3 pr-3 border-b border-slate-800/70 text-right">Өнгөрсөн сар</th>
                  </tr>
                </thead>
                <tbody>
                  {topServices.map((r) => (
                    <tr key={r.service.id} className="border-b border-slate-800/50">
                      <td className="py-3 pr-3 font-semibold">{r.service.name || r.service.title}</td>
                      <td className="py-3 pr-3 text-right">{r.thisMonth}</td>
                      <td className="py-3 pr-3 text-right">{r.lastMonth}</td>
                    </tr>
                  ))}
                  {topServices.length === 0 ? (
                    <tr>
                      <td className="py-6 text-center text-slate-500" colSpan={3}>
                        Одоогоор өгөгдөл алга.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-slate-950/85 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <h2 className="text-2xl font-bold">Топ багийн гишүүн</h2>

            <div className="mt-10 flex flex-col items-center text-center">
              {thisMonthRevenue <= 0 ? (
                <>
                  <TrendingUp className="h-14 w-14 text-slate-200" />
                  <p className="mt-2 text-2xl font-black">Энэ сард борлуулалт байхгүй</p>
                  <p className="mt-1 text-slate-400 text-sm">Захиалга хийснээр энд мэдээлэл гарна.</p>
                </>
              ) : (
                <>
                  <TrendingUp className="h-14 w-14 text-slate-200" />
                  <p className="mt-2 text-2xl font-black">Таны идэвхтэй ажил явагдаж байна</p>
                  <p className="mt-1 text-slate-400 text-sm">Дараагийн хувилбар дээр багийн гишүүдийн нарийвчилсан статистик нэмэгдэнэ.</p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
