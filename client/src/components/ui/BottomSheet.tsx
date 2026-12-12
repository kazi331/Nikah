import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-[#38252F]/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full flex-col rounded-t-3xl border border-[#E8E0D6] bg-[#F7F4EF] shadow-2xl sm:max-w-lg sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 sm:hidden">
          <div className="h-1.5 w-11 rounded-full bg-[#D7CBC0]" />
        </div>
        <div className="flex items-start justify-between gap-4 border-b border-[#E8E0D6] px-5 py-4 sm:px-6">
          <div>
            <h3 id="sheet-title" className="font-editorial text-xl font-semibold text-[#38252F]">
              {title}
            </h3>
            {subtitle && <p className="mt-0.5 text-xs text-[#81767A]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sheet"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#81767A] hover:bg-white hover:text-[#30242A]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <div className="border-t border-[#E8E0D6] bg-white px-5 py-4 pb-safe sm:rounded-b-3xl sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
