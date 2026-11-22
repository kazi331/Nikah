import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface BiodataSectionCardProps {
  icon: React.ReactNode;
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export const BiodataSectionCard: React.FC<BiodataSectionCardProps> = ({
  icon,
  title,
  summary,
  defaultOpen = true,
  children,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="border-b border-[#EFE9DF] py-3.5 last:border-b-0">
      <div className="flex items-start gap-3.5">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={title}
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F7F4EF] text-[#762F43] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43]"
        >
          {icon}
        </button>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            className="flex w-full items-center justify-between gap-2 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43] rounded-lg"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold leading-snug text-[#30242A]">
                {title}
              </span>
              {!open && summary && (
                <span className="mt-0.5 block truncate text-xs text-[#81767A]">
                  {summary}
                </span>
              )}
            </span>
            <ChevronDown
              className={`h-4.5 w-4.5 shrink-0 text-[#81767A] transition-transform duration-200 ${
                open ? 'rotate-180' : ''
              }`}
            />
          </button>

          {open && <div className="mt-1 pr-1 text-sm text-[#4A3D43]">{children}</div>}
        </div>
      </div>
    </section>
  );
};

export interface BiodataKeyValueProps {
  label: string;
  value: string;
}

export const BiodataKeyValue: React.FC<BiodataKeyValueProps> = ({ label, value }) => (
  <div className="flex flex-col justify-between gap-0.5 py-1.5 sm:flex-row sm:items-baseline sm:gap-4">
    <span className="text-xs text-[#81767A]">{label}</span>
    <span className="text-sm font-medium text-[#30242A] sm:text-right">{value}</span>
  </div>
);
