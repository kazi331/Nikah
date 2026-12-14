import React, { useId, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  BadgeCheck,
  Camera,
  Check,
  ChevronDown,
  GraduationCap,
  HeartHandshake,
  Plus,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
  type LucideIcon,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppState } from '../../services/AppStateContext';
import type { UserBiodataDraft } from '../../types';
import { CircularProgressRing } from '../ui/ProgressIndicators';

interface CompletionPillar {
  key: 'basics' | 'career' | 'family' | 'story' | 'photo';
  label: string;
  done: boolean;
  step: number;
  icon: LucideIcon;
}

export interface ProfileCompletionCardProps {
  variant?: 'hero' | 'compact';
  className?: string;
}

function buildPillars(
  draft: UserBiodataDraft,
  labels: {
    basics: string;
    career: string;
    family: string;
    story: string;
    photo: string;
  }
): CompletionPillar[] {
  const basicsDone = Boolean(
    draft.fullName.trim() &&
      draft.dateOfBirth &&
      draft.heightCm &&
      draft.bloodGroup &&
      draft.division &&
      draft.district
  );

  const eduDone = Boolean(draft.educationDegree.trim() && draft.institution.trim());
  const profDone = Boolean(draft.professionTitle.trim());
  const careerDone = eduDone && profDone;

  const familyDone = Boolean(
    (draft.fatherOccupation.trim() || draft.motherOccupation.trim()) &&
      draft.guardianName.trim() &&
      draft.guardianPhone.trim()
  );

  const prayerDone = Boolean(draft.prayerHabit.trim());
  const lifestyleDone = Boolean(draft.lifestyleNotes.trim());
  const expectationsDone = Boolean(draft.partnerExpectations.trim() && draft.aboutMe.trim());
  const storyDone = prayerDone && lifestyleDone && expectationsDone;
  const firstIncompleteStoryStep = !prayerDone ? 5 : !lifestyleDone ? 6 : 7;

  const photoDone = Boolean(draft.photoUrl);

  return [
    { key: 'basics', label: labels.basics, done: basicsDone, step: 1, icon: UserRoundCheck },
    {
      key: 'career',
      label: labels.career,
      done: careerDone,
      step: !eduDone ? 2 : !profDone ? 3 : 2,
      icon: GraduationCap,
    },
    { key: 'family', label: labels.family, done: familyDone, step: 4, icon: ShieldCheck },
    {
      key: 'story',
      label: labels.story,
      done: storyDone,
      step: storyDone ? 5 : firstIncompleteStoryStep,
      icon: HeartHandshake,
    },
    { key: 'photo', label: labels.photo, done: photoDone, step: 8, icon: Camera },
  ];
}

export const ProfileCompletionCard: React.FC<ProfileCompletionCardProps> = ({
  variant = 'hero',
  className = '',
}) => {
  const navigate = useNavigate();
  const { t, formatNum } = useLanguage();
  const { userBiodata, profileCompletionPercent } = useAppState();
  const [pillarsExpanded, setPillarsExpanded] = useState(false);
  const pillarsId = useId();

  const pillars = useMemo(
    () => buildPillars(userBiodata, t.home.profileCompletionPillars),
    [userBiodata, t.home.profileCompletionPillars]
  );

  const completedCount = pillars.filter((p) => p.done).length;
  const totalCount = pillars.length;
  const remainingCount = totalCount - completedCount;
  const isComplete = profileCompletionPercent >= 100 && remainingCount === 0;
  const nextIncompleteStep = pillars.find((p) => !p.done)?.step ?? 1;
  const renderPillars = () =>
    pillars.map((pillar) => {
      const Icon = pillar.icon;
      return (
        <button
          key={pillar.key}
          type="button"
          onClick={() => navigate(`/profile/edit?step=${pillar.step}`)}
          className={`group inline-flex items-center gap-2 rounded-2xl border px-2.5 py-1.5 text-xs font-medium transition-all duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43] ${
            pillar.done
              ? 'border-[#CFE0D3] bg-white/85 text-[#2F553B] hover:border-[#A7C8AF] hover:bg-white'
              : 'border-[#E5D3BE] bg-white/90 text-[#4B3D42] hover:border-[#762F43]/45 hover:bg-white'
          }`}
        >
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-xl transition-colors ${
              pillar.done
                ? 'bg-[#E5F1E8] text-[#3D7A52]'
                : 'bg-[#F7EAEE] text-[#762F43] group-hover:bg-[#762F43] group-hover:text-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
          </span>
          <span className="whitespace-nowrap">{pillar.label}</span>
          <span
            aria-hidden="true"
            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
              pillar.done ? 'bg-[#3D7A52] text-white' : 'bg-[#EFE4D6] text-[#762F43]'
            }`}
          >
            {pillar.done ? (
              <Check className="h-2.5 w-2.5 stroke-[3]" />
            ) : (
              <Plus className="h-2.5 w-2.5 stroke-[2.5]" />
            )}
          </span>
        </button>
      );
    });

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={() => navigate(`/profile/edit?step=${isComplete ? 9 : nextIncompleteStep}`)}
        className={`group relative flex items-center gap-3.5 self-start overflow-hidden rounded-2xl border px-4 py-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43] ${
          isComplete
            ? 'border-[#CFE0D3] bg-gradient-to-br from-[#FAFDFB] to-[#ECF4EE] hover:border-[#A7C8AF]'
            : 'border-[#E6D4BE] bg-gradient-to-br from-[#FFFDF9] via-[#FAF2E7] to-[#F3E6D6] hover:border-[#D7B98E]'
        } ${className}`}
      >
        <div className="relative shrink-0">
          <CircularProgressRing percent={profileCompletionPercent} size={52} strokeWidth={5} />
          <span
            aria-hidden="true"
            className={`absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white shadow-xs ${
              isComplete ? 'bg-[#3D7A52] text-white' : 'bg-[#762F43] text-white'
            }`}
          >
            {isComplete ? (
              <BadgeCheck className="h-3 w-3" />
            ) : (
              <Sparkles className="h-2.5 w-2.5" />
            )}
          </span>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-[#30242A]">
              {t.profile.completionLabel}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#762F43] opacity-70 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
          </div>

          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#E6D9C9]">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isComplete
                    ? 'bg-gradient-to-r from-[#3D7A52] to-[#67A37B]'
                    : 'bg-gradient-to-r from-[#762F43] to-[#B9627B]'
                }`}
                style={{ width: `${Math.min(100, Math.max(8, profileCompletionPercent))}%` }}
              />
            </div>
            <span className="tabular-nums text-[11px] font-medium text-[#6E6166]">
              {formatNum(completedCount)}/{formatNum(totalCount)}
            </span>
          </div>

          <p className="mt-1 text-[11px] text-[#7A6B70]">
            {t.enums.managedBy[userBiodata.managedBy]}
          </p>
        </div>
      </button>
    );
  }

  return (
    <section
      aria-label={t.profile.completionLabel}
      className={`relative overflow-hidden rounded-[26px] border p-4.5 transition-shadow duration-200 sm:p-5.5 ${
        isComplete
          ? 'border-[#CFE0D3] bg-gradient-to-br from-[#FCFDFC] via-[#F4F9F5] to-[#E8F2EA] shadow-[0_12px_32px_-16px_rgba(61,122,82,0.2)]'
          : 'border-[#E7D6C1] bg-gradient-to-br from-[#FFFDF9] via-[#FAF3EA] to-[#F3E5D4] shadow-[0_12px_32px_-16px_rgba(118,47,67,0.18)]'
      } ${className}`}
    >
      {/* Subtle ambient glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full blur-2xl ${
          isComplete ? 'bg-[#86B896]/25' : 'bg-[#D7B98E]/25'
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-12 left-1/3 h-32 w-32 rounded-full blur-2xl ${
          isComplete ? 'bg-[#3D7A52]/10' : 'bg-[#762F43]/8'
        }`}
      />

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4 sm:items-center">
          {/* Ring + fresh corner emblem */}
          <div className="relative shrink-0">
            <div
              className={`rounded-full p-1 ${
                isComplete ? 'bg-[#DCECE0]/70' : 'bg-[#EADAC7]/70'
              }`}
            >
              <CircularProgressRing percent={profileCompletionPercent} size={68} strokeWidth={5.5} />
            </div>
            <span
              aria-hidden="true"
              className={`absolute bottom-0 right-0 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white shadow-sm ${
                isComplete ? 'bg-[#3D7A52] text-white' : 'bg-[#762F43] text-white'
              }`}
            >
              {isComplete ? (
                <BadgeCheck className="h-3.5 w-3.5" />
              ) : (
                <Sparkles className="h-3 w-3" />
              )}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            {/* Eyebrow pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${
                  isComplete
                    ? 'bg-[#DCECE0] text-[#2F6140]'
                    : 'bg-[#F5E6EA] text-[#762F43]'
                }`}
              >
                {isComplete ? (
                  <BadgeCheck className="h-3 w-3" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                <span>
                  {isComplete
                    ? t.home.profileCompletionReadyBadge
                    : t.home.profileCompletionBadge}
                </span>
              </span>

              <span className="tabular-nums inline-flex items-center rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-[#6B5B61] ring-1 ring-[#E4D5C4]/80">
                {isComplete
                  ? t.home.profileCompletionStepsDone
                      .replace('{done}', formatNum(completedCount))
                      .replace('{total}', formatNum(totalCount))
                  : t.home.profileCompletionLeft.replace('{count}', formatNum(remainingCount))}
              </span>
            </div>

            <h2 className="mt-1.5 font-editorial text-[17px] font-semibold leading-snug text-[#30242A] sm:text-[19px]">
              {isComplete
                ? t.home.profileCompletionReadyTitle
                : t.home.profileCompletionTitle.replace(
                    '{percent}',
                    formatNum(profileCompletionPercent)
                  )}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#6E6166] sm:text-[13px]">
              {isComplete
                ? t.home.profileCompletionReadySubtitle
                : t.home.profileCompletionSubtitle}
            </p>
          </div>
        </div>

        {/* Modern CTA Pill */}
        <button
          type="button"
          onClick={() => navigate(`/profile/edit?step=${isComplete ? 9 : nextIncompleteStep}`)}
          className={`group inline-flex shrink-0 self-start items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold shadow-sm transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 sm:self-center sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm ${
            isComplete
              ? 'bg-white text-[#2F6140] ring-1 ring-[#BBD5C1] hover:bg-[#F5FAF6] focus-visible:ring-[#3D7A52]'
              : 'bg-[#762F43] text-white hover:bg-[#612436] focus-visible:ring-[#762F43]'
          }`}
        >
          <span>{isComplete ? t.home.reviewBiodata : t.home.completeNow}</span>
          <span
            className={`flex h-4 w-4 items-center justify-center rounded-full transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:h-5 sm:w-5 ${
              isComplete ? 'bg-[#E3F0E6] text-[#2F6140]' : 'bg-white/20 text-white'
            }`}
          >
            <ArrowUpRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          </span>
        </button>
      </div>

      {/* Fresh-iconic Pillar Breakdown Strip */}
      <div
        className={`relative mt-3 border-t pt-2.5 sm:mt-4 sm:pt-3.5 ${
          isComplete ? 'border-[#D7E6DA]' : 'border-[#E6D6C3]/80'
        }`}
      >
        <div className="hidden flex-wrap items-center gap-2 sm:flex">
          {renderPillars()}
        </div>
        <div className="sm:hidden">
          <button
            type="button"
            aria-expanded={pillarsExpanded}
            aria-controls={pillarsId}
            onClick={() => setPillarsExpanded((expanded) => !expanded)}
            className="flex min-h-9 w-full items-center justify-between gap-3 rounded-xl px-1 text-left text-xs font-semibold text-[#4B3D42] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43]"
          >
            <span>
              {t.home.profileCompletionStepsDone
                .replace('{done}', formatNum(completedCount))
                .replace('{total}', formatNum(totalCount))}
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#762F43] transition-transform ${
                pillarsExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>
          <div
            id={pillarsId}
            hidden={!pillarsExpanded}
            className="flex flex-wrap gap-2 pb-1 pt-2"
          >
            {renderPillars()}
          </div>
        </div>
      </div>
    </section>
  );
};
