import React from 'react';
import { useLanguage } from '../../i18n/LanguageContext';

export interface StepProgressBarProps {
  currentStep: number;
  totalSteps: number;
  stepTitles?: string[];
  onStepClick?: (step: number) => void;
}

export const StepProgressBar: React.FC<StepProgressBarProps> = ({
  currentStep,
  totalSteps,
  stepTitles,
  onStepClick,
}) => {
  const { formatNum, t } = useLanguage();
  const segments = totalSteps;
  const paddedCurrent = String(currentStep).padStart(2, '0');
  const paddedTotal = String(totalSteps).padStart(2, '0');

  return (
    <div className="flex items-center gap-3">
      <div
        className="flex flex-1 items-center gap-1.5"
        role={onStepClick ? 'group' : 'progressbar'}
        aria-label={onStepClick ? t.wizard.stepsLabel : undefined}
        aria-valuenow={onStepClick ? undefined : currentStep}
        aria-valuemin={onStepClick ? undefined : 1}
        aria-valuemax={onStepClick ? undefined : totalSteps}
      >
        {Array.from({ length: segments }).map((_, index) => {
          const filled = index < currentStep;
          const title = stepTitles?.[index];
          const className = `h-1.5 flex-1 rounded-full transition-colors duration-200 ${filled ? 'bg-[#762F43]' : 'bg-[#E6DDD3]'
            }`;

          return (
            onStepClick ? (
              <button
                key={index}
                type="button"
                aria-label={title}
                aria-current={index + 1 === currentStep ? 'step' : undefined}
                onClick={() => onStepClick(index + 1)}
                className="group relative flex h-11 flex-1 items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43] focus-visible:ring-offset-2 cursor-pointer"
              >
                <span className={className} />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-full z-50 mt-1 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#30242A] px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  {title}
                </span>
              </button>
            ) : (
              <div key={index} className={className} title={title} />
            )
          );
        })}
      </div>
      <span className="tabular-nums text-xs font-semibold text-[#38252F] shrink-0">
        {formatNum(paddedCurrent)}
        <span className="text-[#81767A] font-normal"> / {formatNum(paddedTotal)}</span>
      </span>
    </div>
  );
};

export interface CircularProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
}

export const CircularProgressRing: React.FC<CircularProgressRingProps> = ({
  percent,
  size = 64,
  strokeWidth = 6,
}) => {
  const { formatNum } = useLanguage();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg className="-rotate-90" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E5DACB"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#4A6D53"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-300"
        />
      </svg>
      <span className="tabular-nums absolute text-sm font-bold text-[#30242A]">
        {formatNum(clamped)}%
      </span>
    </div>
  );
};
