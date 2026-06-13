import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Globe } from 'lucide-react';
import DropdownMenu from './DropdownMenu';

interface Language {
  code: string;
  name: string;
  flag: string;
}

interface LanguageSelectorProps {
  currentLanguage?: string;
  onChange?: (language: string) => void;
  className?: string;
}

const languages: Language[] = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'mn', name: 'Монгол', flag: '🇲🇳' },
  { code: 'zh', name: '中文', flag: '🇨🇳' },
  { code: 'ja', name: '日本語', flag: '🇯🇵' },
  { code: 'ko', name: '한국어', flag: '🇰🇷' },
];

const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  currentLanguage = 'en',
  onChange,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const currentLang = languages.find(l => l.code === currentLanguage) || languages[0];

  return (
    <div className={`relative ${className}`}>
      {/* Trigger Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-lg bg-slate-800/50 px-3 py-2 text-sm font-medium text-slate-300 border border-slate-700/50 hover:border-slate-600 transition-all"
      >
        <span className="text-base">{currentLang.flag}</span>
        <span className="hidden sm:inline">{currentLang.code.toUpperCase()}</span>
        <Globe className="h-4 w-4 opacity-60" />
      </motion.button>

      {/* Dropdown */}
      <DropdownMenu
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        align="right"
      >
        <div className="space-y-0.5 p-2">
          {languages.map((lang, index) => (
            <motion.button
              key={lang.code}
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.03, duration: 0.2 }}
              whileHover={{ x: 2 }}
              onClick={() => {
                onChange?.(lang.code);
                setIsOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
                lang.code === currentLanguage
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'text-slate-300 hover:bg-slate-800/80'
              }`}
            >
              <span className="text-lg">{lang.flag}</span>
              <span className="flex-1 text-left font-medium text-sm">{lang.name}</span>
              {lang.code === currentLanguage && (
                <Check className="h-4 w-4 text-emerald-300" />
              )}
            </motion.button>
          ))}
        </div>
      </DropdownMenu>
    </div>
  );
};

export default LanguageSelector;