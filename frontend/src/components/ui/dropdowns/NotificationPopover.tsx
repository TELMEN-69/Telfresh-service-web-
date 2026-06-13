import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, RefreshCw, Trash2 } from 'lucide-react';
import { getSafeImageSrc } from '../../../utils/image';
import Popover from './Popover';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  timestamp: Date;
  read: boolean;
  imageUrl?: string | null;
  link?: string | null;
  relatedEntityId?: string | null;
}

interface NotificationPopoverProps {
  notifications?: Notification[];
  unreadCount?: number;
  isLoading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  onMarkAsRead?: (id: string) => void;
  onDelete?: (id: string) => void;
  onMarkAllAsRead?: () => void;
  onNotificationClick?: (notification: Notification) => void;
}

function getNotificationImageSrc(imageUrl?: string | null): string | null {
  const safeSrc = getSafeImageSrc(imageUrl);
  return safeSrc === '/telfresh-default-image.svg' ? null : safeSrc;
}

function formatTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Яг одоо';
  if (diffMins < 60) return `${diffMins} мин өмнө`;
  if (diffHours < 24) return `${diffHours} цаг өмнө`;
  if (diffDays < 7) return `${diffDays} өдөр өмнө`;
  return date.toLocaleDateString('mn-MN');
}

function formatTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    booking_status_changed: 'Захиалга',
    promotion_approved: 'Зар сурталчилгаа',
    promotion_rejected: 'Зар сурталчилгаа',
    support_request_answered: 'Тусламж',
    support_request_created: 'Тусламж',
    service_approved: 'Үйлчилгээ',
    service_approval_requested: 'Үйлчилгээ',
    service_approval_rejected: 'Үйлчилгээ',
    business_upgrade_approved: 'Бизнес эрхлэгч',
    business_upgrade_rejected: 'Бизнес эрхлэгч',
    system: 'Систем',
  };

  return labels[type] ?? 'Мэдэгдэл';
}

const NotificationPopover: React.FC<NotificationPopoverProps> = ({
  notifications = [],
  unreadCount: unreadCountProp,
  isLoading = false,
  error = null,
  onRefresh,
  onMarkAsRead,
  onDelete,
  onMarkAllAsRead,
  onNotificationClick,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const unreadCount =
    typeof unreadCountProp === 'number' ? unreadCountProp : notifications.filter((n) => !n.read).length;

  return (
    <Popover
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      trigger={
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen(!isOpen)}
          className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700/50 bg-slate-800/50 text-slate-300 transition-all hover:border-slate-600 hover:bg-slate-800"
          type="button"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#7c3aed] text-xs font-bold text-white"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </motion.span>
          )}
        </motion.button>
      }
      align="right"
      className="w-[24rem] max-w-[calc(100vw-1rem)]"
    >
      <div className="max-h-96 overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-700/50 bg-slate-950/95 px-4 py-3 backdrop-blur-xl">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="truncate font-semibold text-white">Мэдэгдэл</h3>
            {isLoading && (
              <span className="rounded-full border border-slate-700/70 px-2 py-0.5 text-[11px] text-slate-300">
                Уншиж байна
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onRefresh && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onRefresh}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/50 bg-slate-900/60 text-slate-300 transition-colors hover:border-slate-600 hover:text-white"
                type="button"
                aria-label="Refresh notifications"
              >
                <RefreshCw className="h-4 w-4" />
              </motion.button>
            )}

            {unreadCount > 0 && onMarkAllAsRead && (
              <motion.button
                whileHover={{ scale: 1.05 }}
                onClick={onMarkAllAsRead}
                className="text-xs font-medium text-[#7c3aed] transition-colors hover:text-[#8b5cf6]"
                type="button"
              >
                Бүгдийг уншсан болгох
              </motion.button>
            )}
          </div>
        </div>

        {error ? (
          <div className="border-b border-red-500/20 bg-red-500/10 px-4 py-3">
            <p className="text-sm text-red-200">{error}</p>
          </div>
        ) : null}

        {isLoading && notifications.length === 0 ? (
          <div className="space-y-3 px-4 py-4">
            {[0, 1, 2].map((index) => (
              <div key={index} className="flex items-start gap-3 rounded-lg border border-slate-800/60 bg-slate-950/20 p-3">
                <div className="h-10 w-10 rounded-lg bg-slate-800/70" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-4 w-3/4 rounded bg-slate-800/70" />
                  <div className="h-3 w-full rounded bg-slate-800/50" />
                  <div className="h-3 w-1/3 rounded bg-slate-800/40" />
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4">
            <Bell className="mb-3 h-12 w-12 text-slate-700/50" />
            <p className="text-sm text-slate-400">Шинэ мэдэгдэл алга</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-700/30 p-2">
            <AnimatePresence>
              {notifications.map((notification, index) => {
                const unread = !notification.read;
                const imageSrc = getNotificationImageSrc(notification.imageUrl);

                return (
                  <motion.div
                    key={notification.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 8 }}
                    transition={{ delay: index * 0.02 }}
                    className={[
                      'mb-2 cursor-pointer rounded-lg border p-3 transition-all hover:shadow-lg last:mb-0',
                      unread
                        ? 'border-[#7c3aed]/70 bg-[#7c3aed]/10 border-opacity-70'
                        : 'border-slate-700/50 bg-slate-950/20 border-opacity-20',
                    ].join(' ')}
                    onClick={() => {
                      onMarkAsRead?.(notification.id);
                      onNotificationClick?.(notification);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onMarkAsRead?.(notification.id);
                        onNotificationClick?.(notification);
                      }
                    }}
                  >
                    <div className="flex items-start gap-3">
                      {imageSrc ? (
                        <img
                          src={imageSrc}
                          alt=""
                          className="h-10 w-10 flex-shrink-0 rounded-lg border border-slate-800/80 object-cover"
                        />
                      ) : (
                        <div
                          className={[
                            'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border',
                            unread ? 'border-[#7c3aed]/60 bg-[#7c3aed]/20' : 'border-slate-800/60 bg-slate-900/40',
                          ].join(' ')}
                        >
                          <motion.div
                            initial={{ scale: 0.2 }}
                            animate={{ scale: 1 }}
                            className="h-2 w-2 rounded-full bg-[#7c3aed]"
                          />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-semibold leading-tight text-white">{notification.title}</h4>
                          {unread && (
                            <span className="inline-flex h-2 w-2 rounded-full bg-[#7c3aed]" aria-label="Unread" />
                          )}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="rounded-full border border-slate-700/60 bg-slate-900/60 px-2 py-0.5 text-[10px] uppercase tracking-wide text-slate-300">
                            {formatTypeLabel(notification.type)}
                          </span>
                          {notification.relatedEntityId && (
                            <span className="text-[10px] text-slate-500">ID: {notification.relatedEntityId}</span>
                          )}
                        </div>

                        <p className="mt-1 text-xs leading-relaxed opacity-80">{notification.message}</p>
                        <p className="mt-2 text-xs opacity-60">{formatTime(notification.timestamp)}</p>
                      </div>

                      {onDelete && (
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete?.(notification.id);
                          }}
                          className="flex-shrink-0 p-1 transition-opacity hover:opacity-80"
                          type="button"
                          aria-label="Delete notification"
                        >
                          <Trash2 className="h-4 w-4" />
                        </motion.button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </Popover>
  );
};

export default NotificationPopover;
export { NotificationPopover };
