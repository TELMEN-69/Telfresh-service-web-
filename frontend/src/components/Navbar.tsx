import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HelpCircle } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { NotificationPopover, ProfileDropdown } from './ui/dropdowns';
import { notificationApi } from '../services/api';
import type { AppNotification } from '../types';
import TelFreshBrand from './TelFreshBrand';
import { getAvatarSrc } from '../utils/avatar';

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  type: string;
  timestamp: Date;
  read: boolean;
  imageUrl?: string | null;
  link?: string | null;
  relatedEntityId?: string | null;
};

function toTimestamp(value: string | Date): Date {
  if (value instanceof Date) return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function mapNotification(notification: AppNotification): NotificationItem {
  return {
    id: notification.id,
    title: notification.title,
    message: notification.message,
    type: notification.type,
    timestamp: toTimestamp(notification.createdAt),
    read: notification.isRead,
    imageUrl: null,
    link: notification.link ?? null,
    relatedEntityId:
      notification.relatedEntityId ??
      notification.serviceId ??
      notification.promotionId ??
      notification.businessId ??
      null,
  };
}

function getNotificationRoute(notification: NotificationItem): string | null {
  if (notification.link) return notification.link;

  switch (notification.type) {
    case 'booking_status_changed':
      return '/bookings';
    case 'support_request_answered':
      return '/help';
    case 'support_request_created':
      return '/admin/support';
    case 'promotion_approved':
    case 'promotion_rejected':
    case 'promotion_pending_approval':
      return notification.relatedEntityId ? `/business/segments?promotionId=${notification.relatedEntityId}` : '/business';
    case 'business_upgrade_approved':
    case 'business_upgrade_rejected':
      return '/business';
    case 'service_approved':
      return notification.relatedEntityId ? `/businesses/${notification.relatedEntityId}` : '/businesses';
    case 'service_approval_requested':
    case 'service_approval_rejected':
      return '/business';
    default:
      return notification.relatedEntityId ? `/notifications/${notification.relatedEntityId}` : null;
  }
}

export default function Navbar() {
  const { user, logout, t, darkMode } = useAppContext();
  const navigate = useNavigate();
  const location = useLocation();

  const isProfileMenuVisible = location.pathname !== '/login' && location.pathname !== '/signup';

  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState<string | null>(null);

  const loadNotifications = useCallback(async (cancelledRef: { cancelled: boolean }): Promise<void> => {
    setNotificationLoading(true);
    setNotificationError(null);

    try {
      const notificationsRes = await notificationApi.getMyNotifications();

      if (cancelledRef.cancelled) return;

      const mapped = Array.isArray(notificationsRes.notifications)
        ? notificationsRes.notifications.map(mapNotification)
        : [];

      mapped.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      setNotifications(mapped);
      setUnreadCount(typeof notificationsRes.unreadCount === 'number' ? notificationsRes.unreadCount : 0);
    } catch (error) {
      if (cancelledRef.cancelled) return;

      const message = error instanceof Error ? error.message : 'Мэдэгдэл ачаалж чадсангүй';
      setNotificationError(message);
      setNotifications([]);
      setUnreadCount(0);
    } finally {
      if (!cancelledRef.cancelled) {
        setNotificationLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!user?.id) {
      setNotifications([]);
      setUnreadCount(0);
      setNotificationLoading(false);
      setNotificationError(null);
      return;
    }

    const cancelledRef = { cancelled: false };
    void loadNotifications(cancelledRef);

    return () => {
      cancelledRef.cancelled = true;
    };
  }, [user?.id, loadNotifications]);

  const refreshNotifications = useCallback(() => {
    if (!user?.id) return;
    const cancelledRef = { cancelled: false };
    void loadNotifications(cancelledRef);
  }, [loadNotifications, user?.id]);

  const handleNavigate = (path: string) => {
    setIsProfileDropdownOpen(false);
    navigate(path);
  };

  const handleLogout = () => {
    logout();
    setIsProfileDropdownOpen(false);
    navigate('/');
  };

  const handleMarkAsRead = (id: string) => {
    const notification = notifications.find((item) => item.id === id);
    const destination = notification ? getNotificationRoute(notification) : null;

    void (async () => {
      try {
        await notificationApi.markAsRead(id);
        setNotifications((prev) => prev.map((item) => (item.id === id ? { ...item, read: true } : item)));
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (error) {
        console.warn('Failed to mark notification as read:', error);
      } finally {
        refreshNotifications();
        if (destination) {
          navigate(destination);
        }
      }
    })();
  };

  const handleMarkAllAsRead = () => {
    void (async () => {
      try {
        await notificationApi.markAllAsRead();
        setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
        setUnreadCount(0);
      } catch (error) {
        console.warn('Failed to mark all notifications as read:', error);
      } finally {
        refreshNotifications();
      }
    })();
  };

  const handleNotificationClick = (notification: NotificationItem) => {
    const destination = getNotificationRoute(notification);
    if (!destination) return;
    navigate(destination);
  };

  const servicesButton = (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => handleNavigate('/')}
      className="rounded-lg border border-slate-700/50 bg-slate-800/30 px-3 py-2 text-xs font-medium text-slate-200 transition-all hover:border-slate-600 hover:bg-slate-800/50"
    >
      {t('nav.services')}
    </motion.button>
  );

  const businessesButton = (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => handleNavigate('/businesses')}
      className="rounded-lg border border-slate-700/50 bg-slate-800/30 px-3 py-2 text-xs font-medium text-slate-200 transition-all whitespace-nowrap hover:border-emerald-400 hover:bg-slate-800/50"
    >
      Бизнесүүд
    </motion.button>
  );

  const helpButton = (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => handleNavigate('/help')}
      className="inline-flex items-center gap-2 rounded-lg border border-slate-700/50 bg-slate-800/30 px-3 py-2 text-xs font-medium text-slate-200 transition-all whitespace-nowrap hover:border-emerald-400 hover:bg-slate-800/50"
    >
      <HelpCircle className="h-4 w-4" />
      Тусламж
    </motion.button>
  );

  const userSection = !user ? (
    <div className="flex items-center gap-2">
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => handleNavigate('/login')}
        className="rounded-lg border border-slate-700/50 px-3 py-2 text-xs font-medium text-slate-200 transition-all hover:border-slate-600"
      >
        {t('nav.login')}
      </motion.button>
    </div>
  ) : (
    <div className="relative">
      <motion.button
        whileHover={{ scale: 1.02 }}
        onClick={(e) => {
          e.stopPropagation();
          setIsProfileDropdownOpen((prev) => !prev);
        }}
        data-clickoutside-ignore="true"
        className="flex items-center gap-2 rounded-full border border-slate-700/50 bg-slate-800/50 px-2 py-1.5 transition-all hover:border-slate-600"
      >
        <img
          src={getAvatarSrc(user.avatar)}
          alt={user.name}
          className="h-8 w-8 rounded-full object-cover ring-2 ring-emerald-400/40"
        />
        <span className="hidden text-sm font-medium text-slate-300 sm:block">{user.name}</span>
      </motion.button>

      <ProfileDropdown
        isOpen={isProfileDropdownOpen && isProfileMenuVisible}
        onClose={() => setIsProfileDropdownOpen(false)}
        user={user}
        onLogout={handleLogout}
        onNavigate={handleNavigate}
      />
    </div>
  );

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-xl transition-colors ${
        darkMode
          ? 'border-slate-800/80 bg-slate-950/65'
          : 'border-emerald-900/10 bg-white/80 shadow-[0_8px_30px_rgba(15,23,42,0.08)]'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <motion.button
          whileHover={{ scale: 1.02 }}
          onClick={() => navigate('/')}
          className="flex items-center gap-3 transition-all"
        >
          <TelFreshBrand
            variant="auto"
            iconSize={44}
            wordmarkSize="sm"
            className="select-none"
            showTagline={true}
          />
        </motion.button>

        <nav className="hidden items-center gap-3 lg:flex">
          {servicesButton}
          {businessesButton}
          {helpButton}

          <NotificationPopover
            notifications={notifications}
            unreadCount={unreadCount}
            isLoading={notificationLoading}
            error={notificationError}
            onRefresh={refreshNotifications}
            onMarkAsRead={handleMarkAsRead}
            onMarkAllAsRead={handleMarkAllAsRead}
            onNotificationClick={handleNotificationClick}
          />

          {userSection}
        </nav>

        <nav className="flex items-center gap-2 lg:hidden">
          {servicesButton}
          {businessesButton}
          {helpButton}

          <NotificationPopover
            notifications={notifications}
            unreadCount={unreadCount}
            isLoading={notificationLoading}
            error={notificationError}
            onRefresh={refreshNotifications}
            onMarkAsRead={handleMarkAsRead}
            onMarkAllAsRead={handleMarkAllAsRead}
            onNotificationClick={handleNotificationClick}
          />

          {user ? (
            <div className="relative">
              <motion.button
                whileHover={{ scale: 1.02 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsProfileDropdownOpen((prev) => !prev);
                }}
                data-clickoutside-ignore="true"
                className="flex items-center gap-2 rounded-full border border-slate-700/50 bg-slate-800/50 px-2 py-1.5 transition-all hover:border-slate-600"
              >
                <img
                  src={getAvatarSrc(user.avatar)}
                  alt={user.name}
                  className="h-9 w-9 rounded-full object-cover ring-2 ring-emerald-400/40"
                />
              </motion.button>

              <ProfileDropdown
                isOpen={isProfileDropdownOpen && isProfileMenuVisible}
                onClose={() => setIsProfileDropdownOpen(false)}
                user={user}
                onLogout={handleLogout}
                onNavigate={handleNavigate}
              />
            </div>
          ) : (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleNavigate('/login')}
              className="rounded-lg border border-slate-700/50 px-3 py-2 text-xs font-medium text-slate-200 transition-all whitespace-nowrap hover:border-slate-600"
            >
              {t('nav.login')}
            </motion.button>
          )}
        </nav>
      </div>
    </header>
  );
}
