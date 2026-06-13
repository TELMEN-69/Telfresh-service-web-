import { useEffect, useState } from 'react';
import { CheckCircle, Loader2, MessageSquareText, XCircle } from 'lucide-react';
import { AdminRequest } from '../types';
import { useAppContext } from '../context/AppContext';

type Props = {
  open: boolean;
  request: AdminRequest | null;
  onClose: () => void;
  actionLoadingId: string | null;
  onApprove: (requestId: string, adminReply: string) => Promise<boolean>;
  onReject: (requestId: string, adminReply: string) => Promise<boolean>;
};

export default function AdminRequestDetailsModal({
  open,
  request,
  onClose,
  actionLoadingId,
  onApprove,
  onReject,
}: Props) {
  const { t } = useAppContext();

  const [adminReplyDraft, setAdminReplyDraft] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;

    const existing = request?.adminReply ?? '';
    setAdminReplyDraft(existing);
    setError('');
  }, [open, request]);

  if (!open || !request) return null;

  const isPending = request.status === 'pending';
  const isSubmitting = actionLoadingId === request.id;

  const handleApprove = async () => {
    setError('');

    const trimmed = adminReplyDraft.trim();
    if (!trimmed) {
      setError('Дэлгэрэнгүй хэсэгт хариу бичээд дараа нь зөвшөөрөх товшино уу.');
      return;
    }

    try {
      const ok = await onApprove(request.id, trimmed);
      if (ok) onClose();
      else setError('Зөвшөөрөх боломжгүй байна. Дахин оролдоно уу.');
    } catch (e: any) {
      setError(e?.message || 'Зөвшөөрөх боломжгүй байна.');
    }
  };

  const handleReject = async () => {
    setError('');

    const trimmed = adminReplyDraft.trim();
    if (!trimmed) {
      setError('Дэлгэрэнгүй хэсэгт хариу бичээд дараа нь татгалзах товшино уу.');
      return;
    }

    try {
      const ok = await onReject(request.id, trimmed);
      if (ok) onClose();
      else setError('Татгалзах боломжгүй байна. Дахин оролдоно уу.');
    } catch (e: any) {
      setError(e?.message || 'Татгалзах боломжгүй байна.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-glow shadow-slate-950/30 backdrop-blur-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <MessageSquareText className="h-5 w-5 text-emerald-300" />
              <h2 className="text-xl font-semibold text-white">Дэлгэрэнгүй</h2>
            </div>

            <p className="text-sm text-slate-400">
              {request.user?.email ?? '—'} • {t(`admin.requests.types.${request.type}`)} •{' '}
              {t(`admin.requests.statuses.${request.status}`)}
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-full border border-slate-700 bg-slate-900/50 px-3 py-2 text-slate-200 hover:bg-slate-800/50"
            disabled={isSubmitting}
            aria-label="Хаах"
          >
            <XCircle className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 rounded-[1.75rem] border border-slate-800/70 bg-slate-900/40 p-5">
          <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Мессеж</p>
          <p className="mt-2 whitespace-pre-wrap text-slate-200">{request.message}</p>

          <div className="mt-5">
            <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Хариу (буцааж хариулах)</p>
            <textarea
              value={adminReplyDraft}
              onChange={(e) => setAdminReplyDraft(e.target.value)}
              disabled={!isPending || isSubmitting}
              className="mt-3 min-h-[120px] w-full resize-none rounded-3xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none disabled:opacity-60"
              placeholder="Энд админы хариуг бичнэ үү..."
            />
          </div>

          {error ? (
            <p className="mt-4 rounded-3xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>
          ) : null}
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-400">
            {isPending ? 'Хариугаа бичээд зөвшөөрөх/татгалзах боломжтой.' : 'Энэ хүсэлт аль хэдийн шийдэгдсэн.'}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => void handleReject()}
              disabled={!isPending || isSubmitting}
              className="inline-flex items-center gap-2 rounded-full bg-red-500/20 px-4 py-3 text-sm text-red-300 transition hover:bg-red-500/30 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting && actionLoadingId === request.id ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              Татгалзах
            </button>

            <button
              onClick={() => void handleApprove()}
              disabled={!isPending || isSubmitting}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-4 py-3 text-sm text-emerald-300 transition hover:bg-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting && actionLoadingId === request.id ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle className="h-4 w-4" />
              )}
              Зөвшөөрөх
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
