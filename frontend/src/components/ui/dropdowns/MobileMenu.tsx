import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { mobileMenuVariants, backdropVariants } from './animations';

interface MobileMenuSection {
  title?: string;
  items: {
    label: string;
    icon?: React.ReactNode;
    onClick: () => void;
    badge?: string | number;
    isDanger?: boolean;
  }[];
}

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  sections: MobileMenuSection[];
  header?: React.ReactNode;
}

const MobileMenu: React.FC<MobileMenuProps> = ({
  isOpen,
  onClose,
  sections,
  header,
}) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/50"
          />

          {/* Menu */}
          <motion.div
            variants={mobileMenuVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed left-0 top-0 bottom-0 z-50 w-80 max-w-[90vw] overflow-y-auto bg-slate-950 border-r border-slate-800/90 shadow-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800/90 bg-slate-950/95 backdrop-blur-xl px-4 py-4">
              {header && <div className="flex-1">{header}</div>}
              <motion.button
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.95 }}
                onClick={onClose}
                className="ml-2 flex-shrink-0 rounded-lg bg-slate-800/50 p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-all"
              >
                <X className="h-5 w-5" />
              </motion.button>
            </div>

            {/* Menu Content */}
            <div className="space-y-6 p-4">
              {sections.map((section, sectionIndex) => (
                <motion.div
                  key={sectionIndex}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: sectionIndex * 0.05,
                    duration: 0.3,
                  }}
                >
                  {section.title && (
                    <h3 className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {section.title}
                    </h3>
                  )}
                  <div className="space-y-1">
                    {section.items.map((item, itemIndex) => (
                      <motion.button
                        key={itemIndex}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          delay: sectionIndex * 0.05 + itemIndex * 0.02,
                          duration: 0.25,
                        }}
                        whileHover={{ x: 4 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          item.onClick();
                          onClose();
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-all ${
                          item.isDanger
                            ? 'text-red-400 hover:bg-red-500/10'
                            : 'text-slate-300 hover:bg-slate-800/80 hover:text-slate-100'
                        }`}
                      >
                        {item.icon && (
                          <span className="flex-shrink-0">{item.icon}</span>
                        )}
                        <span className="flex-1 text-left font-medium">
                          {item.label}
                        </span>
                        {item.badge && (
                          <span className="flex-shrink-0 rounded-full bg-emerald-500/30 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                            {item.badge}
                          </span>
                        )}
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default MobileMenu;