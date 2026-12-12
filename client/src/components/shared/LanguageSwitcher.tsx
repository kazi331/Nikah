import React from 'react';
import { useLanguage } from '../../i18n/LanguageContext';

export interface LanguageSwitcherProps {
  className?: string;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ className = '' }) => {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex items-center rounded-full border border-[#E4DAD0] bg-white/95 p-0.5 text-xs font-semibold shadow-xs backdrop-blur-sm ${className}`}
    >
      <button
        type="button"
        onClick={() => setLanguage('bn')}
        aria-pressed={language === 'bn'}
        className={`min-h-[34px] rounded-full px-3 py-1 transition-colors whitespace-nowrap shrink-0 ${
          language === 'bn'
            ? 'bg-[#762F43] text-white'
            : 'text-[#81767A] hover:text-[#30242A]'
        }`}
      >
        বাংলা
      </button>
      <span aria-hidden="true" className="h-3.5 w-px bg-[#E6DDD3]" />
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        className={`min-h-[34px] rounded-full px-3 py-1 transition-colors whitespace-nowrap shrink-0 ${
          language === 'en'
            ? 'bg-[#762F43] text-white'
            : 'text-[#81767A] hover:text-[#30242A]'
        }`}
      >
        EN
      </button>
    </div>
  );
};
