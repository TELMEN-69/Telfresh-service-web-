import React from 'react';
import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';
import { menuItemVariants } from './animations';

interface MenuItemProps {
  icon?: LucideIcon;
  label: string;
  onClick?: () => void;
  divider?: boolean;
  badge?: string | number;
  isActive?: boolean;
  isDanger?: boolean;
  custom?: number;
  disabled?: boolean;
}

const MenuItem: React.FC<MenuItemProps> = ({
  icon: Icon,
  label,
  onClick,
  divider = false,
  badge,
  isActive = false,
  isDanger = false,
  custom = 0,
  disabled = false,
}) => {
  if (divider) {
    return <div className="my-1 h-px bg-slate-700/50" />;
  }

  return (
    <motion.button
      custom={custom}
      variants={menuItemVariants}
      initial="hidden"
      animate="visible"
      whileHover={!disabled ? 'hover' : undefined}
      onClick={onClick}
      disabled={disabled}
      className={`
        w-full px-3 py-2.5 flex items-center gap-3 rounded-lg
        transition-all duration-200 text-sm font-medium
        ${
          disabled
            ? 'cursor-not-allowed opacity-50'
            : isActive
            ? 'bg-emerald-500/20 text-emerald-300'
            : isDanger
            ? 'text-red-400 hover:bg-red-500/10'
            : 'text-slate-300 hover:bg-slate-800/80 hover:text-slate-100'
        }
      `}
    >
      {Icon && (
        <Icon
          className={`h-4 w-4 flex-shrink-0 transition-colors duration-200 ${
            isActive
              ? 'text-emerald-300'
              : isDanger
              ? 'text-red-400'
              : 'text-slate-400 group-hover:text-slate-200'
          }`}
        />
      )}
      <span className="flex-1 text-left">{label}</span>
      {badge && (
        <span className="ml-2 rounded-full bg-emerald-500/30 px-2 py-0.5 text-xs font-semibold text-emerald-300">
          {badge}
        </span>
      )}
    </motion.button>
  );
};

export default MenuItem;