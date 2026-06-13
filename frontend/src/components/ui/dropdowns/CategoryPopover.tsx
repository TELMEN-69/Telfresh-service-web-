import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Grid3x3, Check } from 'lucide-react';
import Popover from './Popover';
import { CATEGORY_INFO, ServiceCategory } from '../../../marketplace';

interface CategoryPopoverProps {
  selectedCategories?: ServiceCategory[];
  onChange?: (categories: ServiceCategory[]) => void;
  mode?: 'single' | 'multiple';
  className?: string;
}

const allCategories: ServiceCategory[] = [
  'gym',
  'spa',
  'hair-salon',
  'nail-salon',
  'barber',
  'massage',
  'yoga',
  'pilates',
  'skin-clinic',
  'sports-club',
  'shopping-center',
  'phone-repair',
  'karaoke',
  'cinema',
];

const CategoryPopover: React.FC<CategoryPopoverProps> = ({
  selectedCategories = [],
  onChange,
  mode = 'single',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleCategorySelect = (category: ServiceCategory) => {
    if (mode === 'single') {
      onChange?.([category]);
      setIsOpen(false);
    } else {
      if (selectedCategories.includes(category)) {
        onChange?.(
          selectedCategories.filter(cat => cat !== category)
        );
      } else {
        onChange?.([...selectedCategories, category]);
      }
    }
  };

  const selectedCount = selectedCategories.length;

  return (
    <Popover
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      trigger={
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setIsOpen(!isOpen)}
          className={`flex items-center gap-2 rounded-lg border border-slate-700/50 bg-slate-800/50 px-4 py-2.5 font-medium text-slate-300 hover:border-slate-600 hover:bg-slate-800 transition-all ${className}`}
        >
          <Grid3x3 className="h-4 w-4" />
          <span className="hidden sm:inline">Categories</span>
          {selectedCount > 0 && (
            <span className="ml-1 inline-flex items-center justify-center rounded-full bg-emerald-500/30 px-2 py-0.5 text-xs font-semibold text-emerald-300">
              {selectedCount}
            </span>
          )}
        </motion.button>
      }
      align="left"
      className="w-72"
    >
      <div className="p-3">
        <div className="mb-3 flex items-center justify-between px-2">
          <h3 className="text-sm font-semibold text-slate-300">
            {mode === 'single' ? 'Select Category' : 'Filter by Categories'}
          </h3>
          {selectedCount > 0 && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              onClick={() => onChange?.([])}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-medium"
            >
              Clear
            </motion.button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {allCategories.map((category, index) => {
            const info = CATEGORY_INFO[category];
            const isSelected = selectedCategories.includes(category);

            return (
              <motion.button
                key={category}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.02, duration: 0.2 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleCategorySelect(category)}
                className={`relative rounded-lg px-3 py-2.5 text-sm font-medium transition-all border ${
                  isSelected
                    ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300'
                    : 'border-slate-700/50 bg-slate-800/50 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">{info.icon}</span>
                  <span className="truncate text-xs sm:text-sm">
                    {info.name.split(' ')[0]}
                  </span>
                </div>
                {isSelected && (
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    exit={{ scale: 0, rotate: 180 }}
                    className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white"
                  >
                    <Check className="h-3 w-3" />
                  </motion.div>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </Popover>
  );
};

export default CategoryPopover;