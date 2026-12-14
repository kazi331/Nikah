import React, { useMemo, useState } from 'react';
import { Compass, SlidersHorizontal, RotateCcw } from 'lucide-react';
import {
  BANGLADESH_DIVISIONS,
  HEIGHT_OPTIONS,
  PROFESSION_CATEGORIES,
} from '../../data/bangladeshLocations';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppState } from '../../services/AppStateContext';
import type { DiscoveryFilters, EducationLevel, MaritalStatus } from '../../types';
import { SearchInput } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Checkbox } from '../../components/ui/Checkbox';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ProfileCard } from '../../components/shared/ProfileCard';
import { LanguageSwitcher } from '../../components/shared/LanguageSwitcher';
import { Skeleton } from '../../components/ui/Skeleton';

const DEFAULT_FILTERS: DiscoveryFilters = {
  query: '',
  division: '',
  district: '',
  ageMin: 18,
  ageMax: 45,
  heightMinCm: 150,
  heightMaxCm: 195,
  educationLevel: '',
  professionCategory: '',
  maritalStatus: '',
  religiousPracticeLevel: '',
  verifiedOnly: false,
  recentlyJoinedOnly: false,
};

export const DiscoverPage: React.FC = () => {
  const { t, language, localize, formatNum } = useLanguage();
  const { visibleProfiles, isHydrating } = useAppState();

  const [filters, setFilters] = useState<DiscoveryFilters>(DEFAULT_FILTERS);
  const [draftFilters, setDraftFilters] = useState<DiscoveryFilters>(DEFAULT_FILTERS);
  const [sheetOpen, setSheetOpen] = useState(false);

  const selectedDivision = useMemo(
    () => BANGLADESH_DIVISIONS.find((d) => d.id === draftFilters.division),
    [draftFilters.division]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.division) count++;
    if (filters.district) count++;
    if (filters.ageMin > 18 || filters.ageMax < 45) count++;
    if (filters.heightMinCm > 150) count++;
    if (filters.educationLevel) count++;
    if (filters.professionCategory) count++;
    if (filters.maritalStatus) count++;
    if (filters.religiousPracticeLevel) count++;
    if (filters.verifiedOnly) count++;
    if (filters.recentlyJoinedOnly) count++;
    return count;
  }, [filters]);

  const filteredProfiles = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    return visibleProfiles.filter((p) => {
      if (q) {
        const haystack = [
          p.name.en,
          p.name.bn,
          p.currentLocation.en,
          p.currentLocation.bn,
          p.hometown.en,
          p.hometown.bn,
          p.educationDegree.en,
          p.educationDegree.bn,
          p.institution.en,
          p.institution.bn,
          p.professionTitle.en,
          p.professionTitle.bn,
          p.code,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (filters.division && p.division !== filters.division) return false;
      if (filters.district && p.district !== filters.district) return false;
      if (p.age < filters.ageMin || p.age > filters.ageMax) return false;
      if (p.heightCm < filters.heightMinCm) return false;
      if (filters.educationLevel && p.educationLevel !== filters.educationLevel) return false;
      if (filters.professionCategory && p.professionCategory !== filters.professionCategory)
        return false;
      if (filters.maritalStatus && p.maritalStatus !== filters.maritalStatus) return false;
      if (
        filters.religiousPracticeLevel &&
        p.religiousPracticeLevel !== filters.religiousPracticeLevel
      ) {
        return false;
      }
      if (filters.verifiedOnly && !p.verification.identityVerified) return false;
      if (filters.recentlyJoinedOnly && p.joinedDaysAgo > 14) return false;
      return true;
    });
  }, [visibleProfiles, filters]);

  const openFilterSheet = () => {
    setDraftFilters(filters);
    setSheetOpen(true);
  };

  const applySheetFilters = () => {
    setFilters(draftFilters);
    setSheetOpen(false);
  };

  const resetAllFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setDraftFilters(DEFAULT_FILTERS);
    setSheetOpen(false);
  };

  return (
    <div className="space-y-5 py-5 lg:py-8">
      {/* Header */}
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#38252F] sm:text-3xl">
            {t.discover.title}
          </h1>
          <p className="mt-1 text-sm text-[#81767A]">{t.discover.subtitle}</p>
        </div>
        <div className="lg:hidden">
          <LanguageSwitcher />
        </div>
      </header>

      {/* Search & Quick Filter Bar */}
      <div className="space-y-3">
        <div className="flex items-center gap-2.5">
          <SearchInput
            value={filters.query}
            onChange={(val) => setFilters((prev) => ({ ...prev, query: val }))}
            placeholder={t.discover.searchPlaceholder}
            className="flex-1"
          />
          <button
            type="button"
            onClick={openFilterSheet}
            className={`inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43] ${
              activeFilterCount > 0
                ? 'border-[#762F43] bg-[#762F43] text-white'
                : 'border-[#E2D8CE] bg-white text-[#38252F] hover:border-[#762F43]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>{t.discover.filters}</span>
            {activeFilterCount > 0 && (
              <span className="tabular-nums rounded-full bg-white/20 px-1.5 py-0.5 text-xs">
                {formatNum(activeFilterCount)}
              </span>
            )}
          </button>
        </div>

        {/* Functional interactive filter controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={filters.verifiedOnly}
              onClick={() =>
                setFilters((prev) => ({ ...prev, verifiedOnly: !prev.verifiedOnly }))
              }
              className={`min-h-[38px] rounded-full border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filters.verifiedOnly
                  ? 'border-[#4A6D53] bg-[#ECF2ED] text-[#34543D]'
                  : 'border-[#E2D8CE] bg-white text-[#594B51] hover:border-[#CBBFB2]'
              }`}
            >
              {t.discover.sortVerified}
            </button>
            <button
              type="button"
              aria-pressed={filters.recentlyJoinedOnly}
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  recentlyJoinedOnly: !prev.recentlyJoinedOnly,
                }))
              }
              className={`min-h-[38px] rounded-full border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filters.recentlyJoinedOnly
                  ? 'border-[#762F43] bg-[#F6ECEF] text-[#762F43]'
                  : 'border-[#E2D8CE] bg-white text-[#594B51] hover:border-[#CBBFB2]'
              }`}
            >
              {t.discover.sortRecent}
            </button>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-full px-3 text-xs font-semibold text-[#762F43] hover:bg-[#F6ECEF]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t.common.reset}</span>
              </button>
            )}
          </div>

          <p className="tabular-nums text-xs font-medium text-[#81767A]">
            {t.discover.resultsCount.replace('{count}', formatNum(filteredProfiles.length))}
          </p>
        </div>
      </div>

      {/* Results Grid */}
      {isHydrating && visibleProfiles.length === 0 ? (
        <div
          role="status"
          aria-label={t.common.loading}
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          <span className="sr-only">{t.common.loading}</span>
          {Array.from({ length: 6 }, (_, index) => (
            <article key={index} aria-hidden="true" className="overflow-hidden rounded-3xl border border-[#E8E0D6] bg-white">
              <Skeleton className="aspect-[4/3] w-full rounded-none" />
              <div className="space-y-3 p-4">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
                <div className="flex gap-2 pt-1">
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="h-6 w-24 rounded-full" />
                </div>
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
            </article>
          ))}
        </div>
      ) : filteredProfiles.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-6 w-6" />}
          title={t.common.noResults}
          description={t.common.tryAdjustingFilters}
          action={
            <Button variant="primary" size="sm" onClick={resetAllFilters}>
              {t.common.clearFilters}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProfiles.map((profile) => (
            <ProfileCard key={profile.id} profile={profile} variant="grid" />
          ))}
        </div>
      )}

      {/* Advanced Filters Bottom Sheet */}
      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={t.discover.filters}
        footer={
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={resetAllFilters}>
              {t.common.reset}
            </Button>
            <Button variant="primary" fullWidth onClick={applySheetFilters}>
              {t.common.apply}
            </Button>
          </div>
        }
      >
        <div className="space-y-5">
          {/* Location */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Select
              label={t.wizard.fields.division}
              value={draftFilters.division}
              onChange={(val) =>
                setDraftFilters((prev) => ({ ...prev, division: val, district: '' }))
              }
              options={[
                { value: '', label: t.discover.filterLabels.allDivisions },
                ...BANGLADESH_DIVISIONS.map((d) => ({
                  value: d.id,
                  label: localize(d.name),
                })),
              ]}
            />
            <Select
              label={t.wizard.fields.district}
              value={draftFilters.district}
              disabled={!selectedDivision}
              onChange={(val) => setDraftFilters((prev) => ({ ...prev, district: val }))}
              options={[
                { value: '', label: t.discover.filterLabels.allDistricts },
                ...(selectedDivision?.districts.map((dist) => ({
                  value: dist.id,
                  label: localize(dist.name),
                })) || []),
              ]}
            />
          </div>

          {/* Age Range */}
          <div className="rounded-2xl border border-[#E8E0D6] bg-white p-4">
            <div className="flex items-center justify-between text-sm font-medium text-[#30242A]">
              <span>{t.discover.filterLabels.ageRange}</span>
              <span className="tabular-nums font-semibold text-[#762F43]">
                {formatNum(draftFilters.ageMin)} – {formatNum(draftFilters.ageMax)}{' '}
                {t.common.years}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-[#81767A]">Min</label>
                <input
                  type="range"
                  min={18}
                  max={40}
                  value={draftFilters.ageMin}
                  onChange={(e) => {
                    const nextMin = Number(e.target.value);
                    setDraftFilters((prev) => ({
                      ...prev,
                      ageMin: nextMin,
                      ageMax: Math.max(nextMin + 1, prev.ageMax),
                    }));
                  }}
                  className="mt-1 w-full accent-[#762F43]"
                />
              </div>
              <div>
                <label className="text-[11px] text-[#81767A]">Max</label>
                <input
                  type="range"
                  min={22}
                  max={50}
                  value={draftFilters.ageMax}
                  onChange={(e) => {
                    const nextMax = Number(e.target.value);
                    setDraftFilters((prev) => ({
                      ...prev,
                      ageMax: nextMax,
                      ageMin: Math.min(prev.ageMin, nextMax - 1),
                    }));
                  }}
                  className="mt-1 w-full accent-[#762F43]"
                />
              </div>
            </div>
          </div>

          {/* Minimum Height & Education */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Select
              label={t.discover.filterLabels.heightRange}
              value={String(draftFilters.heightMinCm)}
              onChange={(val) =>
                setDraftFilters((prev) => ({ ...prev, heightMinCm: Number(val) }))
              }
              options={HEIGHT_OPTIONS.map((h) => ({
                value: String(h.cm),
                label: language === 'bn' ? h.labelBn : h.label,
              }))}
            />
            <Select
              label={t.discover.filterLabels.education}
              value={draftFilters.educationLevel}
              onChange={(val) =>
                setDraftFilters((prev) => ({ ...prev, educationLevel: val }))
              }
              options={[
                { value: '', label: t.discover.filterLabels.allEducation },
                ...(
                  ['honours', 'masters', 'mbbs', 'phd', 'diploma', 'hsc', 'kamil'] as EducationLevel[]
                ).map((lvl) => ({
                  value: lvl,
                  label: t.enums.education[lvl],
                })),
              ]}
            />
          </div>

          {/* Profession & Marital Status */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Select
              label={t.discover.filterLabels.profession}
              value={draftFilters.professionCategory}
              onChange={(val) =>
                setDraftFilters((prev) => ({ ...prev, professionCategory: val }))
              }
              options={[
                { value: '', label: t.discover.filterLabels.allProfessions },
                ...PROFESSION_CATEGORIES.map((cat) => ({
                  value: cat.id,
                  label: localize(cat.label),
                })),
              ]}
            />
            <Select
              label={t.discover.filterLabels.maritalStatus}
              value={draftFilters.maritalStatus}
              onChange={(val) =>
                setDraftFilters((prev) => ({ ...prev, maritalStatus: val }))
              }
              options={[
                { value: '', label: t.discover.filterLabels.allMarital },
                ...(['unmarried', 'divorced', 'widowed'] as MaritalStatus[]).map((m) => ({
                  value: m,
                  label: t.enums.maritalStatus[m],
                })),
              ]}
            />
          </div>

          {/* Religious Preference */}
          <Select
            label={t.discover.filterLabels.religiousPref}
            value={draftFilters.religiousPracticeLevel}
            onChange={(val) =>
              setDraftFilters((prev) => ({ ...prev, religiousPracticeLevel: val }))
            }
            options={[
              { value: '', label: t.discover.filterLabels.allReligious },
              { value: 'practicing', label: t.enums.religiousPractice.practicing },
              { value: 'moderate', label: t.enums.religiousPractice.moderate },
              { value: 'traditional', label: t.enums.religiousPractice.traditional },
            ]}
          />

          {/* Trust & Freshness Checkboxes */}
          <div className="space-y-1 rounded-2xl border border-[#E8E0D6] bg-white p-4">
            <p className="mb-1 text-xs font-semibold text-[#81767A]">
              {t.discover.filterLabels.trustFilters}
            </p>
            <Checkbox
              checked={draftFilters.verifiedOnly}
              onChange={(checked) =>
                setDraftFilters((prev) => ({ ...prev, verifiedOnly: checked }))
              }
              label={t.discover.sortVerified}
              description={t.discover.filterLabels.verifiedOnlyDesc}
            />
            <Checkbox
              checked={draftFilters.recentlyJoinedOnly}
              onChange={(checked) =>
                setDraftFilters((prev) => ({ ...prev, recentlyJoinedOnly: checked }))
              }
              label={t.discover.sortRecent}
              description={t.discover.filterLabels.recentOnlyDesc}
            />
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};
