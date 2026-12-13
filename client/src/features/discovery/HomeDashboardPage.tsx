import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  ChevronRight,
  Compass,
  MapPin,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppState } from '../../services/AppStateContext';
import { resolvePhotoProtection } from '../../utils/photoPrivacy';
import { Avatar } from '../../components/ui/Avatar';
import { CircularProgressRing } from '../../components/ui/ProgressIndicators';
import { ProfileCard } from '../../components/shared/ProfileCard';
import { VerificationBadge } from '../../components/ui/VerificationBadge';
import { LanguageSwitcher } from '../../components/shared/LanguageSwitcher';
import { NotificationsSheet } from '../../components/shared/NotificationsSheet';
import { Button } from '../../components/ui/Button';

export const HomeDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { t, localize, formatNum } = useLanguage();
  const {
    auth,
    userBiodata,
    profileCompletionPercent,
    visibleProfiles,
    getInterestForProfile,
    unreadNotificationsCount,
  } = useAppState();
  const [notifOpen, setNotifOpen] = useState(false);

  const todaysMatches = useMemo(
    () => visibleProfiles.filter((p) => p.matchCategory === 'today').slice(0, 2),
    [visibleProfiles]
  );

  const recommended = useMemo(
    () =>
      visibleProfiles
        .filter((p) => p.matchCategory === 'recommended' || p.matchCategory === 'today')
        .slice(1, 4),
    [visibleProfiles]
  );

  const recentlyJoined = useMemo(
    () => [...visibleProfiles].sort((a, b) => a.joinedDaysAgo - b.joinedDaysAgo).slice(0, 4),
    [visibleProfiles]
  );

  return (
    <div className="space-y-7 py-5 lg:py-8">
      {/* Top Personalized Header (matches Screen 3) */}
      <header className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="flex min-w-0 items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43] rounded-2xl pr-2"
        >
          <Avatar src={userBiodata.photoUrl} alt={userBiodata.fullName} size="md" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#81767A]">{t.home.greeting}</p>
            <div className="flex items-center gap-1">
              <h1 className="truncate text-base font-bold text-[#30242A] sm:text-lg">
                {userBiodata.fullName}
              </h1>
              <ChevronRight className="h-4 w-4 shrink-0 text-[#81767A]" />
            </div>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <div className="lg:hidden">
            <LanguageSwitcher />
          </div>
          <button
            type="button"
            onClick={() => setNotifOpen(true)}
            aria-label={t.home.notifications}
            className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[#E8E0D6] bg-white text-[#38252F] transition-colors hover:border-[#D7B98E]"
          >
            <Bell className="h-5 w-5" />
            {unreadNotificationsCount > 0 && (
              <span className="tabular-nums absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#762F43] px-1 text-[10px] font-bold text-white">
                {formatNum(unreadNotificationsCount)}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Profile Completion Card (Champagne soft surface, matches Screen 3) */}
      <button
        type="button"
        onClick={() => navigate('/profile/edit')}
        className="flex w-full items-center gap-4 rounded-3xl border border-[#EADBC8] bg-[#F3E9DD] p-4 text-left transition-colors hover:bg-[#EFE2D2] sm:p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43]"
      >
        <CircularProgressRing percent={profileCompletionPercent} size={64} strokeWidth={5.5} />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold text-[#30242A] sm:text-base">
            {t.home.profileCompletionTitle.replace(
              '{percent}',
              formatNum(profileCompletionPercent)
            )}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#6E6166] sm:text-sm">
            {t.home.profileCompletionSubtitle}
          </p>
        </div>
        <ChevronRight className="h-5 w-5 shrink-0 text-[#762F43]" />
      </button>

      {/* Today's Matches — Featured Editorial Spotlight */}
      <section aria-labelledby="todays-matches-heading">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2
            id="todays-matches-heading"
            className="font-editorial text-xl font-semibold text-[#38252F] sm:text-2xl"
          >
            {t.home.todaysMatches}
          </h2>
          <button
            type="button"
            onClick={() => navigate('/discover')}
            className="inline-flex items-center gap-0.5 text-sm font-semibold text-[#762F43] hover:underline"
          >
            <span>{t.common.seeAll}</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {todaysMatches.map((profile) => (
            <ProfileCard key={profile.id} profile={profile} variant="featured" />
          ))}
        </div>
      </section>

      {/* Recommended Profiles */}
      <section aria-labelledby="recommended-heading">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2
            id="recommended-heading"
            className="font-editorial text-xl font-semibold text-[#38252F] sm:text-2xl"
          >
            {t.home.recommended}
          </h2>
          <button
            type="button"
            onClick={() => navigate('/discover')}
            className="inline-flex items-center gap-0.5 text-sm font-semibold text-[#762F43] hover:underline"
          >
            <span>{t.common.seeAll}</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {recommended.map((profile) => (
            <ProfileCard key={profile.id} profile={profile} variant="grid" />
          ))}
        </div>
      </section>

      {/* Recently Joined — Compact Editorial Directory Rows (adds clean visual variation) */}
      <section aria-labelledby="recent-heading">
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2
            id="recent-heading"
            className="font-editorial text-xl font-semibold text-[#38252F] sm:text-2xl"
          >
            {t.home.recentlyJoined}
          </h2>
          <button
            type="button"
            onClick={() => navigate('/discover')}
            className="inline-flex items-center gap-0.5 text-sm font-semibold text-[#762F43] hover:underline"
          >
            <span>{t.common.seeAll}</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y divide-[#EFE9DF] overflow-hidden rounded-3xl border border-[#E8E0D6] bg-white">
          {recentlyJoined.map((profile) => {
            const isConnected = getInterestForProfile(profile.id)?.status === 'accepted';
            const photoProtection = resolvePhotoProtection(profile, {
              isAuthenticated: auth.isAuthenticated,
              isConnected,
            });
            const blurred = photoProtection.blurred;
            const displayName =
              profile.photoPrivacy === 'on_request' && !isConnected
                ? localize(profile.privacyDisplayName)
                : localize(profile.name);
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => navigate(`/biodata/${profile.id}`)}
                className="flex min-h-[76px] w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-[#FAF7F2] sm:px-5"
              >
                <Avatar
                  src={photoProtection.photos[0]}
                  alt={displayName}
                  size="lg"
                  blurred={blurred}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="truncate text-[15px] font-semibold text-[#30242A]">
                      {displayName},{' '}
                      <span className="tabular-nums">{formatNum(profile.age)}</span>
                    </span>
                    <VerificationBadge verification={profile.verification} variant="inline" />
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[#6E6166]">
                    {t.enums.education[profile.educationLevel]} ·{' '}
                    {localize(profile.professionTitle)}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-[#81767A]">
                    <MapPin className="h-3 w-3 shrink-0 text-[#762F43]" />
                    <span className="truncate">{localize(profile.currentLocation)}</span>
                  </p>
                </div>
                <ChevronRight className="h-4.5 w-4.5 shrink-0 text-[#B4A7AC]" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Access to Discovery */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-[#E8E0D6] bg-white p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F6ECEF] text-[#762F43]">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-editorial text-lg font-semibold text-[#38252F]">
              {t.home.quickDiscoveryTitle}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#81767A] sm:text-sm">
              {t.home.quickDiscoverySubtitle}
            </p>
          </div>
        </div>
        <Button
          variant="primary"
          size="md"
          rightIcon={<ArrowRight className="h-4 w-4" />}
          onClick={() => navigate('/discover')}
          className="w-full sm:w-auto"
        >
          {t.home.openDiscovery}
        </Button>
      </section>

      <NotificationsSheet open={notifOpen} onClose={() => setNotifOpen(false)} />
    </div>
  );
};
