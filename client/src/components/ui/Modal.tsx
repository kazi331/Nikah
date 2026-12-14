import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export interface ModalProps {
  id?: string;
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'md' | 'xl';
}

export const Modal: React.FC<ModalProps> = ({
  id,
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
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
      id={id}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#38252F]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className={`w-full ${size === 'xl' ? 'max-w-6xl' : 'max-w-md'} overflow-hidden rounded-3xl border border-[#E8E0D6] bg-white shadow-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#EFE9DF] px-6 py-5">
          <div>
            <h3 id="modal-title" className="font-editorial text-xl font-semibold text-[#38252F]">
              {title}
            </h3>
            {subtitle && (
              <p className="mt-1 text-xs leading-relaxed text-[#81767A]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#81767A] hover:bg-[#F7F4EF] hover:text-[#30242A]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className={`${size === 'xl' ? 'max-h-[72dvh]' : 'max-h-[65dvh]'} overflow-y-auto px-6 py-5`}>
          {children}
        </div>
        {footer && (
          <div className="flex items-center justify-end gap-3 border-t border-[#EFE9DF] bg-[#FAF8F5] px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
