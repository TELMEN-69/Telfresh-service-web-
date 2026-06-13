import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, HelpCircle, Heart, Settings, ShieldCheck, Wallet, FileText, Globe2, Activity, User } from 'lucide-react';

interface UserDropdownProps {
  open: boolean;
  onClose: () => void;
  onLogout: () => void;
  language: string;
  onLanguageChange: (locale: string) => void;
}

export default function UserDropdown({ open, onClose, onLogout, language, onLanguageChange }: UserDropdownProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0, y: -12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="absolute right-0 z-50 mt-3 w-72 rounded-3xl border border-slate-800/80 bg-slate-950/95 p-4 shadow-glow shadow-emerald-500/20 backdrop-blur-xl"
        >
          <div className="space-y-3">
            <div className="rounded-3xl bg-slate-900/80 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm uppercase tracking-[0.24em] text-emerald-300">{t('dropdown.premium')}</p>
                  <h3 className="text-lg font-semibold text-white">{t('dropdown.accountCenter')}</h3>
                </div>
                <ShieldCheck className="h-6 w-6 text-emerald-400" />
              </div>
            </div>
            <div className="grid gap-2">
              {[
                { label: t('dropdown.profile'), icon: User, path: '/profile' },
                { label: t('dropdown.activity'), icon: Activity },
                { label: t('account.wallet'), icon: Wallet },
                { label: t('account.favorites'), icon: Heart, path: '/favorites' },
                { label: t('account.forms'), icon: FileText },
                { label: t('dropdown.settings'), icon: Settings, path: '/settings' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button key={item.label} onClick={() => { if (item.path) { navigate(item.path); onClose(); } }} className="group flex w-full items-center gap-3 rounded-3xl px-4 py-3 text-left text-sm text-slate-200 transition hover:bg-slate-900/90">
                    <Icon className="h-4 w-4 text-emerald-300 group-hover:text-emerald-200" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="rounded-3xl bg-slate-900/80 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-slate-400">{t('dropdown.support')}</p>
                  <p className="text-sm font-medium text-slate-100">{t('account.businessTools')}</p>
                </div>
                <HelpCircle className="h-5 w-5 text-emerald-300" />
              </div>
              <div className="mt-4 grid gap-2">
                <button onClick={() => onLanguageChange(language === 'en' ? 'mn' : 'en')} className="flex items-center justify-between rounded-3xl border border-slate-800 px-4 py-3 text-sm text-slate-200 transition hover:border-emerald-400">
                  <span>{t('dropdown.language')}: {language.toUpperCase()}</span>
                  <Globe2 className="h-4 w-4 text-emerald-300" />
                </button>
                <button className="rounded-3xl border border-slate-800 px-4 py-3 text-left text-sm text-slate-200 transition hover:border-emerald-400">
                  {t('account.businessTools')}
                </button>
              </div>
            </div>
            <button onClick={() => { onLogout(); onClose(); }} className="flex w-full items-center justify-between rounded-3xl bg-emerald-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300">
              <span>{t('dropdown.logout')}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
