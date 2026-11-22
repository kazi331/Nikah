import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { ASSETS } from '../../data/mockProfiles';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppState } from '../../services/AppStateContext';
import type { AccountFor, GuardianRelation } from '../../types';
import { LanguageSwitcher } from '../../components/shared/LanguageSwitcher';
import { StepProgressBar } from '../../components/ui/ProgressIndicators';
import { RadioCard } from '../../components/ui/RadioCard';
import { Button } from '../../components/ui/Button';

const RELATIONS: GuardianRelation[] = [
  'father',
  'mother',
  'brother',
  'sister',
  'guardian',
  'other',
];

export const AccountTypePage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { userBiodata, setAccountType } = useAppState();

  const [selectedFor, setSelectedFor] = useState<AccountFor>(userBiodata.managedBy || 'myself');
  const [relation, setRelation] = useState<GuardianRelation | undefined>(
    userBiodata.guardianRelation
  );
  const [error, setError] = useState('');

  const handleContinue = () => {
    if (selectedFor === 'someone_else' && !relation) {
      setError(t.accountType.selectRelationError);
      return;
    }
    setAccountType(selectedFor, relation);
    navigate('/onboarding/biodata');
  };

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-[#F7F4EF] px-5 py-5 sm:px-6">
      {/* Subtle editorial botanical silhouette accent in corner (matching reference Screen 2) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 220 220"
        fill="none"
        className="pointer-events-none fixed bottom-0 right-0 h-48 w-48 text-[#D7B98E]/25 lg:h-64 lg:w-64"
      >
        <path
          d="M190 215C175 160 140 115 80 85M148 158C152 128 168 106 196 96M126 132C98 134 74 146 56 168M168 184C138 186 114 196 96 214"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>

      {/* Top Navigation & Progress */}
      <header className="relative z-10 mx-auto flex w-full max-w-xl items-center gap-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label={t.common.back}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#38252F] hover:bg-white transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1">
          <StepProgressBar currentStep={1} totalSteps={4} />
        </div>
        <LanguageSwitcher />
      </header>

      {/* Content */}
      <main className="relative z-10 mx-auto flex w-full max-w-xl flex-1 flex-col justify-between py-8">
        <div>
          <h1 className="font-editorial text-3xl font-semibold leading-tight text-[#762F43] sm:text-4xl">
            {t.accountType.title}
          </h1>
          <p className="mt-2.5 text-[15px] text-[#5F5258]">{t.accountType.subtitle}</p>

          <div className="mt-7 space-y-4" role="radiogroup" aria-label={t.accountType.title}>
            <RadioCard
              selected={selectedFor === 'myself'}
              onSelect={() => {
                setSelectedFor('myself');
                setError('');
              }}
              title={t.accountType.myselfTitle}
              description={t.accountType.myselfDesc}
              media={
                <div className="h-24 w-24 overflow-hidden rounded-2xl bg-[#FAF7F2] sm:h-28 sm:w-28">
                  <img
                    src={ASSETS.onboardingMyself}
                    alt={t.accountType.myselfTitle}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              }
            />

            <RadioCard
              selected={selectedFor === 'someone_else'}
              onSelect={() => {
                setSelectedFor('someone_else');
                setError('');
              }}
              title={t.accountType.someoneElseTitle}
              description={t.accountType.someoneElseDesc}
              media={
                <div className="h-24 w-24 overflow-hidden rounded-2xl bg-[#FAF7F2] sm:h-28 sm:w-28">
                  <img
                    src={ASSETS.onboardingFamily}
                    alt={t.accountType.someoneElseTitle}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              }
            />
          </div>

          {/* Conditional Relationship Selection */}
          {selectedFor === 'someone_else' && (
            <div className="mt-6 rounded-3xl border border-[#E8E0D6] bg-white p-5">
              <h2 className="text-sm font-semibold text-[#38252F]">
                {t.accountType.relationQuestion}
              </h2>
              <div
                className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3"
                role="radiogroup"
                aria-label={t.accountType.relationQuestion}
              >
                {RELATIONS.map((rel) => {
                  const active = relation === rel;
                  return (
                    <button
                      key={rel}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        setRelation(rel);
                        setError('');
                      }}
                      className={`min-h-[46px] rounded-2xl border px-3 py-2 text-sm font-medium transition-colors ${
                        active
                          ? 'border-[#762F43] bg-[#F6ECEF] font-semibold text-[#762F43]'
                          : 'border-[#E6DDD3] bg-[#FAF8F5] text-[#4C3F45] hover:border-[#CBBFB2]'
                      }`}
                    >
                      {t.accountType.relations[rel]}
                    </button>
                  );
                })}
              </div>
              {error && (
                <p className="mt-3 text-xs font-medium text-[#A63A3A]" role="alert">
                  {error}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mt-8 pb-safe">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            rightIcon={<ArrowRight className="h-4.5 w-4.5" />}
            onClick={handleContinue}
          >
            {t.common.continue}
          </Button>
        </div>
      </main>
    </div>
  );
};
