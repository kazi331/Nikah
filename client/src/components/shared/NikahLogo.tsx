import React from 'react';

export interface NikahLogoProps {
  size?: 'sm' | 'md' | 'lg';
  layout?: 'stacked' | 'inline';
  className?: string;
}

export const NikahLogo: React.FC<NikahLogoProps> = ({
  size = 'md',
  layout = 'inline',
  className = '',
}) => {
  const iconSizes = {
    sm: 'h-7 w-7',
    md: 'h-9 w-9',
    lg: 'h-12 w-12',
  };

  const textSizes = {
    sm: 'text-lg tracking-[0.14em]',
    md: 'text-2xl tracking-[0.14em]',
    lg: 'text-3xl tracking-[0.16em]',
  };

  return (
    <div
      className={`inline-flex items-center ${
        layout === 'stacked' ? 'flex-col gap-1.5' : 'gap-2.5'
      } ${className}`}
    >
      <svg
        viewBox="0 0 64 56"
        fill="none"
        aria-hidden="true"
        className={`${iconSizes[size]} shrink-0 text-[#762F43]`}
      >
        {/* Minimal editorial Mughal arch */}
        <path
          d="M12 50V29C12 18.5 21 10.5 32 6C43 10.5 52 18.5 52 29V50"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M18 50V30C18 22.5 24 16.5 32 13C40 16.5 46 22.5 46 30V50"
          stroke="#D7B98E"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Subtle centered heart */}
        <path
          d="M32 42.5C32 42.5 24 37.2 24 31.3C24 28.4 26.2 26.2 28.8 26.2C30.4 26.2 31.5 27.1 32 28.1C32.5 27.1 33.6 26.2 35.2 26.2C37.8 26.2 40 28.4 40 31.3C40 37.2 32 42.5 32 42.5Z"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`font-editorial font-semibold uppercase text-[#762F43] whitespace-nowrap shrink-0 leading-none ${textSizes[size]}`}
      >
        NIKAH
      </span>
    </div>
  );
};
