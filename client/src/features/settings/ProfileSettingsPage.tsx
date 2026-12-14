import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  CircleAlert,
  Clock3,
  Edit3,
  Eye,
  Globe,
  Lock,
  LogOut,
  Phone,
  ShieldCheck,
  ShieldAlert,
  Smartphone,
  UserX,
} from 'lucide-react';
import { BANGLADESH_DIVISIONS } from '../../data/bangladeshLocations';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppState } from '../../services/AppStateContext';
import type { ContactPrivacy, PhotoPrivacy, ProfileVisibility } from '../../types';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Toggle } from '../../components/ui/Checkbox';
import { Modal } from '../../components/ui/Modal';
import { ProfileCompletionCard } from '../../components/shared/ProfileCompletionCard';
import { VerificationBadge } from '../../components/ui/VerificationBadge';
import { LanguageSwitcher } from '../../components/shared/LanguageSwitcher';
import { PWAInstallButton } from '../../components/shared/PWAInstallButton';
import { useToast } from '../../components/ui/Toast';

export const ProfileSettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { t, localize, formatNum, formatHt } = useLanguage();
  const {
    apiConnected,
    auth,
    logout,
    refreshFromServer,
    userBiodata,
    biodataReview,
    accountSuspended,
    suspensionNote,
    privacy,
    updatePrivacy,
    blockedIds,
    unblockProfile,
    getProfileById,
  } = useAppState();
  const { showToast } = useToast();

  const [previewOpen, setPreviewOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  useEffect(() => {
    if (apiConnected) void refreshFromServer();
  }, [apiConnected, refreshFromServer]);

  const divisionObj = BANGLADESH_DIVISIONS.find((d) => d.id === userBiodata.division);
  const districtObj = divisionObj?.districts.find((d) => d.id === userBiodata.district);

  const handlePrivacyUpdate = (patch: Partial<typeof privacy>) => {
    updatePrivacy(patch);
    showToast(t.profile.savedToast, 'success');
  };

  const handleLogout = () => {
    setLogoutOpen(false);
    logout();
    navigate('/');
  };

  const reviewPresentation = {
    approved: {
      label: 'Biodata approved',
      description: 'An administrator reviewed and approved your biodata.',
      icon: BadgeCheck,
      className: 'border-[#CFE2D1] bg-[#F1F7F1] text-[#3D6F48]',
    },
    rejected: {
      label: 'Changes requested',
      description: 'Please update your biodata using the moderator feedback below, then submit it again.',
      icon: CircleAlert,
      className: 'border-[#EACACA] bg-[#FFF5F4] text-[#8D3434]',
    },
    pending: {
      label: 'Biodata under review',
      description: 'Your latest biodata changes are waiting for an administrator to review.',
      icon: Clock3,
      className: 'border-[#EADBC8] bg-[#FFFCF7] text-[#8A641D]',
    },
    unreviewed: {
      label: 'Not reviewed yet',
      description: 'Your biodata has not yet been reviewed by an administrator.',
      icon: Clock3,
      className: 'border-[#E8E0D6] bg-[#FBF9F6] text-[#65585D]',
    },
  }[biodataReview.status];
  const ReviewIcon = reviewPresentation.icon;

  return (
    <div className="space-y-6 py-5 lg:py-8">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#38252F] sm:text-3xl">
            {t.profile.title}
          </h1>
          <p className="mt-1 text-sm text-[#81767A]">{t.common.demoNotice}</p>
        </div>
        <div className="lg:hidden">
          <LanguageSwitcher />
        </div>
      </header>

      {/* My Biodata Hero Summary */}
      <section className="rounded-3xl border border-[#E8E0D6] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar
              src={userBiodata.photoUrl}
              alt={userBiodata.fullName}
              size="xl"
              blurred={privacy.photoPrivacy === 'on_request'}
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#762F43]">{t.profile.myBiodata}</p>
              <h2 className="mt-0.5 truncate font-editorial text-2xl font-semibold text-[#30242A]">
                {userBiodata.fullName},{' '}
                <span className="tabular-nums font-sans">{formatNum(userBiodata.age)}</span>
              </h2>
              <p className="mt-0.5 text-xs text-[#6E6166] sm:text-sm">
                {userBiodata.professionTitle}
                {districtObj ? ` · ${localize(districtObj.name)}` : ''}
              </p>
            </div>
          </div>

          <ProfileCompletionCard variant="compact" />
        </div>

        <div className="mt-5 flex flex-wrap gap-3 border-t border-[#EFE9DF] pt-5">
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Edit3 className="h-4 w-4" />}
            onClick={() => navigate('/profile/edit')}
          >
            {t.profile.editBiodata}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Eye className="h-4 w-4" />}
            onClick={() => setPreviewOpen(true)}
          >
            {t.profile.previewBiodata}
          </Button>
        </div>
      </section>

      {accountSuspended && (
        <section
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#EACACA] bg-[#FFF5F4] p-4 text-[#8D3434]"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold">Account suspended</h2>
            <p className="mt-1 text-sm leading-relaxed">
              An administrator has suspended your account. Your biodata review result is shown separately below.
            </p>
            {suspensionNote && (
              <div className="mt-3 rounded-xl border border-current/15 bg-white/70 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide">Suspension note</p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{suspensionNote}</p>
              </div>
            )}
          </div>
        </section>
      )}

      <section
        aria-live="polite"
        className={`rounded-2xl border p-4 sm:flex sm:items-start sm:gap-3 ${reviewPresentation.className}`}
      >
        <ReviewIcon className="mb-2 h-5 w-5 shrink-0 sm:mb-0" />
        <div>
          <h2 className="text-sm font-semibold">{reviewPresentation.label}</h2>
          <p className="mt-1 text-sm leading-relaxed">{reviewPresentation.description}</p>
          {biodataReview.note && (
            <div className="mt-3 rounded-xl border border-current/15 bg-white/70 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide">Moderator note</p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{biodataReview.note}</p>
            </div>
          )}
          {biodataReview.updatedAt && (
            <p className="mt-2 text-xs opacity-80">
              Updated {new Date(biodataReview.updatedAt).toLocaleString()}
            </p>
          )}
        </div>
      </section>

      {/* Trust & Verification Transparency */}
      <section className="rounded-3xl border border-[#E8E0D6] bg-white p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#4A6D53]" />
          <h2 className="font-editorial text-xl font-semibold text-[#38252F]">
            {t.profile.verificationSection}
          </h2>
        </div>
        <VerificationBadge
          verification={{
            identityVerified: false,
            biodataReviewed: biodataReview.status === 'approved',
            phoneVerified: true,
          }}
          variant="detailed"
        />
      </section>

      {/* Privacy & Visibility Settings */}
      <section className="rounded-3xl border border-[#E8E0D6] bg-white p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2.5">
          <Lock className="h-5 w-5 text-[#762F43]" />
          <h2 className="font-editorial text-xl font-semibold text-[#38252F]">
            {t.profile.privacySection}
          </h2>
        </div>

        <div className="space-y-5">
          <Select
            label={t.profile.profileVisibility}
            helperText={t.profile.profileVisibilityDesc}
            value={privacy.profileVisibility}
            onChange={(val) =>
              handlePrivacyUpdate({ profileVisibility: val as ProfileVisibility })
            }
            options={[
              { value: 'visible', label: t.profile.visibilityOptions.visible },
              { value: 'matches_only', label: t.profile.visibilityOptions.matches_only },
              { value: 'paused', label: t.profile.visibilityOptions.paused },
            ]}
          />

          <Select
            label={t.profile.photoPrivacy}
            helperText={t.profile.photoPrivacyDesc}
            value={privacy.photoPrivacy}
            onChange={(val) =>
              handlePrivacyUpdate({ photoPrivacy: val as PhotoPrivacy })
            }
            options={[
              { value: 'everyone', label: t.profile.photoOptions.everyone },
              { value: 'verified_only', label: t.profile.photoOptions.verified_only },
              { value: 'on_request', label: t.profile.photoOptions.on_request },
            ]}
          />

          <Select
            label={t.profile.contactPrivacy}
            helperText={t.profile.contactPrivacyDesc}
            value={privacy.contactPrivacy}
            onChange={(val) =>
              handlePrivacyUpdate({ contactPrivacy: val as ContactPrivacy })
            }
            options={[
              { value: 'accepted_only', label: t.profile.contactOptions.accepted_only },
              { value: 'guardian_only', label: t.profile.contactOptions.guardian_only },
              { value: 'private', label: t.profile.contactOptions.private },
            ]}
          />

          <div className="divide-y divide-[#F1EAE1] border-t border-[#EFE9DF] pt-2">
            <Toggle
              checked={privacy.requireLoginForPhoto}
              onChange={(checked) =>
                handlePrivacyUpdate({ requireLoginForPhoto: checked })
              }
              label={t.profile.requireLoginForPhoto}
              description={t.profile.requireLoginForPhotoDesc}
            />
            <Toggle
              checked={privacy.discoverableInSearch}
              onChange={(checked) =>
                handlePrivacyUpdate({ discoverableInSearch: checked })
              }
              label={t.profile.discoverable}
              description={t.profile.discoverableDesc}
            />
            <Toggle
              checked={privacy.showGuardianContactFirst}
              onChange={(checked) =>
                handlePrivacyUpdate({ showGuardianContactFirst: checked })
              }
              label={t.profile.guardianFirst}
              description={t.profile.guardianFirstDesc}
            />
          </div>
        </div>
      </section>

      {/* Language & PWA App Settings */}
      <section className="rounded-3xl border border-[#E8E0D6] bg-white p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <Globe className="h-5 w-5 text-[#762F43]" />
          <h2 className="font-editorial text-xl font-semibold text-[#38252F]">
            {t.profile.preferencesSection}
          </h2>
        </div>

        <div className="divide-y divide-[#F1EAE1]">
          <div className="flex flex-wrap items-center justify-between gap-4 py-3.5">
            <div>
              <p className="text-sm font-medium text-[#30242A]">
                {t.profile.languageLabel}
              </p>
              <p className="mt-0.5 text-xs text-[#81767A]">{t.profile.languageDesc}</p>
            </div>
            <LanguageSwitcher />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 py-3.5">
            <div className="flex items-start gap-3">
              <Smartphone className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#762F43]" />
              <div>
                <p className="text-sm font-medium text-[#30242A]">
                  {t.profile.pwaSection}
                </p>
                <p className="mt-0.5 text-xs text-[#81767A]">{t.profile.pwaDesc}</p>
              </div>
            </div>
            <PWAInstallButton compact />
          </div>
        </div>
      </section>

      {/* Blocked Profiles */}
      <section className="rounded-3xl border border-[#E8E0D6] bg-white p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <UserX className="h-5 w-5 text-[#762F43]" />
          <h2 className="font-editorial text-xl font-semibold text-[#38252F]">
            {t.profile.blockedSection}
          </h2>
        </div>

        {blockedIds.length === 0 ? (
          <p className="text-sm text-[#81767A]">{t.profile.noBlocked}</p>
        ) : (
          <div className="divide-y divide-[#F1EAE1]">
            {blockedIds.map((id) => {
              const p = getProfileById(id);
              if (!p) return null;
              return (
                <div key={id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar src={p.photos[0]} alt={localize(p.name)} size="sm" blurred />
                    <div>
                      <p className="text-sm font-medium text-[#30242A]">
                        {localize(p.privacyDisplayName)}
                      </p>
                      <p className="text-xs text-[#81767A]">{p.code}</p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      unblockProfile(id);
                      showToast(t.profile.savedToast, 'info');
                    }}
                  >
                    {t.profile.unblock}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Account & Logout */}
      <section className="rounded-3xl border border-[#E8E0D6] bg-white p-5 sm:p-6">
        <h2 className="font-editorial text-xl font-semibold text-[#38252F]">
          {t.profile.accountSection}
        </h2>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F7F4EF] text-[#762F43]">
              <Phone className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-xs text-[#81767A]">{t.profile.phoneRegistered}</p>
              <p className="tabular-nums text-sm font-semibold text-[#30242A]">
                {auth.phone}
              </p>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            leftIcon={<LogOut className="h-4 w-4" />}
            onClick={() => setLogoutOpen(true)}
          >
            {t.profile.logout}
          </Button>
        </div>
      </section>

      {/* My Biodata Preview Modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={t.profile.myBiodata}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setPreviewOpen(false)}>
              {t.common.close}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setPreviewOpen(false);
                navigate('/profile/edit');
              }}
            >
              {t.profile.editBiodata}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar src={userBiodata.photoUrl} alt={userBiodata.fullName} size="lg" />
            <div>
              <h3 className="font-editorial text-xl font-semibold text-[#30242A]">
                {userBiodata.fullName},{' '}
                <span className="tabular-nums font-sans">{formatNum(userBiodata.age)}</span>
              </h3>
              <p className="text-xs text-[#81767A]">
                {formatHt(userBiodata.heightCm)} · {userBiodata.bloodGroup} ·{' '}
                {t.enums.maritalStatus[userBiodata.maritalStatus]}
              </p>
            </div>
          </div>
          {userBiodata.aboutMe && (
            <p className="text-sm leading-relaxed text-[#4E4147]">{userBiodata.aboutMe}</p>
          )}
          <dl className="divide-y divide-[#F2ECE3] text-sm">
            <div className="flex justify-between gap-4 py-2">
              <dt className="text-[#81767A]">{t.biodata.labels.qualification}</dt>
              <dd className="text-right font-medium text-[#30242A]">
                {userBiodata.educationDegree}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2">
              <dt className="text-[#81767A]">{t.biodata.labels.institution}</dt>
              <dd className="text-right font-medium text-[#30242A]">
                {userBiodata.institution}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2">
              <dt className="text-[#81767A]">{t.biodata.labels.profession}</dt>
              <dd className="text-right font-medium text-[#30242A]">
                {userBiodata.professionTitle}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2">
              <dt className="text-[#81767A]">{t.biodata.labels.guardian}</dt>
              <dd className="text-right font-medium text-[#30242A]">
                {userBiodata.guardianName}
              </dd>
            </div>
          </dl>
        </div>
      </Modal>

      {/* Logout Confirmation Modal */}
      <Modal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        title={t.profile.logoutConfirmTitle}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setLogoutOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button variant="primary" size="sm" onClick={handleLogout}>
              {t.profile.logout}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-[#5C4E54]">
          {t.profile.logoutConfirmDesc}
        </p>
      </Modal>
    </div>
  );
};
