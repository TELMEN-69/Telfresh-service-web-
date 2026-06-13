import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, MessageSquareText } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { supportRequestApi } from '../services/api';
import { SupportRequest, SupportRequestStatus } from '../types';

const STATUS_LABELS: Record<SupportRequestStatus, string> = {
  open: 'Нээлттэй',
  pending: 'Хүлээгдэж байна',
  answered: 'Хариу ирсэн',
  resolved: 'Шийдвэрлэгдсэн',
  closed: 'Хаагдсан',
  approved: 'Зөвшөөрөгдсөн',
  rejected: 'Татгалзсан',
};

export default function UserAdminRequestsPanel() {
  const navigate = useNavigate();
  const { user } = useAppContext();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [requiresLogin, setRequiresLogin] = useState(false);
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    let mounted = true;
    let intervalId: number | undefined;

    const load = async () => {
      setLoading(true);
      setError('');
      setRequiresLogin(false);

      try {
        const data = await supportRequestApi.fetchMyRequests();
        if (!mounted) return;
        setRequests(Array.isArray(data) ? data : []);
      } catch (e: unknown) {
        if (!mounted) return;

        const raw = e instanceof Error ? e.message : '';
        const lower = raw.toLowerCase();
        const isUnauthorized =
          raw === 'Unauthorized' || lower.includes('unauthorized') || lower.includes('401');

        if (isUnauthorized) {
          setRequiresLogin(true);
          setError('');
          if (intervalId !== undefined) window.clearInterval(intervalId);
        } else {
          setError(raw || 'Хүсэлтүүдийг ачаалах боломжгүй байна.');
        }
      } finally {
        if (!mounted) return;
        setLoading(false);
      }
    };

    void load();
    intervalId = window.setInterval(() => void load(), 8000);

    return () => {
      mounted = false;
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [user]);

  const toggle = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const businessRequests = useMemo(
    () => requests.filter((request) => request.requestType === 'business_upgrade'),
    [requests]
  );

  return (
    <div className="mt-6 rounded-[1.75rem] border border-slate-700 bg-slate-950/40 p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold text-white">Бизнес хүсэлтүүд</h3>
          <p className="mt-2 text-sm text-slate-400">
            Хүсэлт илгээсний дараа админы хариуг энд харуулна.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="mt-6 flex items-center gap-3 text-slate-400">
          <span>Ачаалж байна...</span>
        </div>
      ) : !user || requiresLogin ? (
        <div className="mt-6 rounded-3xl border border-slate-700 bg-slate-900/30 p-5">
          <p className="text-sm text-slate-300">Админы хариуг харахын тулд нэвтэрнэ үү.</p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="mt-4 inline-flex items-center justify-center rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
          >
            Нэвтрэх
          </button>
        </div>
      ) : error ? (
        <p className="mt-6 rounded-3xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>
      ) : businessRequests.length === 0 ? (
        <p className="mt-6 text-sm text-slate-400">Одоогоор ямар ч хүсэлт байхгүй байна.</p>
      ) : (
        <div className="mt-5 space-y-4">
          {businessRequests.map((req) => {
            const localizedStatus = STATUS_LABELS[req.status] ?? req.status;
            const hasReply = typeof req.adminReply === 'string' && req.adminReply.trim().length > 0;

            return (
              <div key={req.id} className="rounded-3xl border border-slate-800/70 bg-slate-900/30 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-white font-semibold">{req.subject || 'Бизнес хүсэлт'}</span>
                      <span className="text-xs px-2 py-1 rounded-full bg-slate-800/70 text-slate-200">
                        {localizedStatus}
                      </span>
                    </div>
                    <div className="text-sm text-slate-400 line-clamp-2">{req.message}</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggle(req.id)}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/50 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800/60"
                  >
                    <span>Дэлгэрэнгүй</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${openId === req.id ? 'rotate-180' : ''}`}
                    />
                  </button>
                </div>

                {openId === req.id && (
                  <div className="mt-4 rounded-[1.5rem] border border-slate-800/70 bg-slate-950/40 p-4">
                    <div className="flex items-center gap-3">
                      <MessageSquareText className="h-5 w-5 text-emerald-300" />
                      <p className="text-sm font-semibold text-white">Мессеж</p>
                    </div>

                    <div className="mt-2 space-y-2 text-sm text-slate-200">
                      <p className="whitespace-pre-wrap">{req.message}</p>

                      {req.businessName ? (
                        <p>
                          <span className="text-slate-400">Бизнесийн нэр:</span> {req.businessName}
                        </p>
                      ) : null}
                      {req.businessCategory ? (
                        <p>
                          <span className="text-slate-400">Үйл ажиллагааны төрөл:</span> {req.businessCategory}
                        </p>
                      ) : null}
                      {req.suggestedCategory ? (
                        <p>
                          <span className="text-slate-400">Санал болгосон ангилал:</span> {req.suggestedCategory}
                        </p>
                      ) : null}
                      {req.phone ? (
                        <p>
                          <span className="text-slate-400">Утас:</span> {req.phone}
                        </p>
                      ) : null}
                      {req.businessEmail ? (
                        <p>
                          <span className="text-slate-400">Имэйл:</span> {req.businessEmail}
                        </p>
                      ) : null}
                      {req.address ? (
                        <p>
                          <span className="text-slate-400">Хаяг:</span> {req.address}
                        </p>
                      ) : null}
                      {req.description ? (
                        <p className="whitespace-pre-wrap">
                          <span className="text-slate-400">Тайлбар:</span> {req.description}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-4">
                      <p className="text-sm font-semibold text-slate-300">Админы хариу</p>
                      {req.status === 'pending' && !hasReply ? (
                        <p className="mt-2 text-sm text-slate-400">Одоогоор хариу ирээгүй байна.</p>
                      ) : (
                        <p className="mt-2 whitespace-pre-wrap text-slate-200">
                          {req.adminReply ? req.adminReply : '—'}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
