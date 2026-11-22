import React from 'react';
import { Search, X } from 'lucide-react';

export interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  requiredLabel?: string;
  optionalLabel?: string;
  prefixNode?: React.ReactNode;
  suffixNode?: React.ReactNode;
}

export const TextInput: React.FC<TextInputProps> = ({
  label,
  helperText,
  error,
  requiredLabel,
  optionalLabel,
  prefixNode,
  suffixNode,
  id,
  className = '',
  ...rest
}) => {
  const inputId = id || (label ? `input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <div className="flex items-baseline justify-between gap-2">
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-[#30242A]"
          >
            {label}
          </label>
          {requiredLabel && (
            <span className="text-[11px] font-medium text-[#762F43]">
              {requiredLabel}
            </span>
          )}
          {!requiredLabel && optionalLabel && (
            <span className="text-[11px] text-[#81767A]">{optionalLabel}</span>
          )}
        </div>
      )}
      <div
        className={`flex min-h-[48px] items-center rounded-2xl border bg-white px-3.5 transition-colors focus-within:border-[#762F43] focus-within:ring-2 focus-within:ring-[#762F43]/15 ${
          error ? 'border-[#A63A3A]' : 'border-[#E2D8CE] hover:border-[#CBBFB2]'
        }`}
      >
        {prefixNode && (
          <div className="mr-2.5 flex items-center text-sm font-medium text-[#38252F] shrink-0">
            {prefixNode}
          </div>
        )}
        <input
          id={inputId}
          className={`w-full bg-transparent py-2.5 text-[15px] text-[#30242A] placeholder:text-[#A19599] focus:outline-none ${className}`}
          {...rest}
        />
        {suffixNode && <div className="ml-2 shrink-0">{suffixNode}</div>}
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

export interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  error?: string;
  requiredLabel?: string;
  optionalLabel?: string;
}

export const TextArea: React.FC<TextAreaProps> = ({
  label,
  helperText,
  error,
  requiredLabel,
  optionalLabel,
  id,
  className = '',
  rows = 3,
  ...rest
}) => {
  const fieldId = id || (label ? `textarea-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={fieldId} className="text-sm font-medium text-[#30242A]">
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
      <textarea
        id={fieldId}
        rows={rows}
        className={`w-full rounded-2xl border bg-white px-4 py-3 text-[15px] leading-relaxed text-[#30242A] placeholder:text-[#A19599] transition-colors focus:border-[#762F43] focus:outline-none focus:ring-2 focus:ring-[#762F43]/15 ${
          error ? 'border-[#A63A3A]' : 'border-[#E2D8CE] hover:border-[#CBBFB2]'
        } ${className}`}
        {...rest}
      />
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

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onChange,
  placeholder,
  className = '',
}) => {
  return (
    <div
      className={`flex min-h-[48px] items-center gap-2.5 rounded-full border border-[#E2D8CE] bg-white px-4 transition-colors focus-within:border-[#762F43] focus-within:ring-2 focus-within:ring-[#762F43]/15 ${className}`}
    >
      <Search className="h-4.5 w-4.5 shrink-0 text-[#81767A]" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent py-2.5 text-sm text-[#30242A] placeholder:text-[#9A8E92] focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#81767A] hover:bg-[#F7F4EF] hover:text-[#30242A]"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};
