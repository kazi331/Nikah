import React from 'react';
import { Check } from 'lucide-react';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}

export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onChange,
  label,
  description,
}) => {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-[44px] w-full items-start gap-3 rounded-xl py-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43]"
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
          checked
            ? 'border-[#762F43] bg-[#762F43] text-white'
            : 'border-[#CBBFB2] bg-white'
        }`}
      >
        {checked && <Check className="h-3.5 w-3.5 stroke-[2.75]" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-[#30242A]">{label}</span>
        {description && (
          <span className="mt-0.5 block text-xs leading-relaxed text-[#81767A]">
            {description}
          </span>
        )}
      </span>
    </button>
  );
};

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}

export const Toggle: React.FC<ToggleProps> = ({
  checked,
  onChange,
  label,
  description,
}) => {
  return (
    <div className="flex min-h-[48px] items-center justify-between gap-4 py-2">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-[#30242A]">{label}</div>
        {description && (
          <p className="mt-0.5 text-xs leading-relaxed text-[#81767A]">{description}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43] focus-visible:ring-offset-2 ${
          checked ? 'bg-[#762F43]' : 'bg-[#D7CBC0]'
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block h-5.5 w-5.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
};
