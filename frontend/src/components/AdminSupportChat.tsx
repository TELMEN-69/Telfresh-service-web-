import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MessageCircle,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { supportRequestApi } from '../services/api';
import { SupportRequest, SupportRequestCategory, SupportRequestPriority, SupportRequestStatus } from '../types';
import { useAppContext } from '../context/AppContext';

const POLL_INTERVAL_MS = 7000;
const MAX_POLL_DURATION_MS = 900000;
const MAX_MESSAGE_LENGTH = 1000;
const MIN_MESSAGE_LENGTH = 1;

type StatusTone = 'amber' | 'blue' | 'emerald' | 'slate' | 'rose';

type TicketMeta = {
  label: string;
  tone: StatusTone;
  hint: string;
};

type CategoryOption = {
  value: SupportRequestCategory;
  label: string;
  description: string;
};

type PriorityOption = {
  value: SupportRequestPriority;
  label: string;
  hint: string;
};

const CATEGORY_OPTIONS: CategoryOption[] = [
  { value: 'general', label: 'Ерөнхий', description: 'Ерөнхий асуулт, санал, лавлагаа' },
  { value: 'booking', label: 'Захиалга', description: 'Захиалга, цуцлалт, цаг өөрчлөлт' },
  { value: 'business', label: 'Бизнес', description: 'Бизнесийн хуудас, тохиргоо, бүртгэл' },
  { value: 'payment', label: 'Төлбөр', description: 'Төлбөр, буцаалт, нэхэмжлэл' },
  { value: 'technical', label: 'Техник', description: 'Алдаа, эвдрэл, нэвтрэх асуудал' },
  { value: 'advertisement', label: 'Зар сурталчилгаа', description: 'Зарын зөвшөөрөл, идэвхжил' },
  { value: 'other', label: 'Бусад', description: 'Дээрх ангилалд хамаарахгүй' },
];

const PRIORITY_OPTIONS: PriorityOption[] = [
  { value: 'low', label: 'Бага', hint: 'Дараалалд' },
  { value: 'normal', label: 'Ердийн', hint: 'Стандарт' },
  { value: 'high', label: 'Өндөр', hint: 'Яаралтай' },
];

const STATUS_META: Record<SupportRequestStatus, TicketMeta> = {
  open: { label: 'Нээлттэй', tone: 'blue', hint: 'Хүлээгдэж байна' },
  pending: { label: 'Хүлээгдэж байна', tone: 'amber', hint: 'Админ шалгаж байна' },
  answered: { label: 'Хариу ирсэн', tone: 'emerald', hint: 'Хариу бэлэн' },
  resolved: { label: 'Шийдвэрлэгдсэн', tone: 'emerald', hint: 'Хаагдсан' },
  closed: { label: 'Хаагдсан', tone: 'slate', hint: 'Дууссан' },
  approved: { label: 'Зөвшөөрөгдсөн', tone: 'emerald', hint: 'Эрх шинэчлэгдсэн' },
  rejected: { label: 'Татгалзсан', tone: 'rose', hint: 'Дахин оролдох боломжтой' },
};

function toText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function formatTime(value?: string | Date | null): string {
  if (!value) return '—';

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleString('mn-MN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getShortId(id: string): string {
  return id.replace(/[^a-z0-9]/gi, '').slice(0, 6).toUpperCase() || '000000';
}

function getCategoryLabel(value: SupportRequestCategory): string {
  return CATEGORY_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

function getPriorityLabel(value: SupportRequestPriority): string {
  return PRIORITY_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

function StatusBadge({ status }: { status: SupportRequestStatus }) {
  const meta = STATUS_META[status];
  const toneClasses: Record<StatusTone, string> = {
    amber: 'border-amber-400/25 bg-amber-400/10 text-amber-100',
    blue: 'border-sky-400/25 bg-sky-400/10 text-sky-100',
    emerald: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-100',
    slate: 'border-slate-700/80 bg-slate-800/70 text-slate-300',
    rose: 'border-rose-400/25 bg-rose-400/10 text-rose-100',
  };

  return (
    <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${toneClasses[meta.tone]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {meta.label}
    </div>
  );
}

function RequestSkeleton() {
  return (
    <div className="space-y-3">
      {[...Array(3)].map((_, index) => (
        <div key={index} className="rounded-3xl border border-slate-800/80 bg-slate-950/70 p-4">
          <div className="h-5 w-40 animate-pulse rounded-full bg-slate-800/80" />
          <div className="mt-3 h-4 w-3/4 animate-pulse rounded-full bg-slate-800/70" />
          <div className="mt-3 h-16 w-full animate-pulse rounded-2xl bg-slate-800/60" />
        </div>
      ))}
    </div>
  );
}

function TicketCard({
  request,
  selected,
  onSelect,
  onMarkRead,
}: {
  request: SupportRequest;
  selected: boolean;
  onSelect: () => void;
  onMarkRead: () => void;
}) {
  const unread = !request.isReadByUser;

  return (
    <button
      type="button"
      onClick={() => {
        onSelect();
        if (unread) onMarkRead();
      }}
      className={[
        'w-full rounded-[1.75rem] border p-4 text-left transition',
        selected
          ? 'border-emerald-400/30 bg-emerald-500/10 shadow-[0_18px_40px_rgba(16,185,129,0.08)]'
          : 'border-slate-800/80 bg-slate-950/70 hover:border-slate-700 hover:bg-slate-900/70',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-semibold text-white">Хүсэлт #{getShortId(request.id)}</p>
            {unread ? <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" aria-label="Unread" /> : null}
          </div>
          <p className="mt-1 truncate text-xs text-slate-500">{formatTime(request.createdAt)}</p>
        </div>

        <StatusBadge status={request.status} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-full border border-slate-700 bg-slate-900/60 px-2.5 py-1 text-[11px] text-slate-300">
          {getCategoryLabel(request.category)}
        </span>
        <span className="rounded-full border border-slate-700 bg-slate-900/60 px-2.5 py-1 text-[11px] text-slate-300">
          {getPriorityLabel(request.priority)}
        </span>
      </div>

      <p className="mt-4 line-clamp-3 text-sm leading-6 text-slate-400">
        {toText(request.message) || 'Агуулга байхгүй'}
      </p>
    </button>
  );
}

function RequestComposer({
  message,
  setMessage,
  category,
  setCategory,
  priority,
  setPriority,
  loading,
  onSubmit,
}: {
  message: string;
  setMessage: (value: string) => void;
  category: SupportRequestCategory;
  setCategory: (value: SupportRequestCategory) => void;
  priority: SupportRequestPriority;
  setPriority: (value: SupportRequestPriority) => void;
  loading: boolean;
  onSubmit: () => void;
}) {
  return (
    <div className="flex h-full flex-col rounded-3xl border border-slate-800/80 bg-slate-900/70 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <label className="block text-sm font-semibold text-slate-200">Шинэ хүсэлт</label>
          <p className="mt-1 text-sm text-slate-400">Асуудлаа тодорхой бичээрэй.</p>
        </div>

        <div className="hidden rounded-full border border-slate-700/80 bg-slate-950/60 px-3 py-1 text-xs font-semibold text-slate-300 sm:inline-flex">
          {getCategoryLabel(category)}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            Ангилал
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as SupportRequestCategory)}
            className="h-12 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 text-sm text-white outline-none focus:border-emerald-400"
          >
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            Түвшин
          </label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as SupportRequestPriority)}
            className="h-12 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 text-sm text-white outline-none focus:border-emerald-400"
          >
            {PRIORITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value.slice(0, MAX_MESSAGE_LENGTH))}
        disabled={loading}
        className="mt-4 min-h-[150px] w-full resize-y rounded-3xl border border-slate-700/80 bg-slate-950/80 px-4 py-4 text-sm leading-6 text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-400/15 disabled:cursor-not-allowed disabled:opacity-70"
        placeholder="Асуух зүйлээ тодорхой бичнэ үү..."
      />

      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-slate-400">
        <p>
          {message.trim().length} / {MAX_MESSAGE_LENGTH}
        </p>
        <p className="text-right">Админд очсон хүсэлтүүд хариу ирэх үед энд харагдана.</p>
      </div>

      <div className="mt-4 flex flex-1 flex-col justify-end">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-slate-400">
            {loading ? 'Илгээж байна...' : 'Илгээхийн өмнө асуудлаа дэлгэрэнгүй бичнэ үү.'}
          </p>

          <button
            type="button"
            onClick={onSubmit}
            disabled={loading || message.trim().length < MIN_MESSAGE_LENGTH}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {loading ? 'Илгээж байна...' : 'Илгээх'}
          </button>
        </div>
      </div>
    </div>
  );
}

function TicketHistory({
  historyLoading,
  tickets,
  polling,
  selectedId,
  onSelectTicket,
  onMarkRead,
}: {
  historyLoading: boolean;
  tickets: SupportRequest[];
  polling: boolean;
  selectedId: string | null;
  onSelectTicket: (request: SupportRequest) => void;
  onMarkRead: (request: SupportRequest) => void;
}) {
  return (
    <div className="flex h-full flex-col rounded-3xl border border-slate-800/80 bg-slate-900/60 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h4 className="text-lg font-semibold text-white">Чатын түүх</h4>
          <p className="mt-1 text-sm text-slate-400">Өмнөх хүсэлт болон хариултууд</p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          {polling ? (
            <>
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Шинэчлэгдэж байна
            </>
          ) : (
            <>
              <span className="h-2 w-2 rounded-full bg-slate-500" />
              Бодит түүх
            </>
          )}
        </div>
      </div>

      <div className="mt-4 min-h-[320px] max-h-[480px] flex-1 space-y-4 overflow-y-auto pr-1">
        {historyLoading ? (
          <RequestSkeleton />
        ) : tickets.length === 0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-800/80 bg-slate-950/50 px-6 py-10 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
              <MessageCircle className="h-7 w-7" />
            </div>
            <h5 className="text-lg font-semibold text-white">Одоогоор илгээсэн хүсэлт алга.</h5>
            <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
              Асуудлаа бичээд админ руу илгээнэ үү. Хариу ирмэгц энэ хэсэгт харагдана.
            </p>
          </div>
        ) : (
          tickets.map((ticket) => (
            <div key={ticket.id}>
              <TicketCard
                request={ticket}
                selected={ticket.id === selectedId}
                onSelect={() => onSelectTicket(ticket)}
                onMarkRead={() => onMarkRead(ticket)}
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function TicketDetail({ request }: { request: SupportRequest | null }) {
  if (!request) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-800/80 bg-slate-950/50 px-6 py-10 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
          <MessageCircle className="h-7 w-7" />
        </div>
        <h5 className="text-lg font-semibold text-white">Дэлгэрэнгүй харах хүсэлт сонгоно уу.</h5>
        <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
          Зүүн талын түүхээс хүсэлт сонгоход дэлгэрэнгүй энд харагдана.
        </p>
      </div>
    );
  }

  const hasReply = toText(request.adminReply).length > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Дэлгэрэнгүй</p>
          <h3 className="mt-3 text-2xl font-semibold tracking-tight text-white">{request.userName}</h3>
          <p className="mt-2 text-sm text-slate-400">{request.userEmail}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
              request.status === 'open'
                ? 'border-sky-400/25 bg-sky-400/10 text-sky-100'
                : request.status === 'pending'
                  ? 'border-amber-400/25 bg-amber-400/10 text-amber-100'
                  : request.status === 'closed'
                    ? 'border-slate-700/80 bg-slate-800/70 text-slate-300'
                    : request.status === 'rejected'
                      ? 'border-rose-400/25 bg-rose-400/10 text-rose-100'
                      : 'border-emerald-400/25 bg-emerald-400/10 text-emerald-100'
            }`}
          >
            {STATUS_META[request.status].label}
          </span>
          <span className="inline-flex rounded-full border border-slate-700 bg-slate-900/60 px-3 py-1 text-xs text-slate-300">
            {request.userRole}
          </span>
          <span className="inline-flex rounded-full border border-slate-700 bg-slate-900/60 px-3 py-1 text-xs text-slate-300">
            {getCategoryLabel(request.category)}
          </span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Created</p>
          <p className="mt-2 text-sm font-semibold text-white">{formatTime(request.createdAt)}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Read by admin</p>
          <p className="mt-2 text-sm font-semibold text-white">{request.isReadByAdmin ? 'Тийм' : 'Үгүй'}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Read by user</p>
          <p className="mt-2 text-sm font-semibold text-white">{request.isReadByUser ? 'Тийм' : 'Үгүй'}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Priority</p>
          <p className="mt-2 text-sm font-semibold text-white">{getPriorityLabel(request.priority)}</p>
        </div>
      </div>

      <div className="rounded-[1.75rem] border border-slate-800 bg-slate-950/60 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Ирсэн мессеж</p>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-200">{request.message}</p>
      </div>

      <div className="rounded-[1.75rem] border border-slate-800 bg-slate-950/60 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Админы хариу</p>
        <p className="mt-3 text-sm leading-6 text-slate-400">Хариу бичээд хүсэлтийн төлөвийг шинэчилнэ үү.</p>

        {hasReply ? (
          <div className="mt-4 rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-emerald-200">Өмнөх хариу</p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-emerald-50">
              {request.adminReply}
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-800/80 bg-slate-900/50 p-4 text-sm text-slate-400">
            Одоогоор хариу байхгүй байна.
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminSupportChat() {
  const navigate = useNavigate();
  const { user } = useAppContext();

  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<SupportRequestCategory>('general');
  const [priority, setPriority] = useState<SupportRequestPriority>('normal');
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);

  const selectedRequest = useMemo(
    () => requests.find((item) => item.id === selectedId) ?? null,
    [requests, selectedId]
  );

  const loadHistory = useCallback(async (): Promise<SupportRequest[]> => {
    if (!user) return [];

    try {
      const data = await supportRequestApi.fetchMyRequests();
      const supportRequests = Array.isArray(data) ? data : [];

      setRequests(supportRequests);
      setSelectedId((current) => {
        if (current && supportRequests.some((item) => item.id === current)) return current;
        return supportRequests[0]?.id ?? null;
      });

      const shouldPoll = supportRequests.some((item) => item.status === 'pending' && !item.isReadByUser);
      setPolling(shouldPoll);
      return supportRequests;
    } catch (e) {
      const messageText = e instanceof Error ? e.message : '';
      const isUnauthorized =
        messageText === 'Unauthorized' || messageText.toLowerCase().includes('unauthorized') || messageText.includes('401');

      setError(isUnauthorized ? 'Нэвтрэх шаардлагатай.' : 'Чатын мэдээлэл ачааллах үед алдаа гарлаа.');
      setRequests([]);
      setSelectedId(null);
      setPolling(false);
      return [];
    } finally {
      setHistoryLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setRequests([]);
      setSelectedId(null);
      setHistoryLoading(false);
      setPolling(false);
      return;
    }

    setHistoryLoading(true);
    setError('');
    void loadHistory();
  }, [loadHistory, user]);

  useEffect(() => {
    if (!user || !polling) return;

    let mounted = true;
    const startedAt = Date.now();
    let intervalId: number | undefined;

    const refresh = async () => {
      try {
        const latest = await supportRequestApi.fetchMyRequests();
        if (!mounted) return;

        const supportRequests = Array.isArray(latest) ? latest : [];
        setRequests(supportRequests);

        if (!supportRequests.some((item) => item.status === 'pending' && !item.isReadByUser) || Date.now() - startedAt >= MAX_POLL_DURATION_MS) {
          setPolling(false);
          if (intervalId !== undefined) window.clearInterval(intervalId);
        }
      } catch {
        // keep polling on transient errors
      }
    };

    intervalId = window.setInterval(() => void refresh(), POLL_INTERVAL_MS);
    void refresh();

    return () => {
      mounted = false;
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [polling, user]);

  const supportTickets = useMemo(() => {
    return [...requests].sort((left, right) => {
      const leftTime = new Date(left.createdAt ?? 0).getTime();
      const rightTime = new Date(right.createdAt ?? 0).getTime();
      return rightTime - leftTime;
    });
  }, [requests]);

  const latestTicket = supportTickets[0] ?? null;

  const handleSubmit = async () => {
    setError('');
    setSuccess('');

    if (!user) {
      setError('Нэвтрэх шаардлагатай.');
      return;
    }

    const trimmed = message.trim();

    if (trimmed.length < MIN_MESSAGE_LENGTH) {
      setError('Хүсэлтээ илүү дэлгэрэнгүй бичнэ үү.');
      return;
    }

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setError(`Мессеж ${MAX_MESSAGE_LENGTH} тэмдэгтээс хэтэрч болохгүй.`);
      return;
    }

    try {
      setLoading(true);

      const created = await supportRequestApi.submitRequest({
        category,
        message: trimmed,
        priority,
      });

      setMessage('');
      setSuccess('Хүсэлт амжилттай илгээгдлээ.');
      setRequests((prev) => [created, ...prev]);
      setSelectedId(created.id);
      setPolling(true);
      window.dispatchEvent(new Event('telfresh_notifications_updated'));
    } catch (e) {
      const messageText = e instanceof Error ? e.message : '';
      const isUnauthorized =
        messageText === 'Unauthorized' || messageText.toLowerCase().includes('unauthorized') || messageText.includes('401');

      setError(isUnauthorized ? 'Нэвтрэх шаардлагатай.' : 'Хүсэлт илгээх үед алдаа гарлаа.');
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = async () => {
    setError('');
    setHistoryLoading(true);
    await loadHistory();
  };

  const handleMarkRead = async (request: SupportRequest) => {
    if (request.isReadByUser) return;

    try {
      const updated = await supportRequestApi.markMyRequestRead(request.id);
      setRequests((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      window.dispatchEvent(new Event('telfresh_notifications_updated'));
    } catch {
      // ignore
    }
  };

  const subtitle =
    user?.role === 'businessman'
      ? 'Үйлчилгээний газар, захиалга, зар сурталчилгаа болон тохиргоотой холбоотой хүсэлт илгээнэ үү.'
      : 'Асуудал, хүсэлт, санал хүсэлтээ илгээж админы хариуг хүлээн авах боломжтой.';

  return (
    <section className="w-full rounded-[2rem] border border-slate-800/80 bg-slate-950/80 p-6 shadow-[0_18px_50px_rgba(2,6,23,0.4)] backdrop-blur-xl sm:p-8">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
          <MessageCircle className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xl font-semibold tracking-tight text-white">Админтай холбогдох</h3>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-100">
              <Sparkles className="h-3 w-3" />
              Тусламж төв
            </span>
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-400">{subtitle}</p>
        </div>
      </div>

      {!user ? (
        <div className="mt-6 rounded-3xl border border-slate-800/80 bg-slate-900/70 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 text-emerald-300" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">Дэмжлэгийн хүсэлт илгээхийн тулд нэвтэрнэ үү.</p>
              <p className="mt-1 text-sm leading-6 text-slate-400">
                Нэвтэрсний дараа хүсэлтээ илгээж, түүхээ эндээс хянах боломжтой.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/login')}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            Нэвтрэх
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(360px,0.9fr)_minmax(420px,1.1fr)] lg:items-stretch">
          <RequestComposer
            message={message}
            setMessage={setMessage}
            category={category}
            setCategory={setCategory}
            priority={priority}
            setPriority={setPriority}
            loading={loading}
            onSubmit={() => void handleSubmit()}
          />

          <div className="space-y-6">
            <TicketHistory
              historyLoading={historyLoading}
              tickets={supportTickets}
              polling={polling}
              selectedId={selectedId}
              onSelectTicket={(request) => setSelectedId(request.id)}
              onMarkRead={handleMarkRead}
            />

            <div className="rounded-3xl border border-slate-800/80 bg-slate-900/60 p-5 sm:p-6">
              <TicketDetail request={selectedRequest} />
            </div>
          </div>
        </div>
      )}

      {error ? (
        <div className="mt-5 rounded-3xl border border-rose-400/20 bg-rose-500/10 p-4 text-sm text-rose-100">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Асуудал гарлаа.</p>
              <p className="mt-1 leading-6 text-rose-100/80">{error}</p>
              <button
                type="button"
                onClick={() => void handleRetry()}
                className="mt-3 inline-flex items-center gap-2 rounded-full border border-rose-400/25 bg-rose-400/10 px-4 py-2 text-sm font-semibold text-rose-100 transition hover:bg-rose-400/15"
              >
                <RefreshCw className="h-4 w-4" />
                Дахин оролдох
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {success ? (
        <div className="mt-5 rounded-3xl border border-emerald-400/20 bg-emerald-500/10 p-4 text-sm text-emerald-100">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="leading-6">{success}</p>
          </div>
        </div>
      ) : null}

      {latestTicket ? (
        <div className="mt-5 rounded-3xl border border-slate-800/80 bg-slate-900/60 p-4 text-sm text-slate-300">
          Сүүлд илгээсэн хүсэлт #{getShortId(latestTicket.id)} — {STATUS_META[latestTicket.status].label}
        </div>
      ) : null}
    </section>
  );
}
