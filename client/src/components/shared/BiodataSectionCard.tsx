import React, { useId, useState } from 'react';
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
  const contentId = useId();

  return (
    <section className="border-b border-[#EFE9DF] py-3.5 last:border-b-0">
      <div className="flex items-start gap-3.5">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={title}
          aria-expanded={open}
          aria-controls={contentId}
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F7F4EF] text-[#762F43] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43]"
        >
          {icon}
        </button>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-controls={contentId}
            className="flex w-full items-center justify-between gap-2 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43] rounded-lg"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold leading-snug text-[#30242A]">
                {title}
              </span>
              {summary && (
                <span
                  aria-hidden={open}
                  className={`block overflow-hidden truncate text-xs text-[#81767A] transition-[max-height,margin,opacity] duration-200 ease-in-out ${
                    open ? 'mt-0 max-h-0 opacity-0' : 'mt-0.5 max-h-5 opacity-100'
                  }`}
                >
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

          <div
            id={contentId}
            aria-hidden={!open}
            inert={!open}
            className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${
              open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
            }`}
          >
            <div className="min-h-0 overflow-hidden">
              <div
                className={`mt-1 pr-1 text-sm text-[#4A3D43] transition-opacity duration-200 ${
                  open ? 'opacity-100' : 'opacity-0'
                }`}
              >
                {children}
              </div>
            </div>
          </div>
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
