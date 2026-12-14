import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Check,
  Flag,
  GraduationCap,
  Heart,
  Home as HomeIcon,
  Lock,
  LogIn,
  MapPin,
  MessageCircle,
  MoreVertical,
  Moon,
  Phone,
  Share2,
  ShieldAlert,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppState } from '../../services/AppStateContext';
import { resolvePhotoProtection } from '../../utils/photoPrivacy';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { VerificationBadge } from '../../components/ui/VerificationBadge';
import {
  BiodataKeyValue,
  BiodataSectionCard,
} from '../../components/shared/BiodataSectionCard';
import { ReportProfileModal } from '../../components/shared/ReportBlockModal';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/Toast';

export const BiodataDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { t, localize, formatNum, formatHt } = useLanguage();
  const {
    auth,
    getProfileById,
    loadProfileById,
    shortlistedIds,
    toggleShortlist,
    getInterestForProfile,
    sendInterest,
    blockProfile,
    reportProfile,
    ensureConversationForProfile,
  } = useAppState();
  const { showToast } = useToast();

  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [blockConfirmOpen, setBlockConfirmOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);

  const profile = id ? getProfileById(id) : undefined;

  useEffect(() => {
    if (!id || profile) return;
    let cancelled = false;
    setIsLoadingProfile(true);
    void loadProfileById(id).finally(() => {
      if (!cancelled) setIsLoadingProfile(false);
    });
    return () => {
      cancelled = true;
    };
  }, [id, profile, loadProfileById]);

  if (!profile) {
    if (isLoadingProfile) {
      return (
        <div role="status" aria-label={t.common.loading} className="space-y-5 py-5">
          <span className="sr-only">{t.common.loading}</span>
          <Skeleton className="h-10 w-28 rounded-full" />
          <div className="grid gap-5 lg:grid-cols-[minmax(260px,0.8fr)_1.2fr]">
            <Skeleton className="aspect-[4/5] w-full rounded-3xl" />
            <div className="space-y-5">
              <div className="space-y-3 rounded-3xl border border-[#E8E0D6] bg-white p-5">
                <Skeleton className="h-7 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="mt-4 h-20 w-full" />
                <div className="flex gap-2">
                  <Skeleton className="h-10 flex-1 rounded-full" />
                  <Skeleton className="h-10 w-12 rounded-full" />
                </div>
              </div>
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="space-y-3 rounded-3xl border border-[#E8E0D6] bg-white p-5">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="py-10">
        <EmptyState
          icon={<User className="h-6 w-6" />}
          title={t.common.noResults}
          description={t.common.tryAdjustingFilters}
          action={
            <Button variant="primary" onClick={() => navigate('/discover')}>
              {t.nav.discover}
            </Button>
          }
        />
      </div>
    );
  }

  const isShortlisted = shortlistedIds.includes(profile.id);
  const interest = getInterestForProfile(profile.id);
  const isConnected = interest?.status === 'accepted';
  const photoProtection = resolvePhotoProtection(profile, {
    isAuthenticated: auth.isAuthenticated,
    isConnected,
  });
  const photoBlurred = photoProtection.blurred;
  const primaryPhoto = photoProtection.photos[0];
  const loginRedirectUrl = `/auth/login?redirect=${encodeURIComponent(location.pathname)}`;

  const photoNoticeText =
    photoProtection.reason === 'login_required'
      ? t.biodata.loginToViewPhoto
      : photoProtection.reason === 'verified_only'
        ? t.biodata.verifiedOnlyPhotoNotice
        : t.biodata.photoProtectedNotice;

  const displayName =
    profile.photoPrivacy === 'on_request' && !isConnected
      ? localize(profile.privacyDisplayName)
      : localize(profile.name);

  const requireLoginPrompt = () => {
    showToast(t.biodata.signInRequiredAction, 'info');
    navigate(loginRedirectUrl);
  };

  const handleShortlist = () => {
    if (!auth.isAuthenticated) {
      requireLoginPrompt();
      return;
    }
    const added = toggleShortlist(profile.id);
    showToast(
      added ? t.interests.toastShortlisted : t.interests.toastRemovedShortlist,
      'info'
    );
  };

  const handleSendInterest = () => {
    if (!auth.isAuthenticated) {
      requireLoginPrompt();
      return;
    }
    if (interest) return;
    sendInterest(profile.id);
    showToast(t.interests.toastSent, 'success');
  };

  const handleOpenChat = () => {
    const convId = ensureConversationForProfile(profile.id);
    navigate(`/messages?chat=${convId}`);
  };

  const handleShareBiodata = async () => {
    setMenuOpen(false);
    const shareUrl = window.location.href;
    const shareText = `${displayName}, ${formatNum(profile.age)} (${profile.code}) — ${localize(
      profile.currentLocation
    )} | ${t.biodata.shareTitle}`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${displayName} — ${t.biodata.shareTitle}`,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      showToast(t.biodata.shareCopied, 'success');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = `${shareText}\n${shareUrl}`;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      showToast(t.biodata.shareCopied, 'success');
    }
  };

  const handleConfirmBlock = () => {
    blockProfile(profile.id);
    setBlockConfirmOpen(false);
    showToast(t.biodata.blockedNotice, 'info');
    navigate('/discover');
  };

  return (
    <div className="-mx-4 sm:-mx-6 lg:mx-0 lg:py-8">
      {/* Desktop Back Bar */}
      <div className="mb-5 hidden items-center justify-between lg:flex">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-3 text-sm font-semibold text-[#38252F] hover:bg-white transition-colors"
        >
          <ArrowLeft className="h-4.5 w-4.5" />
          <span>{t.common.back}</span>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="More options"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E8E0D6] bg-white text-[#38252F] hover:border-[#D7B98E]"
          >
            <MoreVertical className="h-5 w-5" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-12 z-30 w-60 overflow-hidden rounded-2xl border border-[#E8E0D6] bg-white py-1.5 shadow-lg">
              <button
                type="button"
                onClick={handleShareBiodata}
                className="flex min-h-[44px] w-full items-center gap-2.5 px-4 text-left text-sm text-[#30242A] hover:bg-[#FAF7F2]"
              >
                <Share2 className="h-4 w-4 text-[#762F43]" />
                <span>{t.biodata.shareBiodata}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  if (!auth.isAuthenticated) {
                    requireLoginPrompt();
                    return;
                  }
                  setReportOpen(true);
                }}
                className="flex min-h-[44px] w-full items-center gap-2.5 px-4 text-left text-sm text-[#30242A] hover:bg-[#FAF7F2]"
              >
                <Flag className="h-4 w-4 text-[#762F43]" />
                <span>{t.biodata.reportProfile}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  if (!auth.isAuthenticated) {
                    requireLoginPrompt();
                    return;
                  }
                  setBlockConfirmOpen(true);
                }}
                className="flex min-h-[44px] w-full items-center gap-2.5 px-4 text-left text-sm text-[#A63A3A] hover:bg-[#FAEDED]"
              >
                <ShieldAlert className="h-4 w-4" />
                <span>{t.biodata.blockProfile}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Responsive Layout: Mobile Screen 4 Editorial Sheet / Desktop 2-Column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-start lg:gap-8">
        {/* Portrait Column */}
        <div className="lg:sticky lg:top-8 lg:col-span-5">
          <div className="relative aspect-[4/4.3] w-full overflow-hidden bg-[#EFE9DF] lg:rounded-3xl lg:border lg:border-[#E8E0D6]">
            {primaryPhoto && !imgFailed ? (
              <img
                src={primaryPhoto}
                alt={displayName}
                referrerPolicy="no-referrer"
                draggable={!photoBlurred}
                onContextMenu={photoBlurred ? (e) => e.preventDefault() : undefined}
                onError={() => setImgFailed(true)}
                className={`h-full w-full object-cover object-top ${
                  photoBlurred ? 'pointer-events-none select-none scale-105 blur-[2px]' : ''
                }`}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#F3E9DD] text-[#762F43]/50">
                <User className="h-16 w-16" />
              </div>
            )}

            {photoBlurred && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#38252F]/30 px-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-[#762F43]">
                  <Lock className="h-5 w-5" />
                </div>
                <p className="mt-3 max-w-xs text-sm font-medium text-white drop-shadow-sm">
                  {photoNoticeText}
                </p>
                {!auth.isAuthenticated && photoProtection.reason === 'login_required' && (
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<LogIn className="h-3.5 w-3.5" />}
                    onClick={() => navigate(loginRedirectUrl)}
                    className="mt-3 shadow-md"
                  >
                    {t.nav.signIn}
                  </Button>
                )}
              </div>
            )}

            {/* Mobile Top Controls overlay */}
            <div className="absolute inset-x-4 top-4 flex items-center justify-between pt-safe lg:hidden">
              <button
                type="button"
                onClick={() => navigate(-1)}
                aria-label={t.common.back}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#38252F]/45 text-white backdrop-blur-sm"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-label="More options"
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-[#38252F]/45 text-white backdrop-blur-sm"
                >
                  <MoreVertical className="h-5 w-5" />
                </button>
                {menuOpen && (
                  <div className="absolute right-0 top-12 z-30 w-56 overflow-hidden rounded-2xl border border-[#E8E0D6] bg-white py-1.5 shadow-xl">
                    <button
                      type="button"
                      onClick={handleShareBiodata}
                      className="flex min-h-[44px] w-full items-center gap-2.5 px-4 text-left text-sm text-[#30242A] hover:bg-[#FAF7F2]"
                    >
                      <Share2 className="h-4 w-4 text-[#762F43]" />
                      <span>{t.biodata.shareBiodata}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        if (!auth.isAuthenticated) {
                          requireLoginPrompt();
                          return;
                        }
                        setReportOpen(true);
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2.5 px-4 text-left text-sm text-[#30242A] hover:bg-[#FAF7F2]"
                    >
                      <Flag className="h-4 w-4 text-[#762F43]" />
                      <span>{t.biodata.reportProfile}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        if (!auth.isAuthenticated) {
                          requireLoginPrompt();
                          return;
                        }
                        setBlockConfirmOpen(true);
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2.5 px-4 text-left text-sm text-[#A63A3A] hover:bg-[#FAEDED]"
                    >
                      <ShieldAlert className="h-4 w-4" />
                      <span>{t.biodata.blockProfile}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Subtle photo index indicator matching Screen 4 */}
            <span className="tabular-nums absolute bottom-8 right-4 rounded-full bg-[#38252F]/60 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm lg:bottom-4">
              {formatNum(1)} / {formatNum(profile.photos.length)}
            </span>
          </div>

          {/* Desktop Primary Actions right below portrait */}
          <div className="mt-4 hidden gap-3 lg:grid lg:grid-cols-2">
            <Button
              variant={isShortlisted ? 'soft' : 'secondary'}
              size="lg"
              leftIcon={
                <Bookmark className={`h-4.5 w-4.5 ${isShortlisted ? 'fill-current text-[#762F43]' : ''}`} />
              }
              onClick={handleShortlist}
            >
              {isShortlisted ? t.common.shortlisted : t.common.shortlist}
            </Button>

            {isConnected ? (
              <Button
                variant="primary"
                size="lg"
                leftIcon={<MessageCircle className="h-4.5 w-4.5" />}
                onClick={handleOpenChat}
              >
                {t.interests.openChat}
              </Button>
            ) : interest ? (
              <Button
                variant="soft"
                size="lg"
                leftIcon={<Check className="h-4.5 w-4.5 text-[#4A6D53]" />}
                onClick={() => navigate('/interests')}
              >
                {t.common.interestSent}
              </Button>
            ) : (
              <Button
                variant="primary"
                size="lg"
                leftIcon={<Heart className="h-4.5 w-4.5" />}
                onClick={handleSendInterest}
              >
                {t.common.sendInterest}
              </Button>
            )}
          </div>
        </div>

        {/* Biodata Details Editorial Sheet */}
        <div className="relative z-10 -mt-5 rounded-t-[28px] border-t border-[#E8E0D6] bg-white px-5 pb-detail-clearance pt-6 sm:px-7 lg:col-span-7 lg:mt-0 lg:rounded-3xl lg:border lg:p-7">
          {/* Identity Header */}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-editorial text-2xl font-semibold text-[#30242A] sm:text-3xl">
                {displayName},{' '}
                <span className="tabular-nums font-sans font-semibold">
                  {formatNum(profile.age)}
                </span>
              </h1>
              <VerificationBadge verification={profile.verification} variant="icon" />
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#6E6166]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#762F43]" />
                {localize(profile.currentLocation)}
              </span>
              <span aria-hidden="true" className="text-[#D2C6BA]">·</span>
              <span className="tabular-nums text-xs font-medium text-[#81767A]">
                {t.biodata.labels.biodataId}: {profile.code}
              </span>
            </div>

            {/* Clean editorial summary line */}
            <p className="mt-3 border-b border-[#EFE9DF] pb-4 text-sm text-[#56484E]">
              <span className="font-semibold text-[#38252F]">
                {t.enums.education[profile.educationLevel]}
              </span>
              <span aria-hidden="true" className="mx-2 text-[#C8BBB0]">·</span>
              <span>{localize(profile.professionTitle)}</span>
              <span aria-hidden="true" className="mx-2 text-[#C8BBB0]">·</span>
              <span className="tabular-nums">{formatHt(profile.heightCm)}</span>
            </p>
          </div>

          {/* Expandable Biodata Accordion Sections */}
          <div className="mt-1">
            <BiodataSectionCard
              icon={<User className="h-4.5 w-4.5" />}
              title={t.biodata.sections.about}
              summary={localize(profile.about)}
              defaultOpen
            >
              <p className="leading-relaxed">{localize(profile.about)}</p>
            </BiodataSectionCard>

            <BiodataSectionCard
              icon={<HomeIcon className="h-4.5 w-4.5" />}
              title={t.biodata.sections.personal}
              summary={`${formatHt(profile.heightCm)} · ${profile.bloodGroup}`}
              defaultOpen
            >
              <div className="divide-y divide-[#F5EFE7]">
                <BiodataKeyValue
                  label={t.biodata.labels.age}
                  value={`${formatNum(profile.age)} ${t.common.years}`}
                />
                <BiodataKeyValue
                  label={t.biodata.labels.height}
                  value={formatHt(profile.heightCm)}
                />
                <BiodataKeyValue
                  label={t.biodata.labels.bloodGroup}
                  value={profile.bloodGroup}
                />
                <BiodataKeyValue
                  label={t.biodata.labels.maritalStatus}
                  value={t.enums.maritalStatus[profile.maritalStatus]}
                />
                <BiodataKeyValue
                  label={t.biodata.labels.religion}
                  value={t.enums.religion[profile.religion]}
                />
                <BiodataKeyValue
                  label={t.biodata.labels.hometown}
                  value={localize(profile.hometown)}
                />
                <BiodataKeyValue
                  label={t.biodata.labels.managedBy}
                  value={t.enums.managedBy[profile.managedBy]}
                />
              </div>
            </BiodataSectionCard>

            <BiodataSectionCard
              icon={<GraduationCap className="h-4.5 w-4.5" />}
              title={t.biodata.sections.education}
              summary={localize(profile.educationDegree)}
              defaultOpen
            >
              <p className="font-semibold text-[#30242A]">
                {localize(profile.educationDegree)}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#762F43]">
                {localize(profile.institution)}
              </p>
              <p className="mt-2 leading-relaxed text-[#5C4E54]">
                {localize(profile.educationDetails)}
              </p>
            </BiodataSectionCard>

            <BiodataSectionCard
              icon={<Briefcase className="h-4.5 w-4.5" />}
              title={t.biodata.sections.career}
              summary={localize(profile.professionTitle)}
              defaultOpen
            >
              <p className="font-semibold text-[#30242A]">
                {localize(profile.professionTitle)}
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#81767A]">
                {localize(profile.organization)}
              </p>
              <p className="mt-2 leading-relaxed text-[#5C4E54]">
                {localize(profile.careerDetails)}
              </p>
            </BiodataSectionCard>

            <BiodataSectionCard
              icon={<Users className="h-4.5 w-4.5" />}
              title={t.biodata.sections.family}
              summary={localize(profile.familyType)}
              defaultOpen
            >
              <p className="leading-relaxed text-[#5C4E54]">
                {localize(profile.familyBackground)}
              </p>
              <div className="mt-3 divide-y divide-[#F5EFE7]">
                <BiodataKeyValue
                  label={t.biodata.labels.familyType}
                  value={localize(profile.familyType)}
                />
                <BiodataKeyValue
                  label={t.biodata.labels.father}
                  value={localize(profile.fatherOccupation)}
                />
                <BiodataKeyValue
                  label={t.biodata.labels.mother}
                  value={localize(profile.motherOccupation)}
                />
                <BiodataKeyValue
                  label={t.biodata.labels.siblings}
                  value={localize(profile.siblingsSummary)}
                />
              </div>
            </BiodataSectionCard>

            <BiodataSectionCard
              icon={<Moon className="h-4.5 w-4.5" />}
              title={t.biodata.sections.religious}
              summary={t.enums.religiousPractice[profile.religiousPracticeLevel]}
              defaultOpen={false}
            >
              <p className="font-medium text-[#30242A]">{localize(profile.prayerHabit)}</p>
              <p className="mt-1.5 leading-relaxed text-[#5C4E54]">
                {localize(profile.religiousPractices)}
              </p>
            </BiodataSectionCard>

            <BiodataSectionCard
              icon={<Sparkles className="h-4.5 w-4.5" />}
              title={t.biodata.sections.lifestyle}
              summary={localize(profile.smokingHabit)}
              defaultOpen={false}
            >
              <p className="leading-relaxed text-[#5C4E54]">{localize(profile.lifestyle)}</p>
              <div className="mt-3 divide-y divide-[#F5EFE7]">
                <BiodataKeyValue
                  label={t.biodata.labels.diet}
                  value={localize(profile.dietaryPreference)}
                />
                <BiodataKeyValue
                  label={t.biodata.labels.smoking}
                  value={localize(profile.smokingHabit)}
                />
              </div>
            </BiodataSectionCard>

            <BiodataSectionCard
              icon={<Heart className="h-4.5 w-4.5" />}
              title={t.biodata.sections.expectations}
              summary={`${profile.partnerAgeRange} ${t.common.years}`}
              defaultOpen={false}
            >
              <div className="mb-3 divide-y divide-[#F5EFE7]">
                <BiodataKeyValue
                  label={t.biodata.labels.expectedAge}
                  value={`${profile.partnerAgeRange} ${t.common.years}`}
                />
                <BiodataKeyValue
                  label={t.biodata.labels.expectedHeight}
                  value={profile.partnerHeightRange}
                />
              </div>
              <p className="leading-relaxed text-[#5C4E54]">
                {localize(profile.partnerExpectations)}
              </p>
            </BiodataSectionCard>
          </div>

          {/* Transparent Verification Status Breakdown */}
          <div className="mt-5 rounded-2xl border border-[#EFE9DF] bg-[#FAF8F5] p-4">
            <h2 className="mb-3 text-xs font-semibold text-[#38252F]">
              {t.biodata.verificationDetailsTitle}
            </h2>
            <VerificationBadge verification={profile.verification} variant="detailed" />
          </div>

          {/* Privacy-aware Contact Banner (matches Screen 4) */}
          <div className="mt-5 rounded-2xl border border-[#EADBC8] bg-[#F3E9DD]/75 p-4">
            {isConnected ? (
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#4A6D53]">
                  <Phone className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#30242A]">
                    {t.biodata.contactUnlockedTitle}
                  </p>
                  <p className="mt-0.5 text-xs text-[#6E6166]">
                    {localize(profile.guardianName)} ·{' '}
                    <span className="tabular-nums font-semibold text-[#38252F]">
                      {profile.guardianPhoneMasked}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-[#81767A]">
                    {t.biodata.contactUnlockedSub}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2.5 text-center">
                <Lock className="h-4 w-4 shrink-0 text-[#762F43]" />
                <div>
                  <p className="text-sm font-semibold text-[#38252F]">
                    {t.biodata.contactPrivateBanner}
                  </p>
                  <p className="mt-0.5 text-xs text-[#6E6166]">
                    {t.biodata.contactPrivateSub}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Action Bar (anchored above safe-area BottomNav) */}
      <div className="fixed left-0 right-0 z-40 bottom-above-nav transform-gpu border-t border-[#E8E0D6] bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-2 gap-3">
          <Button
            variant={isShortlisted ? 'soft' : 'secondary'}
            leftIcon={
              <Bookmark className={`h-4 w-4 ${isShortlisted ? 'fill-current text-[#762F43]' : ''}`} />
            }
            onClick={handleShortlist}
          >
            {isShortlisted ? t.common.shortlisted : t.common.shortlist}
          </Button>

          {isConnected ? (
            <Button
              variant="primary"
              leftIcon={<MessageCircle className="h-4 w-4" />}
              onClick={handleOpenChat}
            >
              {t.common.message}
            </Button>
          ) : interest ? (
            <Button
              variant="soft"
              leftIcon={<Check className="h-4 w-4 text-[#4A6D53]" />}
              onClick={() => navigate('/interests')}
            >
              {t.common.interestSent}
            </Button>
          ) : (
            <Button
              variant="primary"
              leftIcon={<Heart className="h-4 w-4" />}
              onClick={handleSendInterest}
            >
              {t.common.sendInterest}
            </Button>
          )}
        </div>
      </div>

      {/* Safety Report Modal */}
      <ReportProfileModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        onSubmit={(reason) => {
          reportProfile(profile.id, reason);
          showToast(t.biodata.reportSubmitted, 'success');
        }}
      />

      {/* Block Confirmation Modal */}
      <Modal
        open={blockConfirmOpen}
        onClose={() => setBlockConfirmOpen(false)}
        title={t.biodata.confirmBlockTitle}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setBlockConfirmOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button variant="danger" size="sm" onClick={handleConfirmBlock}>
              {t.biodata.confirmBlockAction}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-[#5C4E54]">
          {t.biodata.confirmBlockDesc}
        </p>
      </Modal>
    </div>
  );
};
