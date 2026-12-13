import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Eye,
  Home,
  Lock,
  Save,
} from 'lucide-react';
import {
  BANGLADESH_DIVISIONS,
  BLOOD_GROUPS,
  HEIGHT_OPTIONS,
  PROFESSION_CATEGORIES,
} from '../../data/bangladeshLocations';
import { ASSETS } from '../../data/mockProfiles';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppState } from '../../services/AppStateContext';
import type {
  ContactPrivacy,
  EducationLevel,
  Gender,
  MaritalStatus,
  PhotoPrivacy,
  ProfileVisibility,
  Religion,
} from '../../types';
import { LanguageSwitcher } from '../../components/shared/LanguageSwitcher';
import { compressUploadedPhoto } from '../../utils/photoPrivacy';
import { StepProgressBar } from '../../components/ui/ProgressIndicators';
import { Button } from '../../components/ui/Button';
import { Toggle } from '../../components/ui/Checkbox';
import { TextArea, TextInput } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { RadioCard } from '../../components/ui/RadioCard';
import { Avatar } from '../../components/ui/Avatar';
import { useToast } from '../../components/ui/Toast';

export interface BiodataWizardPageProps {
  mode?: 'create' | 'edit';
}

const TOTAL_STEPS = 9; // 8 biodata steps + 1 preview step

export const BiodataWizardPage: React.FC<BiodataWizardPageProps> = ({
  mode = 'create',
}) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t, language, localize, formatNum, formatHt } = useLanguage();
  const { userBiodata, updateUserBiodata, completeOnboarding } = useAppState();
  const { showToast } = useToast();

  const initialStep = useMemo(() => {
    const raw = Number(searchParams.get('step'));
    if (Number.isInteger(raw) && raw >= 1 && raw <= TOTAL_STEPS) {
      return raw;
    }
    return 1;
  }, [searchParams]);

  const [step, setStep] = useState(initialStep);
  const [stepDirection, setStepDirection] = useState<'forward' | 'backward'>('forward');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPublishing, setIsPublishing] = useState(false);

  const selectedDivision = useMemo(
    () =>
      BANGLADESH_DIVISIONS.find((d) => d.id === userBiodata.division) ||
      BANGLADESH_DIVISIONS[0],
    [userBiodata.division]
  );

  const selectedDistrict = useMemo(
    () =>
      selectedDivision.districts.find((d) => d.id === userBiodata.district) ||
      selectedDivision.districts[0],
    [selectedDivision, userBiodata.district]
  );

  const stepMeta = [
    { key: 'basic', title: t.wizard.steps.basic },
    { key: 'education', title: t.wizard.steps.education },
    { key: 'profession', title: t.wizard.steps.profession },
    { key: 'family', title: t.wizard.steps.family },
    { key: 'religious', title: t.wizard.steps.religious },
    { key: 'lifestyle', title: t.wizard.steps.lifestyle },
    { key: 'expectations', title: t.wizard.steps.expectations },
    { key: 'photoPrivacy', title: t.wizard.steps.photoPrivacy },
    { key: 'preview', title: t.wizard.previewTitle },
  ];

  const handleDobChange = (dob: string) => {
    let computedAge = userBiodata.age;
    if (dob) {
      const birth = new Date(dob);
      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
      if (age >= 18 && age <= 75) computedAge = age;
    }
    updateUserBiodata({ dateOfBirth: dob, age: computedAge });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressUploadedPhoto(file);
      updateUserBiodata({ photoUrl: compressed });
    } catch {
      showToast(t.wizard.validation.requiredFields, 'error');
    }
  };

  const validateStep = (current: number): boolean => {
    const nextErrors: Record<string, string> = {};
    if (current === 1) {
      if (!userBiodata.fullName.trim()) nextErrors.fullName = t.common.required;
      if (!userBiodata.dateOfBirth) nextErrors.dateOfBirth = t.common.required;
    }
    if (current === 2) {
      if (!userBiodata.educationDegree.trim()) nextErrors.educationDegree = t.common.required;
      if (!userBiodata.institution.trim()) nextErrors.institution = t.common.required;
    }
    if (current === 3) {
      if (!userBiodata.professionTitle.trim()) nextErrors.professionTitle = t.common.required;
    }
    if (current === 4) {
      if (!userBiodata.guardianName.trim()) nextErrors.guardianName = t.common.required;
      if (!userBiodata.guardianPhone.trim()) nextErrors.guardianPhone = t.common.required;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      showToast(t.wizard.validation.requiredFields, 'error');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    if (step < TOTAL_STEPS) {
      setStepDirection('forward');
      setStep((s) => s + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStepDirection('backward');
      setStep((s) => s - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate(mode === 'edit' ? '/profile' : '/onboarding/account-type');
    }
  };

  const handleStepClick = (nextStep: number) => {
    if (nextStep === step) return;
    setStepDirection(nextStep > step ? 'forward' : 'backward');
    setStep(nextStep);
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    try {
      await completeOnboarding();
      showToast(t.profile.savedToast, 'success');
      navigate(mode === 'edit' ? '/profile' : '/home');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save your biodata.', 'error');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F7F4EF] pb-12">
      {/* Top sticky step bar */}
      <header className="sticky top-0 z-30 border-b border-[#E8E0D6] bg-[#F7F4EF]/95 px-4 py-3.5 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <button
            type="button"
            onClick={handleBack}
            aria-label={t.common.back}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#38252F] hover:bg-white transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex-1">
            <StepProgressBar
              currentStep={step}
              totalSteps={TOTAL_STEPS}
              stepTitles={stepMeta.map(({ title }) => title)}
              onStepClick={mode === 'edit' ? handleStepClick : undefined}
            />
          </div>
          {mode === 'edit' && (
            <button
              type="button"
              onClick={() => navigate('/home')}
              aria-label={t.wizard.exitEditMode}
              title={t.wizard.exitEditMode}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#38252F] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43]"
            >
              <Home className="h-5 w-5" />
            </button>
          )}
          <LanguageSwitcher />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-6 sm:px-6">
        {/* Step Heading & Auto-Save reassurance */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#81767A]">
              {mode === 'edit' ? t.wizard.editTitle : t.wizard.title}
            </p>
            <h1 className="mt-1 font-editorial text-2xl font-semibold text-[#762F43] sm:text-3xl">
              {stepMeta[step - 1].title}
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A6D53]">
            <Save className="h-3.5 w-3.5" />
            <span>{t.wizard.autoSaved}</span>
          </span>
        </div>

        {/* Form Card */}
        <div
          key={step}
          className={`wizard-step-enter-${stepDirection} rounded-3xl border border-[#E8E0D6] bg-white p-5 sm:p-7`}
        >
          {/* STEP 1: BASIC INFORMATION */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <span className="mb-2 block text-sm font-medium text-[#30242A]">
                  {t.wizard.fields.gender}
                </span>
                <div className="grid grid-cols-2 gap-3" role="radiogroup">
                  {(['groom', 'bride'] as Gender[]).map((g) => (
                    <RadioCard
                      key={g}
                      compact
                      selected={userBiodata.gender === g}
                      onSelect={() => updateUserBiodata({ gender: g })}
                      title={g === 'groom' ? t.wizard.fields.groom : t.wizard.fields.bride}
                    />
                  ))}
                </div>
              </div>

              <TextInput
                label={t.wizard.fields.fullName}
                requiredLabel={t.common.required}
                helperText={t.wizard.fields.fullNameHelp}
                value={userBiodata.fullName}
                onChange={(e) => updateUserBiodata({ fullName: e.target.value })}
                error={errors.fullName}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextInput
                  label={t.wizard.fields.dob}
                  type="date"
                  requiredLabel={t.common.required}
                  value={userBiodata.dateOfBirth}
                  onChange={(e) => handleDobChange(e.target.value)}
                  helperText={`${t.biodata.labels.age}: ${formatNum(userBiodata.age)} ${t.common.years}`}
                  error={errors.dateOfBirth}
                />

                <Select
                  label={t.wizard.fields.height}
                  requiredLabel={t.common.required}
                  value={String(userBiodata.heightCm)}
                  onChange={(val) => updateUserBiodata({ heightCm: Number(val) })}
                  options={HEIGHT_OPTIONS.map((h) => ({
                    value: String(h.cm),
                    label: language === 'bn' ? h.labelBn : h.label,
                  }))}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Select
                  label={t.wizard.fields.bloodGroup}
                  optionalLabel={t.common.optional}
                  value={userBiodata.bloodGroup}
                  onChange={(val) => updateUserBiodata({ bloodGroup: val })}
                  options={BLOOD_GROUPS.map((bg) => ({ value: bg, label: bg }))}
                />

                <Select
                  label={t.wizard.fields.maritalStatus}
                  requiredLabel={t.common.required}
                  value={userBiodata.maritalStatus}
                  onChange={(val) =>
                    updateUserBiodata({ maritalStatus: val as MaritalStatus })
                  }
                  options={(
                    ['unmarried', 'divorced', 'widowed'] as MaritalStatus[]
                  ).map((m) => ({
                    value: m,
                    label: t.enums.maritalStatus[m],
                  }))}
                />

                <Select
                  label={t.wizard.fields.religion}
                  requiredLabel={t.common.required}
                  value={userBiodata.religion}
                  onChange={(val) => updateUserBiodata({ religion: val as Religion })}
                  options={(
                    ['islam', 'hinduism', 'christianity', 'buddhism'] as Religion[]
                  ).map((r) => ({
                    value: r,
                    label: t.enums.religion[r],
                  }))}
                />
              </div>

              {/* Bangladesh Location Cascade */}
              <div className="grid grid-cols-1 gap-4 border-t border-[#F1EAE1] pt-5 sm:grid-cols-3">
                <Select
                  label={t.wizard.fields.division}
                  requiredLabel={t.common.required}
                  value={userBiodata.division}
                  onChange={(divId) => {
                    const div =
                      BANGLADESH_DIVISIONS.find((d) => d.id === divId) ||
                      BANGLADESH_DIVISIONS[0];
                    const firstDist = div.districts[0];
                    updateUserBiodata({
                      division: div.id,
                      district: firstDist.id,
                      upazila: firstDist.upazilas[0].en,
                    });
                  }}
                  options={BANGLADESH_DIVISIONS.map((d) => ({
                    value: d.id,
                    label: localize(d.name),
                  }))}
                />

                <Select
                  label={t.wizard.fields.district}
                  requiredLabel={t.common.required}
                  value={userBiodata.district}
                  onChange={(distId) => {
                    const dist =
                      selectedDivision.districts.find((d) => d.id === distId) ||
                      selectedDivision.districts[0];
                    updateUserBiodata({
                      district: dist.id,
                      upazila: dist.upazilas[0].en,
                    });
                  }}
                  options={selectedDivision.districts.map((dist) => ({
                    value: dist.id,
                    label: localize(dist.name),
                  }))}
                />

                <Select
                  label={t.wizard.fields.upazila}
                  optionalLabel={t.common.optional}
                  value={userBiodata.upazila}
                  onChange={(val) => updateUserBiodata({ upazila: val })}
                  options={selectedDistrict.upazilas.map((u) => ({
                    value: u.en,
                    label: localize(u),
                  }))}
                />
              </div>
            </div>
          )}

          {/* STEP 2: EDUCATION */}
          {step === 2 && (
            <div className="space-y-5">
              <Select
                label={t.wizard.fields.educationLevel}
                requiredLabel={t.common.required}
                value={userBiodata.educationLevel}
                onChange={(val) =>
                  updateUserBiodata({ educationLevel: val as EducationLevel })
                }
                options={(
                  [
                    'ssc',
                    'hsc',
                    'diploma',
                    'honours',
                    'masters',
                    'mbbs',
                    'phd',
                    'kamil',
                    'other',
                  ] as EducationLevel[]
                ).map((lvl) => ({
                  value: lvl,
                  label: t.enums.education[lvl],
                }))}
              />

              <TextInput
                label={t.wizard.fields.educationDegree}
                requiredLabel={t.common.required}
                placeholder="e.g. MBA in Finance / B.Sc. in CSE"
                value={userBiodata.educationDegree}
                onChange={(e) => updateUserBiodata({ educationDegree: e.target.value })}
                error={errors.educationDegree}
              />

              <TextInput
                label={t.wizard.fields.institution}
                requiredLabel={t.common.required}
                placeholder="e.g. University of Dhaka / BUET"
                value={userBiodata.institution}
                onChange={(e) => updateUserBiodata({ institution: e.target.value })}
                error={errors.institution}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextInput
                  label={t.wizard.fields.sscYear}
                  optionalLabel={t.common.optional}
                  placeholder="2013"
                  value={userBiodata.sscYear}
                  onChange={(e) => updateUserBiodata({ sscYear: e.target.value })}
                />
                <TextInput
                  label={t.wizard.fields.hscYear}
                  optionalLabel={t.common.optional}
                  placeholder="2015"
                  value={userBiodata.hscYear}
                  onChange={(e) => updateUserBiodata({ hscYear: e.target.value })}
                />
              </div>
            </div>
          )}

          {/* STEP 3: PROFESSION */}
          {step === 3 && (
            <div className="space-y-5">
              <Select
                label={t.wizard.fields.professionCategory}
                requiredLabel={t.common.required}
                value={userBiodata.professionCategory}
                onChange={(val) => updateUserBiodata({ professionCategory: val })}
                options={PROFESSION_CATEGORIES.map((cat) => ({
                  value: cat.id,
                  label: localize(cat.label),
                }))}
              />

              <TextInput
                label={t.wizard.fields.professionTitle}
                requiredLabel={t.common.required}
                placeholder="e.g. Lecturer / Medical Officer / Senior Engineer"
                value={userBiodata.professionTitle}
                onChange={(e) => updateUserBiodata({ professionTitle: e.target.value })}
                error={errors.professionTitle}
              />

              <TextInput
                label={t.wizard.fields.organization}
                optionalLabel={t.common.optional}
                placeholder="e.g. City Bank PLC, Dhaka"
                value={userBiodata.organization}
                onChange={(e) => updateUserBiodata({ organization: e.target.value })}
              />
            </div>
          )}

          {/* STEP 4: FAMILY BACKGROUND & GUARDIAN */}
          {step === 4 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextInput
                  label={t.wizard.fields.fatherOccupation}
                  optionalLabel={t.common.optional}
                  value={userBiodata.fatherOccupation}
                  onChange={(e) => updateUserBiodata({ fatherOccupation: e.target.value })}
                />
                <TextInput
                  label={t.wizard.fields.motherOccupation}
                  optionalLabel={t.common.optional}
                  value={userBiodata.motherOccupation}
                  onChange={(e) => updateUserBiodata({ motherOccupation: e.target.value })}
                />
              </div>

              <TextInput
                label={t.wizard.fields.siblingsCount}
                optionalLabel={t.common.optional}
                value={userBiodata.siblingsCount}
                onChange={(e) => updateUserBiodata({ siblingsCount: e.target.value })}
              />

              <TextArea
                label={t.wizard.fields.familyValues}
                optionalLabel={t.common.optional}
                value={userBiodata.familyValues}
                onChange={(e) => updateUserBiodata({ familyValues: e.target.value })}
              />

              <div className="space-y-4 border-t border-[#F1EAE1] pt-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextInput
                    label={t.wizard.fields.guardianName}
                    requiredLabel={t.common.required}
                    value={userBiodata.guardianName}
                    onChange={(e) => updateUserBiodata({ guardianName: e.target.value })}
                    error={errors.guardianName}
                  />
                  <TextInput
                    label={t.wizard.fields.guardianPhone}
                    requiredLabel={t.common.required}
                    helperText={t.wizard.fields.guardianPhoneHelp}
                    value={userBiodata.guardianPhone}
                    onChange={(e) => updateUserBiodata({ guardianPhone: e.target.value })}
                    error={errors.guardianPhone}
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: RELIGIOUS PRACTICES */}
          {step === 5 && (
            <div className="space-y-5">
              <div>
                <span className="mb-2 block text-sm font-medium text-[#30242A]">
                  {t.wizard.fields.religiousPracticeLevel}
                </span>
                <div className="space-y-2.5" role="radiogroup">
                  {(['practicing', 'moderate', 'traditional'] as const).map((lvl) => (
                    <RadioCard
                      key={lvl}
                      compact
                      selected={userBiodata.religiousPracticeLevel === lvl}
                      onSelect={() => updateUserBiodata({ religiousPracticeLevel: lvl })}
                      title={t.enums.religiousPractice[lvl]}
                    />
                  ))}
                </div>
              </div>

              <TextInput
                label={t.wizard.fields.prayerHabit}
                optionalLabel={t.common.optional}
                value={userBiodata.prayerHabit}
                onChange={(e) => updateUserBiodata({ prayerHabit: e.target.value })}
              />

              <TextArea
                label={t.wizard.fields.religiousNotes}
                optionalLabel={t.common.optional}
                value={userBiodata.religiousNotes}
                onChange={(e) => updateUserBiodata({ religiousNotes: e.target.value })}
              />
            </div>
          )}

          {/* STEP 6: LIFESTYLE */}
          {step === 6 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextInput
                  label={t.wizard.fields.dietaryPreference}
                  optionalLabel={t.common.optional}
                  value={userBiodata.dietaryPreference}
                  onChange={(e) => updateUserBiodata({ dietaryPreference: e.target.value })}
                />
                <TextInput
                  label={t.wizard.fields.smokingHabit}
                  optionalLabel={t.common.optional}
                  value={userBiodata.smokingHabit}
                  onChange={(e) => updateUserBiodata({ smokingHabit: e.target.value })}
                />
              </div>

              <TextArea
                label={t.wizard.fields.lifestyleNotes}
                optionalLabel={t.common.optional}
                value={userBiodata.lifestyleNotes}
                onChange={(e) => updateUserBiodata({ lifestyleNotes: e.target.value })}
              />

              <TextArea
                label={t.wizard.fields.aboutMe}
                optionalLabel={t.common.optional}
                helperText={t.wizard.fields.aboutMeHelp}
                rows={4}
                value={userBiodata.aboutMe}
                onChange={(e) => updateUserBiodata({ aboutMe: e.target.value })}
              />
            </div>
          )}

          {/* STEP 7: PARTNER EXPECTATIONS */}
          {step === 7 && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <TextInput
                  label={t.wizard.fields.partnerAgeMin}
                  type="number"
                  min={18}
                  max={60}
                  value={String(userBiodata.partnerAgeMin)}
                  onChange={(e) =>
                    updateUserBiodata({ partnerAgeMin: Number(e.target.value) || 20 })
                  }
                />
                <TextInput
                  label={t.wizard.fields.partnerAgeMax}
                  type="number"
                  min={18}
                  max={65}
                  value={String(userBiodata.partnerAgeMax)}
                  onChange={(e) =>
                    updateUserBiodata({ partnerAgeMax: Number(e.target.value) || 35 })
                  }
                />
              </div>

              <TextInput
                label={t.wizard.fields.partnerLocationPref}
                optionalLabel={t.common.optional}
                value={userBiodata.partnerLocationPref}
                onChange={(e) =>
                  updateUserBiodata({ partnerLocationPref: e.target.value })
                }
              />

              <TextArea
                label={t.wizard.fields.partnerExpectations}
                optionalLabel={t.common.optional}
                rows={4}
                value={userBiodata.partnerExpectations}
                onChange={(e) =>
                  updateUserBiodata({ partnerExpectations: e.target.value })
                }
              />
            </div>
          )}

          {/* STEP 8: PHOTOGRAPH & PRIVACY */}
          {step === 8 && (
            <div className="space-y-6">
              <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#EFE9DF] bg-[#FAF7F2] p-5 sm:flex-row">
                <Avatar
                  src={userBiodata.photoUrl}
                  alt={userBiodata.fullName}
                  size="xl"
                  blurred={userBiodata.photoPrivacy === 'on_request'}
                />
                <div className="flex-1 text-center sm:text-left">
                  <p className="text-sm font-semibold text-[#30242A]">
                    {t.wizard.fields.choosePhoto}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#81767A]">
                    {t.wizard.fields.choosePhotoHelp}
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                    <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-[#762F43]/40 bg-white px-4 py-2 text-xs font-semibold text-[#762F43] hover:bg-[#F6ECEF]">
                      <Camera className="h-3.5 w-3.5" />
                      <span>Upload photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={handlePhotoUpload}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        updateUserBiodata({
                          photoUrl:
                            userBiodata.gender === 'bride' ? ASSETS.nusrat : ASSETS.rafiqur,
                        })
                      }
                      className="min-h-[40px] rounded-full px-3 text-xs font-medium text-[#81767A] hover:text-[#30242A]"
                    >
                      Use demo portrait
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <span className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-[#38252F]">
                  <Eye className="h-4 w-4 text-[#762F43]" />
                  {t.wizard.fields.photoPrivacy}
                </span>
                <div className="space-y-2.5" role="radiogroup">
                  {(['everyone', 'verified_only', 'on_request'] as PhotoPrivacy[]).map(
                    (opt) => (
                      <RadioCard
                        key={opt}
                        compact
                        selected={userBiodata.photoPrivacy === opt}
                        onSelect={() => updateUserBiodata({ photoPrivacy: opt })}
                        title={t.profile.photoOptions[opt]}
                      />
                    )
                  )}
                </div>
              </div>

              <div>
                <span className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-[#38252F]">
                  <Lock className="h-4 w-4 text-[#762F43]" />
                  {t.wizard.fields.contactPrivacy}
                </span>
                <div className="space-y-2.5" role="radiogroup">
                  {(['accepted_only', 'guardian_only', 'private'] as ContactPrivacy[]).map(
                    (opt) => (
                      <RadioCard
                        key={opt}
                        compact
                        selected={userBiodata.contactPrivacy === opt}
                        onSelect={() => updateUserBiodata({ contactPrivacy: opt })}
                        title={t.profile.contactOptions[opt]}
                      />
                    )
                  )}
                </div>
              </div>

              <div className="space-y-4 border-t border-[#F1EAE1] pt-5">
                <Select
                  label={t.profile.profileVisibility}
                  helperText={t.profile.profileVisibilityDesc}
                  value={userBiodata.profileVisibility ?? 'visible'}
                  onChange={(val) =>
                    updateUserBiodata({ profileVisibility: val as ProfileVisibility })
                  }
                  options={[
                    { value: 'visible', label: t.profile.visibilityOptions.visible },
                    { value: 'matches_only', label: t.profile.visibilityOptions.matches_only },
                    { value: 'paused', label: t.profile.visibilityOptions.paused },
                  ]}
                />

                <div className="divide-y divide-[#F1EAE1] rounded-2xl border border-[#EFE9DF] bg-[#FAF7F2]/60 px-4">
                  <Toggle
                    checked={userBiodata.requireLoginForPhoto}
                    onChange={(checked) =>
                      updateUserBiodata({ requireLoginForPhoto: checked })
                    }
                    label={t.profile.requireLoginForPhoto}
                    description={t.profile.requireLoginForPhotoDesc}
                  />
                  <Toggle
                    checked={userBiodata.discoverableInSearch ?? true}
                    onChange={(checked) =>
                      updateUserBiodata({ discoverableInSearch: checked })
                    }
                    label={t.profile.discoverable}
                    description={t.profile.discoverableDesc}
                  />
                  <Toggle
                    checked={userBiodata.showGuardianContactFirst ?? true}
                    onChange={(checked) =>
                      updateUserBiodata({ showGuardianContactFirst: checked })
                    }
                    label={t.profile.guardianFirst}
                    description={t.profile.guardianFirstDesc}
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 9: FINAL BIODATA PREVIEW */}
          {step === 9 && (
            <div className="space-y-6">
              <p className="text-sm leading-relaxed text-[#6E6166]">
                {t.wizard.previewSubtitle}
              </p>

              <div className="rounded-2xl border border-[#EFE9DF] bg-[#FAF7F2] p-5">
                <div className="flex items-center gap-4">
                  <Avatar
                    src={userBiodata.photoUrl}
                    alt={userBiodata.fullName}
                    size="xl"
                  />
                  <div className="min-w-0">
                    <h2 className="font-editorial text-2xl font-semibold text-[#30242A]">
                      {userBiodata.fullName},{' '}
                      <span className="tabular-nums font-sans">
                        {formatNum(userBiodata.age)}
                      </span>
                    </h2>
                    <p className="mt-1 text-sm text-[#6E6166]">
                      {localize(selectedDistrict.name)}, {localize(selectedDivision.name)}
                    </p>
                    <p className="mt-1 text-xs text-[#81767A]">
                      {formatHt(userBiodata.heightCm)} · {userBiodata.bloodGroup} ·{' '}
                      {t.enums.maritalStatus[userBiodata.maritalStatus]}
                    </p>
                  </div>
                </div>

                <dl className="mt-5 space-y-2.5 border-t border-[#E8E0D6] pt-4 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#81767A]">{t.biodata.labels.qualification}</dt>
                    <dd className="text-right font-medium text-[#30242A]">
                      {userBiodata.educationDegree} ({userBiodata.institution})
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#81767A]">{t.biodata.labels.profession}</dt>
                    <dd className="text-right font-medium text-[#30242A]">
                      {userBiodata.professionTitle}
                      {userBiodata.organization ? `, ${userBiodata.organization}` : ''}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#81767A]">{t.biodata.labels.guardian}</dt>
                    <dd className="text-right font-medium text-[#30242A]">
                      {userBiodata.guardianName}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#81767A]">{t.profile.profileVisibility}</dt>
                    <dd className="text-right font-medium text-[#30242A]">
                      {t.profile.visibilityOptions[userBiodata.profileVisibility ?? 'visible']}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#81767A]">{t.profile.requireLoginForPhoto}</dt>
                    <dd className="text-right font-medium text-[#30242A]">
                      {userBiodata.requireLoginForPhoto
                        ? t.profile.requireLoginEnabled
                        : t.profile.requireLoginDisabled}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#81767A]">{t.profile.photoPrivacy}</dt>
                    <dd className="text-right font-medium text-[#30242A]">
                      {t.profile.photoOptions[userBiodata.photoPrivacy]}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#81767A]">{t.profile.contactPrivacy}</dt>
                    <dd className="text-right font-medium text-[#30242A]">
                      {t.profile.contactOptions[userBiodata.contactPrivacy]}
                    </dd>
                  </div>
                </dl>

                {userBiodata.aboutMe && (
                  <p className="mt-4 border-t border-[#E8E0D6] pt-4 text-sm leading-relaxed text-[#4E4147]">
                    {userBiodata.aboutMe}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="mt-6 flex items-center justify-between gap-3">
          <Button variant="secondary" onClick={handleBack}>
            {t.common.back}
          </Button>

          {step < TOTAL_STEPS ? (
            <Button
              variant="primary"
              rightIcon={<ArrowRight className="h-4 w-4" />}
              onClick={handleNext}
              className="flex-1 sm:flex-none sm:min-w-[190px]"
            >
              {t.common.continue}
            </Button>
          ) : (
            <Button
              variant="primary"
              rightIcon={<CheckCircle2 className="h-4.5 w-4.5" />}
              onClick={handlePublish}
              disabled={isPublishing}
              className="flex-1 sm:flex-none sm:min-w-[220px]"
            >
              {t.wizard.publishBiodata}
            </Button>
          )}
        </div>
      </main>
    </div>
  );
};
