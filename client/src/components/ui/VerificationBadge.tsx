import React from 'react';
import { BadgeCheck, CheckCircle2, FileCheck2, PhoneCall, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { VerificationStatus } from '../../types';

export interface VerificationBadgeProps {
  verification: VerificationStatus;
  variant?: 'overlay' | 'inline' | 'icon' | 'detailed';
  className?: string;
}

export const VerificationBadge: React.FC<VerificationBadgeProps> = ({
  verification,
  variant = 'inline',
  className = '',
}) => {
  const { t } = useLanguage();

  const statusTooltip = verification.identityVerified
    ? t.common.identityVerified
    : t.common.biodataReviewed;

  if (variant === 'icon') {
    if (!verification.identityVerified && !verification.biodataReviewed) return null;
    return (
      <span
        title={statusTooltip}
        aria-label={statusTooltip}
        className={`inline-flex shrink-0 items-center justify-center text-[#3D7A52] ${className}`}
      >
        <BadgeCheck className="h-5 w-5 fill-[#ECF2ED] stroke-[#3D7A52] stroke-[2]" />
      </span>
    );
  }

  if (variant === 'overlay') {
    if (!verification.identityVerified && !verification.biodataReviewed) return null;
    return (
      <span
        title={statusTooltip}
        className={`inline-flex items-center gap-1.5 rounded-full bg-white/92 px-3 py-1 text-xs font-semibold text-[#3C6046] shadow-sm backdrop-blur-sm ${className}`}
      >
        <CheckCircle2 className="h-3.5 w-3.5 text-[#4A6D53]" />
        <span>{t.common.verified}</span>
      </span>
    );
  }

  if (variant === 'inline') {
    if (!verification.identityVerified && !verification.biodataReviewed) return null;
    return (
      <span
        title={statusTooltip}
        className={`inline-flex items-center gap-1 rounded-full bg-[#ECF2ED] px-2.5 py-0.5 text-xs font-semibold text-[#3C6046] ${className}`}
      >
        <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#3D7A52]" />
        <span>{t.common.verified}</span>
      </span>
    );
  }

  const items = [
    {
      key: 'identity',
      ok: verification.identityVerified,
      label: t.common.identityVerified,
      icon: ShieldCheck,
    },
    {
      key: 'biodata',
      ok: verification.biodataReviewed,
      label: t.common.biodataReviewed,
      icon: FileCheck2,
    },
    {
      key: 'phone',
      ok: verification.phoneVerified,
      label: t.common.phoneVerified,
      icon: PhoneCall,
    },
  ];

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {items.map(({ key, ok, label, icon: Icon }) => (
          <div
            key={key}
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
              ok
                ? 'border-[#D4E2D7] bg-[#ECF2ED]/70 text-[#34543D]'
                : 'border-[#E8E0D6] bg-[#FAF8F5] text-[#81767A]'
            }`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${ok ? 'text-[#4A6D53]' : 'text-[#A59A9E]'}`} />
            <span className="truncate">{label}</span>
          </div>
        ))}
      </div>
      <p className="text-[11px] leading-relaxed text-[#81767A]">
        {t.biodata.verificationDisclaimer}
      </p>
    </div>
  );
};
