import React from 'react';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  helperText?: string;
  error?: string;
  requiredLabel?: string;
  optionalLabel?: string;
  disabled?: boolean;
  id?: string;
}

export const Select: React.FC<SelectProps> = ({
  label,
  value,
  onChange,
  options,
  placeholder,
  helperText,
  error,
  requiredLabel,
  optionalLabel,
  disabled = false,
  id,
}) => {
  const selectId = id || (label ? `select-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={selectId} className="text-sm font-medium text-[#30242A]">
            {label}
          </label>
          {requiredLabel && (
            <span className="text-[11px] font-medium text-[#762F43]">{requiredLabel}</span>
          )}
          {!requiredLabel && optionalLabel && (
            <span className="text-[11px] text-[#81767A]">{optionalLabel}</span>
          )}
        </div>
      )}
      <div className="relative">
        <select
          id={selectId}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className={`min-h-[48px] w-full appearance-none rounded-2xl border bg-white py-2.5 pl-4 pr-11 text-[15px] text-[#30242A] transition-colors focus:border-[#762F43] focus:outline-none focus:ring-2 focus:ring-[#762F43]/15 disabled:cursor-not-allowed disabled:bg-[#F7F4EF] disabled:text-[#81767A] ${
            error ? 'border-[#A63A3A]' : 'border-[#E2D8CE] hover:border-[#CBBFB2]'
          }`}
        >
          {placeholder && (
            <option value="" disabled={Boolean(requiredLabel)}>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#81767A]"
        />
      </div>
      {error ? (
        <p className="text-xs font-medium text-[#A63A3A]" role="alert">
          {error}
        </p>
      ) : (
        helperText && <p className="text-xs text-[#81767A] leading-relaxed">{helperText}</p>
      )}
    </div>
  );
};
