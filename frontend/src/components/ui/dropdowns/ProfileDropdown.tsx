import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Bookmark,
  CircleUserRound,
  MessageCircle,
  LayoutDashboard,
  LogOut,
  Settings2,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAppContext } from '../../../context/AppContext';
import { useClickOutside, useEscapeKey } from '../../../hooks/useClickOutside';
import { User } from '../../../types';
import { getAvatarSrc } from '../../../utils/avatar';

interface ProfileDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
  onLogout: () => void;
  onNavigate: (path: string) => void;
}

type MenuItem = {
  label: string;
  path?: string;
  action?: () => void;
  icon: ReactNode;
  danger?: boolean;
  hidden?: boolean;
  disabled?: boolean;
};

export function ProfileDropdown({ isOpen, onClose, user, onLogout, onNavigate }: ProfileDropdownProps) {
  const { isBusinessMode, toggleBusinessMode, t } = useAppContext();
  const location = useLocation();
  const ref = useClickOutside(onClose);
  useEscapeKey(onClose);
  const previousPathnameRef = useRef(location.pathname);

  useEffect(() => {
    if (!isOpen) {
      previousPathnameRef.current = location.pathname;
      return;
    }

    if (previousPathnameRef.current !== location.pathname) {
      previousPathnameRef.current = location.pathname;
      onClose();
    }
  }, [isOpen, onClose, location.pathname]);

  const isActive = (path?: string) => {
    if (!path) return false;
    if (path === '/admin') return location.pathname === '/admin';
    if (path === '/analytics') return location.pathname === '/analytics';
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const menuItems = useMemo<MenuItem[]>(() => {
    const baseItems: MenuItem[] = [
      { label: t('nav.profile'), path: '/profile', icon: <CircleUserRound className="h-4.5 w-4.5" /> },
      { label: t('nav.activity'), path: '/activity', icon: <Activity className="h-4.5 w-4.5" /> },
      { label: t('nav.wallet'), path: '/wallet', icon: <Wallet className="h-4.5 w-4.5" /> },
      { label: t('nav.favorites'), path: '/favorites', icon: <Bookmark className="h-4.5 w-4.5" /> },
      { label: t('nav.bookings'), path: '/bookings', icon: <ShoppingBag className="h-4.5 w-4.5" /> },
      { label: t('nav.settings'), path: '/settings', icon: <Settings2 className="h-4.5 w-4.5" /> },
      { label: 'Тусламж & дэмжлэг', path: '/help', icon: <MessageCircle className="h-4.5 w-4.5" /> },
    ];

    const adminItems =
      user.role === 'admin'
        ? [{ label: 'Админ', path: '/admin', icon: <LayoutDashboard className="h-4.5 w-4.5" /> }]
        : [];

    return [...adminItems, ...baseItems, { label: t('nav.logout'), action: onLogout, icon: <LogOut className="h-4.5 w-4.5" />, danger: true }];
  }, [onLogout, t, user.role]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="absolute right-0 top-full z-[70] mt-2 w-[min(calc(100vw-24px),300px)] overflow-y-auto rounded-[20px] border border-slate-800/90 bg-slate-950/85 p-2.5 shadow-glow shadow-slate-950/20 backdrop-blur-xl [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          <div className="rounded-[16px] border border-slate-800/90 bg-slate-950/85 p-3">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-slate-800 bg-slate-950">
                <img
                  src={getAvatarSrc(user?.avatar)}
                  alt={user?.name}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
                <p className="truncate text-xs text-slate-400">{user?.email || 'user@example.com'}</p>
              </div>

              <div className="inline-flex h-8 shrink-0 items-center rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 text-xs font-semibold text-emerald-200">
                <span className="truncate">{user.role === 'admin' ? 'Админ' : user.role === 'businessman' ? 'Бизнес' : 'Хэрэглэгч'}</span>
              </div>
            </div>
          </div>

          <div className="mt-2 space-y-1">
            {menuItems
              .filter((item) => !item.hidden)
              .map((item) => {
                const active = isActive(item.path);

                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      if (item.disabled) return;

                      if (item.action) {
                        item.action();
                      } else if (item.path) {
                        onNavigate(item.path);
                      }

                      onClose();
                    }}
                    disabled={item.disabled}
                    className={[
                      'flex h-[44px] w-full items-center gap-2.5 rounded-[12px] px-3 text-left text-sm font-medium transition',
                      item.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
                      item.danger
                        ? 'text-rose-300 hover:bg-rose-500/10 hover:text-rose-200'
                        : active
                          ? 'bg-emerald-500/12 text-emerald-100'
                        : 'text-slate-300 hover:bg-slate-900/80 hover:text-white',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition',
                        item.danger
                          ? 'border-rose-500/20 bg-rose-500/10 text-rose-200'
                          : active
                            ? 'border-emerald-400/25 bg-emerald-500/15 text-emerald-200'
                          : 'border-slate-800 bg-slate-950/85 text-slate-300',
                      ].join(' ')}
                    >
                      {item.icon}
                    </span>

                    <span className="min-w-0 flex-1 truncate">{item.label}</span>

                    {active ? <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> : null}
                  </button>
                );
              })}
          </div>

          <div className="mt-2 rounded-[16px] border border-slate-800/90 bg-slate-950/85 px-3 py-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Бизнес горим</p>
                <p className="mt-0.5 truncate text-sm font-medium text-slate-200">
                  {isBusinessMode ? 'Идэвхтэй' : 'Одоогоор идэвхгүй'}
                </p>
              </div>

              <button
                type="button"
                onClick={toggleBusinessMode}
                className={[
                  'relative h-7 w-12 shrink-0 rounded-full border transition',
                  isBusinessMode
                    ? 'border-emerald-500/40 bg-emerald-500/25'
                  : 'border-slate-700 bg-slate-900/80',
                ].join(' ')}
                aria-pressed={isBusinessMode}
                aria-label="Бизнес горим солих"
              >
                <span
                  className={[
                    'absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-lg transition-transform',
                    isBusinessMode ? 'translate-x-5' : 'translate-x-0.5',
                  ].join(' ')}
                />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default ProfileDropdown;
