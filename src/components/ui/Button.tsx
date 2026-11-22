import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#762F43] text-white hover:bg-[#612436] active:scale-[0.99] shadow-sm shadow-[#38252F]/15 border border-transparent',
  secondary:
    'bg-white text-[#762F43] border border-[#762F43]/45 hover:border-[#762F43] hover:bg-[#F6ECEF]/50 active:scale-[0.99]',
  soft:
    'bg-[#F3E9DD] text-[#38252F] border border-[#E5D7C5] hover:bg-[#ECE0D1] active:scale-[0.99]',
  ghost:
    'bg-transparent text-[#30242A] hover:bg-[#EFE9DF]/80 border border-transparent',
  danger:
    'bg-[#A63A3A] text-white hover:bg-[#8E2F2F] active:scale-[0.99] border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[40px] px-4 py-2 text-xs font-semibold gap-1.5 rounded-full',
  md: 'min-h-[46px] px-5 py-2.5 text-sm font-semibold gap-2 rounded-full',
  lg: 'min-h-[52px] px-6 py-3 text-[15px] font-semibold gap-2.5 rounded-full',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  leftIcon,
  rightIcon,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center whitespace-nowrap transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F4EF] disabled:pointer-events-none disabled:opacity-50 ${variantClasses[variant]} ${sizeClasses[size]} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" />
      ) : (
        leftIcon && <span className="shrink-0">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!loading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </button>
  );
};
