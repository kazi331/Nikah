import React from 'react';

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
}) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-[#E8E0D6] bg-white px-6 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F3E9DD] text-[#762F43]">
        {icon}
      </div>
      <h3 className="mt-4 font-editorial text-xl font-semibold text-[#38252F]">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#81767A]">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
};

export const ProfileCardSkeleton: React.FC = () => {
  return (
    <div className="overflow-hidden rounded-3xl border border-[#E8E0D6] bg-white">
      <div className="aspect-[4/3] w-full animate-pulse bg-[#EFE9DF]" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-1/2 animate-pulse rounded bg-[#EFE9DF]" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-[#F5F0E8]" />
        <div className="h-11 w-full animate-pulse rounded-full bg-[#EFE9DF]" />
      </div>
    </div>
  );
};
