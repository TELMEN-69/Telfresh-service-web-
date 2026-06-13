import { motion, AnimatePresence } from 'framer-motion';
import { useClickOutside, useEscapeKey } from '../../../hooks/useClickOutside';
import { useAppContext } from '../../../context/AppContext';
import { useNavigate } from 'react-router-dom';

interface BusinessDropdownProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BusinessDropdown({ isOpen, onClose }: BusinessDropdownProps) {
  const { isBusinessMode, toggleBusinessMode, t } = useAppContext();
  const navigate = useNavigate();
  const ref = useClickOutside(onClose);
  useEscapeKey(onClose);

  const handleListBusiness = () => {
    toggleBusinessMode();
    navigate('/business/create');
    onClose();
  };

  const handleBusinessDashboard = () => {
    navigate('/business');
    onClose();
  };

  const handleManageServices = () => {
    navigate('/business/services');
    onClose();
  };

  const menuItems = isBusinessMode ? [
    {
      label: t('business.businessDashboard'),
      description: t('business.dashboardDescription'),
      icon: 'C',
      action: handleBusinessDashboard,
      primary: true,
    },
    {
      label: t('business.manageServices'),
      description: t('business.servicesDescription'),
      icon: 'X',
      action: handleManageServices,
    },
    {
      label: t('business.businessSupport'),
      description: t('business.supportDescription'),
      icon: 'C',
      action: () => {
        navigate('/help');
        onClose();
      },
    },
  ] : [
    {
      label: t('business.listYourBusiness'),
      description: t('business.listDescription'),
      icon: 'B',
      action: handleListBusiness,
      primary: true,
    },
    {
      label: t('business.businessDashboard'),
      description: t('business.dashboardDescription'),
      icon: 'D',
      action: handleBusinessDashboard,
    },
    {
      label: t('business.businessSupport'),
      description: t('business.supportDescription'),
      icon: 'C',
      action: () => {
        navigate('/help');
        onClose();
      },
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={ref}
          initial={{ opacity: 0, scale: 0.95, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -10 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          className="absolute right-0 top-full z-50 mt-2 w-80 rounded-[1.75rem] border border-slate-800/90 bg-slate-950/95 p-2 shadow-2xl shadow-slate-950/50 backdrop-blur-xl"
        >
          {/* Header */}
          <div className="border-b border-slate-700/50 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600">
                <span className="text-lg">B</span>
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  {t('business.forBusinesses')}
                </p>
                <p className="text-xs text-slate-400">
                  {t('business.businessTools')}
                </p>
              </div>
            </div>
          </div>

          {/* Menu Items */}
          <div className="space-y-1 p-2">
            {menuItems.map((item) => (
              <button
                key={item.label}
                onClick={item.action}
                className={`w-full rounded-[1.5rem] px-4 py-4 text-left transition ${
                  item.primary
                    ? 'bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20'
                    : 'hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-lg mt-0.5">{item.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${
                      item.primary ? 'text-emerald-300' : 'text-white'
                    }`}>
                      {item.label}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      {item.description}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Business Mode Indicator */}
          {isBusinessMode && (
            <div className="border-t border-slate-700/50 px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-emerald-300">
                <div className="h-2 w-2 rounded-full bg-emerald-400"></div>
                <span>{t('business.businessModeActive')}</span>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default BusinessDropdown;
