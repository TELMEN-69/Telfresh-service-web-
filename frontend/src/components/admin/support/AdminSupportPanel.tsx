import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { supportRequestApi } from '../../../services/api';
import {
  SupportRequest,
  SupportRequestCategory,
  SupportRequestStatus,
  SupportRequestUserRole,
} from '../../../types';

type FilterState = {
  search: string;
  status: SupportRequestStatus | 'all';
  role: SupportRequestUserRole | 'all';
  category: SupportRequestCategory | 'all';
  unreadOnly: boolean;
};

type RequestTone = 'emerald' | 'amber' | 'blue' | 'slate' | 'rose';

const DEFAULT_FILTERS: FilterState = {
  search: '',
  status: 'all',
  role: 'all',
  category: 'all',
  unreadOnly: false,
};

const STATUS_LABELS: Record<SupportRequestStatus, string> = {
  open: 'Нээлттэй',
  pending: 'Хүлээгдэж байна',
  answered: 'Хариу ирсэн',
  resolved: 'Шийдвэрлэгдсэн',
  closed: 'Хаагдсан',
  approved: 'Зөвшөөрөгдсөн',
  rejected: 'Татгалзсан',
};

const ROLE_LABELS: Record<SupportRequestUserRole, string> = {
  user: 'Хэрэглэгч',
  businessman: 'Бизнес эрхлэгч',
  admin: 'Админ',
};

const CATEGORY_LABELS: Record<SupportRequestCategory, string> = {
  general: 'Ерөнхий',
  booking: 'Захиалга',
  business: 'Бизнес',
  payment: 'Төлбөр',
  technical: 'Техникийн асуудал',
  advertisement: 'Зар сурталчилгаа',
  other: 'Бусад',
};

const STATUS_TONES: Record<SupportRequestStatus, RequestTone> = {
  open: 'blue',
  pending: 'amber',
  answered: 'emerald',
  resolved: 'emerald',
  closed: 'slate',
  approved: 'emerald',
  rejected: 'rose',
};

const REQUEST_TYPE_LABELS: Record<SupportRequest['requestType'], string> = {
  support: 'Ерөнхий хүсэлт',
  business_upgrade: 'Бизнес эрхлэгч болох хүсэлт',
};

function toText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function formatDate(value?: string | Date | null): string {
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

function toneClasses(tone: RequestTone): string {
  switch (tone) {
    case 'emerald':
      return 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200';
    case 'amber':
      return 'border-amber-400/25 bg-amber-500/10 text-amber-200';
    case 'blue':
      return 'border-sky-400/25 bg-sky-500/10 text-sky-200';
    case 'rose':
      return 'border-rose-400/25 bg-rose-500/10 text-rose-200';
    default:
      return 'border-slate-700 bg-slate-900/80 text-slate-300';
  }
}

function buildPreview(message: string): string {
  const text = toText(message);
  if (!text) return 'Агуулга байхгүй';
  return text.length > 120 ? `${text.slice(0, 120)}…` : text;
}

function matchesSupportRequestSearch(request: SupportRequest, search: string): boolean {
  const query = search.trim().toLowerCase();
  if (!query) return true;

  return [
    request.userName,
    request.userEmail,
    request.message,
    request.adminReply ?? '',
    request.subject ?? '',
    request.businessName ?? '',
    request.businessCategory ?? '',
    request.address ?? '',
  ].some((value) => toText(value).toLowerCase().includes(query));
}

function SummaryCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-slate-800/90 bg-slate-950/85 p-5 shadow-[0_18px_50px_rgba(2,6,23,0.22)]">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-500/10 text-emerald-300">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-white">{value}</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">{hint}</p>
        </div>
      </div>
    </div>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[2rem] border border-dashed border-slate-800/90 bg-slate-950/70 p-8 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl border border-emerald-400/20 bg-emerald-500/10 text-emerald-300">
        <MessageSquareText className="h-7 w-7" />
      </div>
      <h3 className="mt-5 text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">{description}</p>
    </div>
  );
}

function SupportRequestCard({
  request,
  selected,
  onClick,
}: {
  request: SupportRequest;
  selected: boolean;
  onClick: () => void;
}) {
  const statusTone = STATUS_TONES[request.status];
  const unread = !request.isReadByAdmin;

  return (
    <button
      type="button"
      onClick={onClick}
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
            <p className="truncate text-sm font-semibold text-white">{request.userName}</p>
            {unread ? (
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" aria-label="Unread" />
            ) : null}
          </div>
          <p className="mt-1 truncate text-xs text-slate-500">{request.userEmail}</p>
        </div>

        <div className="flex flex-col items-end gap-2">
          <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${toneClasses(statusTone)}`}>
            {STATUS_LABELS[request.status]}
          </span>
          <span className="inline-flex rounded-full border border-slate-700 bg-slate-900/60 px-2.5 py-1 text-[11px] font-semibold text-slate-300">
            {REQUEST_TYPE_LABELS[request.requestType]}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-full border border-slate-700 bg-slate-900/60 px-2.5 py-1 text-[11px] text-slate-300">
          {ROLE_LABELS[request.userRole]}
        </span>
        <span className="rounded-full border border-slate-700 bg-slate-900/60 px-2.5 py-1 text-[11px] text-slate-300">
          {CATEGORY_LABELS[request.category]}
        </span>
        <span className="rounded-full border border-slate-700 bg-slate-900/60 px-2.5 py-1 text-[11px] text-slate-300">
          {formatDate(request.createdAt)}
        </span>
      </div>

      <p className="mt-4 line-clamp-3 text-sm leading-6 text-slate-400">
        {buildPreview(request.message)}
      </p>
    </button>
  );
}

export default function AdminSupportPanel() {
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [replyDraft, setReplyDraft] = useState('');
  const [statusDraft, setStatusDraft] = useState<SupportRequestStatus>('answered');
  const [refreshing, setRefreshing] = useState(false);

  const visibleRequests = useMemo(() => {
    return requests.filter((request) => {
      if (filters.unreadOnly && request.isReadByAdmin) return false;
      if (filters.status !== 'all' && request.status !== filters.status) return false;
      if (filters.role !== 'all' && request.userRole !== filters.role) return false;
      if (filters.category !== 'all' && request.category !== filters.category) return false;
      if (!matchesSupportRequestSearch(request, filters.search)) return false;
      return true;
    });
  }, [filters, requests]);

  const selectedRequest = useMemo(
    () => visibleRequests.find((item) => item.id === selectedId) ?? null,
    [selectedId, visibleRequests]
  );

  const loadRequests = async () => {
    setLoading(true);
    setError('');

    try {
      const data = await supportRequestApi.fetchAdminRequests({
        status: filters.status,
        category: filters.category,
        role: filters.role,
        search: filters.search,
        unread: filters.unreadOnly,
      });

      const nextRequests = Array.isArray(data) ? data : [];
      setRequests(nextRequests);
      setSelectedId((current) => {
        if (current && nextRequests.some((item) => item.id === current)) return current;
        return nextRequests[0]?.id ?? null;
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      setError(message || 'Санал хүсэлтийн мэдээлэл ачааллах үед алдаа гарлаа.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  useEffect(() => {
    if (!selectedRequest) {
      setReplyDraft('');
      setStatusDraft('answered');
      return;
    }

    setReplyDraft(selectedRequest.adminReply ?? '');
    setStatusDraft(selectedRequest.status === 'open' ? 'answered' : selectedRequest.status);
  }, [selectedRequest]);

  useEffect(() => {
    if (visibleRequests.length === 0) {
      if (selectedId !== null) setSelectedId(null);
      return;
    }

    if (!selectedId || !visibleRequests.some((item) => item.id === selectedId)) {
      setSelectedId(visibleRequests[0].id);
    }
  }, [selectedId, visibleRequests]);

  const summary = useMemo(() => {
    return {
      total: requests.length,
      unread: requests.filter((item) => !item.isReadByAdmin).length,
      pending: requests.filter((item) => item.status === 'open' || item.status === 'pending').length,
      resolved: requests.filter((item) => item.status === 'resolved' || item.status === 'answered' || item.status === 'approved' || item.status === 'rejected').length,
    };
  }, [requests]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadRequests();
    setRefreshing(false);
  };

  const handleReply = async () => {
    if (!selectedRequest) return;

    const trimmed = replyDraft.trim();
    if (!trimmed) {
      setError('Хариу бичнэ үү.');
      return;
    }

    setSubmittingId(selectedRequest.id);
    setError('');
    setSuccess('');

    try {
      const updated = await supportRequestApi.replyToAdminRequest(selectedRequest.id, {
        reply: trimmed,
        status: statusDraft,
      });

      setRequests((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setSelectedId(updated.id);
      setSuccess('Хариу амжилттай илгээгдлээ.');
      window.dispatchEvent(new Event('telfresh_notifications_updated'));
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      setError(message || 'Хариу илгээх үед алдаа гарлаа.');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleApproveBusinessUpgrade = async () => {
    if (!selectedRequest) return;

    setSubmittingId(selectedRequest.id);
    setError('');
    setSuccess('');

    try {
      const updated = await supportRequestApi.approveBusinessUpgradeRequest(
        selectedRequest.id,
        replyDraft.trim() || undefined
      );

      setRequests((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setSelectedId(updated.id);
      setSuccess('Бизнес эрхлэгч болох хүсэлт зөвшөөрөгдлөө.');
      window.dispatchEvent(new Event('telfresh_notifications_updated'));
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      setError(message || 'Хүсэлт зөвшөөрөх үед алдаа гарлаа.');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleRejectBusinessUpgrade = async () => {
    if (!selectedRequest) return;

    setSubmittingId(selectedRequest.id);
    setError('');
    setSuccess('');

    try {
      const updated = await supportRequestApi.rejectBusinessUpgradeRequest(
        selectedRequest.id,
        replyDraft.trim() || undefined
      );

      setRequests((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setSelectedId(updated.id);
      setSuccess('Бизнес эрхлэгч болох хүсэлт татгалзагдлаа.');
      window.dispatchEvent(new Event('telfresh_notifications_updated'));
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      setError(message || 'Хүсэлт татгалзах үед алдаа гарлаа.');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleStatusUpdate = async (status: SupportRequestStatus) => {
    if (!selectedRequest) return;

    setSubmittingId(selectedRequest.id);
    setError('');
    setSuccess('');

    try {
      const updated = await supportRequestApi.updateAdminRequestStatus(selectedRequest.id, status);
      setRequests((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setSelectedId(updated.id);
      setSuccess('Төлөв амжилттай шинэчлэгдлээ.');
      window.dispatchEvent(new Event('telfresh_notifications_updated'));
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      setError(message || 'Төлөв шинэчлэх үед алдаа гарлаа.');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleMarkRead = async (requestId: string) => {
    const request = requests.find((item) => item.id === requestId);
    if (!request || request.isReadByAdmin) return;

    try {
      const updated = await supportRequestApi.markAdminRequestRead(request.id);
      setRequests((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      window.dispatchEvent(new Event('telfresh_notifications_updated'));
    } catch (e) {
      console.warn('Failed to mark support request as read:', e);
    }
  };

  const handleDelete = async () => {
    if (!selectedRequest) return;

    const confirmed = window.confirm('Энэ хүсэлтийг устгах уу? Энэ үйлдлийг буцаах боломжгүй.');
    if (!confirmed) return;

    setSubmittingId(selectedRequest.id);
    setError('');
    setSuccess('');

    try {
      await supportRequestApi.deleteAdminRequest(selectedRequest.id);
      const next = requests.filter((item) => item.id !== selectedRequest.id);
      setRequests(next);
      setSelectedId(next[0]?.id ?? null);
      setSuccess('Санал хүсэлт устгагдлаа.');
    } catch (e) {
      const message = e instanceof Error ? e.message : '';
      setError(message || 'Устгах үед алдаа гарлаа.');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-6 shadow-[0_20px_55px_rgba(2,6,23,0.24)]">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">Санал хүсэлт ба тусламж</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">Санал хүсэлт</h2>
            <p className="mt-3 text-base leading-7 text-slate-400">
              Хэрэглэгч болон бизнес эрхлэгчдээс ирсэн хүсэлтийг хянаж, хариу бичиж, төлөвийг удирдана.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleRefresh()}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-700 bg-slate-900/70 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800/80"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Шинэчлэх
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Нийт хүсэлт"
          value={String(summary.total)}
          hint="Бүх support хүсэлт"
          icon={<MessageSquareText className="h-5 w-5" />}
        />
        <SummaryCard
          label="Уншаагүй"
          value={String(summary.unread)}
          hint="Админ хараагүй хүсэлт"
          icon={<ShieldCheck className="h-5 w-5" />}
        />
        <SummaryCard
          label="Хүлээгдэж буй"
          value={String(summary.pending)}
          hint="Хариу бэлэн болоогүй"
          icon={<Clock3 className="h-5 w-5" />}
        />
        <SummaryCard
          label="Шийдвэрлэгдсэн"
          value={String(summary.resolved)}
          hint="Хариу өгөгдсөн / хаагдсан"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
        <div className="space-y-5 rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-5 shadow-[0_20px_55px_rgba(2,6,23,0.24)]">
          <div className="grid gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                placeholder="Нэр, имэйл, агуулгаар хайх..."
                className="h-12 w-full rounded-full border border-slate-700 bg-slate-900/70 pl-11 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={filters.status}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    status: e.target.value as FilterState['status'],
                  }))
                }
                className="h-12 rounded-2xl border border-slate-700 bg-slate-900/70 px-4 text-sm text-white outline-none focus:border-emerald-400"
              >
                <option value="all">Бүх төлөв</option>
                <option value="open">Нээлттэй</option>
                <option value="pending">Хүлээгдэж байна</option>
                <option value="answered">Хариу ирсэн</option>
                <option value="resolved">Шийдвэрлэгдсэн</option>
                <option value="closed">Хаагдсан</option>
                <option value="approved">Зөвшөөрөгдсөн</option>
                <option value="rejected">Татгалзсан</option>
              </select>

              <select
                value={filters.role}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    role: e.target.value as FilterState['role'],
                  }))
                }
                className="h-12 rounded-2xl border border-slate-700 bg-slate-900/70 px-4 text-sm text-white outline-none focus:border-emerald-400"
              >
                <option value="all">Бүх үүрэг</option>
                <option value="user">Хэрэглэгч</option>
                <option value="businessman">Бизнес эрхлэгч</option>
                <option value="admin">Админ</option>
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={filters.category}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    category: e.target.value as FilterState['category'],
                  }))
                }
                className="h-12 rounded-2xl border border-slate-700 bg-slate-900/70 px-4 text-sm text-white outline-none focus:border-emerald-400"
              >
                <option value="all">Бүх ангилал</option>
                <option value="general">Ерөнхий</option>
                <option value="booking">Захиалга</option>
                <option value="business">Бизнес</option>
                <option value="payment">Төлбөр</option>
                <option value="technical">Техникийн асуудал</option>
                <option value="advertisement">Зар сурталчилгаа</option>
                <option value="other">Бусад</option>
              </select>

              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, unreadOnly: !prev.unreadOnly }))}
                className={[
                  'inline-flex h-12 items-center justify-center gap-2 rounded-2xl border px-4 text-sm font-semibold transition',
                  filters.unreadOnly
                    ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500',
                ].join(' ')}
              >
                <ShieldCheck className="h-4 w-4" />
                {filters.unreadOnly ? 'Зөвхөн уншаагүй' : 'Уншаагүйг шүүх'}
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-10 text-slate-400">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Ачааллаж байна...
            </div>
          ) : visibleRequests.length === 0 ? (
            <EmptyState
              title="Одоогоор санал хүсэлт алга."
              description="Хэрэглэгчид тусламжийн хүсэлт илгээх үед энд харагдана."
            />
          ) : (
            <div className="max-h-[900px] space-y-3 overflow-y-auto pr-1">
              {visibleRequests.map((item) => (
                <div key={item.id}>
                  <SupportRequestCard
                    request={item}
                    selected={item.id === selectedId}
                    onClick={() => {
                      setSelectedId(item.id);
                      void handleMarkRead(item.id);
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-6 shadow-[0_20px_55px_rgba(2,6,23,0.24)]">
          {selectedRequest ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Дэлгэрэнгүй</p>
                  <h3 className="mt-3 text-2xl font-semibold tracking-tight text-white">{selectedRequest.userName}</h3>
                  <p className="mt-2 text-sm text-slate-400">{selectedRequest.userEmail}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${toneClasses(STATUS_TONES[selectedRequest.status])}`}>
                    {STATUS_LABELS[selectedRequest.status]}
                  </span>
                  <span className="inline-flex rounded-full border border-slate-700 bg-slate-900/60 px-3 py-1 text-xs text-slate-300">
                    {ROLE_LABELS[selectedRequest.userRole]}
                  </span>
                  <span className="inline-flex rounded-full border border-slate-700 bg-slate-900/60 px-3 py-1 text-xs text-slate-300">
                    {CATEGORY_LABELS[selectedRequest.category]}
                  </span>
                  <span className="inline-flex rounded-full border border-slate-700 bg-slate-900/60 px-3 py-1 text-xs font-semibold text-slate-300">
                    {REQUEST_TYPE_LABELS[selectedRequest.requestType]}
                  </span>
                </div>
              </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Created</p>
          <p className="mt-2 text-sm font-semibold text-white">{formatDate(selectedRequest.createdAt)}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Read by admin</p>
          <p className="mt-2 text-sm font-semibold text-white">{selectedRequest.isReadByAdmin ? 'Тийм' : 'Үгүй'}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Read by user</p>
          <p className="mt-2 text-sm font-semibold text-white">{selectedRequest.isReadByUser ? 'Тийм' : 'Үгүй'}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Priority</p>
          <p className="mt-2 text-sm font-semibold text-white">{selectedRequest.priority}</p>
        </div>
      </div>

      {selectedRequest.requestType === 'business_upgrade' ? (
        <div className="grid gap-3 rounded-[1.75rem] border border-emerald-400/20 bg-emerald-500/10 p-5 text-sm text-emerald-50 sm:grid-cols-2">
          <div><span className="text-emerald-200">Бизнесийн нэр:</span> {selectedRequest.businessName || '—'}</div>
          <div><span className="text-emerald-200">Ангилал:</span> {selectedRequest.businessCategory || '—'}</div>
          <div><span className="text-emerald-200">Утас:</span> {selectedRequest.phone || '—'}</div>
          <div><span className="text-emerald-200">Имэйл:</span> {selectedRequest.businessEmail || '—'}</div>
          <div className="sm:col-span-2"><span className="text-emerald-200">Хаяг:</span> {selectedRequest.address || '—'}</div>
          {selectedRequest.description ? <div className="sm:col-span-2 whitespace-pre-wrap"><span className="text-emerald-200">Тайлбар:</span> {selectedRequest.description}</div> : null}
        </div>
      ) : null}

              <div className="rounded-[1.75rem] border border-slate-800 bg-slate-950/60 p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Ирсэн мессеж</p>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-200">{selectedRequest.message}</p>
              </div>

              <div className="rounded-[1.75rem] border border-slate-800 bg-slate-950/60 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500">Админы хариу</p>
                    <p className="mt-2 text-sm text-slate-400">Хариу бичээд төлөвийг шинэчилнэ үү.</p>
                  </div>

                  <select
                    value={statusDraft}
                    onChange={(e) => setStatusDraft(e.target.value as SupportRequestStatus)}
                    className="h-11 rounded-2xl border border-slate-700 bg-slate-900/70 px-4 text-sm text-white outline-none focus:border-emerald-400"
                  >
                    <option value="open">Нээлттэй</option>
                    <option value="pending">Хүлээгдэж байна</option>
                    <option value="answered">Хариу ирсэн</option>
                    <option value="resolved">Шийдвэрлэгдсэн</option>
                    <option value="closed">Хаагдсан</option>
                    <option value="approved">Зөвшөөрөгдсөн</option>
                    <option value="rejected">Татгалзсан</option>
                  </select>
                </div>

                <textarea
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  placeholder="Хариугаа энд бичнэ үү..."
                  className="mt-4 min-h-[180px] w-full resize-y rounded-3xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm leading-6 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                />

                {selectedRequest.adminReply ? (
                  <div className="mt-4 rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.28em] text-emerald-200">Өмнөх хариу</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-emerald-50">
                      {selectedRequest.adminReply}
                    </p>
                  </div>
                ) : null}
              </div>

              {error ? (
                <div className="rounded-3xl border border-rose-400/20 bg-rose-500/10 p-4 text-sm text-rose-100">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                    <p className="leading-6">{error}</p>
                  </div>
                </div>
              ) : null}

              {success ? (
                <div className="rounded-3xl border border-emerald-400/20 bg-emerald-500/10 p-4 text-sm text-emerald-100">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                    <p className="leading-6">{success}</p>
                  </div>
                </div>
              ) : null}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-400">
                  {selectedRequest.status === 'open' || selectedRequest.status === 'pending'
                    ? 'Хариу бичиж илгээх боломжтой.'
                    : 'Төлөв нь дахин шинэчлэх боломжтой.'}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void handleDelete()}
                    disabled={submittingId === selectedRequest.id}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-700 bg-slate-900/70 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800/80 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Trash2 className="h-4 w-4" />
                    Устгах
                  </button>

                  {selectedRequest.requestType === 'business_upgrade' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleRejectBusinessUpgrade()}
                        disabled={submittingId === selectedRequest.id}
                        className="inline-flex items-center justify-center gap-2 rounded-full border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <XCircle className="h-4 w-4" />
                        Татгалзах
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleApproveBusinessUpgrade()}
                        disabled={submittingId === selectedRequest.id}
                        className="inline-flex items-center justify-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Зөвшөөрөх
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleStatusUpdate('resolved')}
                        disabled={submittingId === selectedRequest.id}
                        className="inline-flex items-center justify-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Шийдвэрлэх
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleStatusUpdate('closed')}
                        disabled={submittingId === selectedRequest.id}
                        className="inline-flex items-center justify-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/15 px-4 py-3 text-sm font-semibold text-amber-300 transition hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <XCircle className="h-4 w-4" />
                        Хаах
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleReply()}
                    disabled={submittingId === selectedRequest.id}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submittingId === selectedRequest.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Хариу илгээх
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <EmptyState
              title="Дэлгэрэнгүй харах хүсэлт сонгоно уу."
              description="Зүүн талын жагсаалтаас хүсэлт сонгоход дэлгэрэнгүй мэдээлэл энд харагдана."
            />
          )}
        </div>
      </div>
    </div>
  );
}
