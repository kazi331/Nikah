import React from 'react';
import { Check } from 'lucide-react';

export interface RadioCardProps {
  selected: boolean;
  onSelect: () => void;
  title: string;
  description?: string;
  media?: React.ReactNode;
  compact?: boolean;
}

export const RadioCard: React.FC<RadioCardProps> = ({
  selected,
  onSelect,
  title,
  description,
  media,
  compact = false,
}) => {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`group relative flex w-full items-center text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F4EF] ${
        compact ? 'gap-3 rounded-2xl px-4 py-3.5' : 'gap-4 rounded-2xl p-4 sm:p-5'
      } ${
        selected
          ? 'border-[1.5px] border-[#762F43] bg-white shadow-sm shadow-[#762F43]/10'
          : 'border border-[#E6DDD3] bg-white/85 hover:border-[#CBBFB2] hover:bg-white'
      }`}
    >
      {media && <div className="shrink-0">{media}</div>}
      <div className="min-w-0 flex-1 pr-7">
        <div className="text-[15px] font-semibold text-[#30242A] sm:text-base">{title}</div>
        {description && (
          <p className="mt-0.5 text-xs leading-relaxed text-[#81767A] sm:text-sm">
            {description}
          </p>
        )}
      </div>
      <span
        aria-hidden="true"
        className={`absolute right-4 top-4 flex h-6 w-6 items-center justify-center rounded-full border transition-colors ${
          selected
            ? 'border-[#762F43] bg-[#762F43] text-white'
            : 'border-[#D5C9BE] bg-[#F7F4EF]'
        }`}
      >
        {selected && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
      </span>
    </button>
  );
};
