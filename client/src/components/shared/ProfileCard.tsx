import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Check,
  Heart,
  Lock,
  MapPin,
  User,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppState } from '../../services/AppStateContext';
import type { BiodataProfile } from '../../types';
import { resolvePhotoProtection } from '../../utils/photoPrivacy';
import { Button } from '../ui/Button';
import { VerificationBadge } from '../ui/VerificationBadge';
import { useToast } from '../ui/Toast';

export interface ProfileCardProps {
  profile: BiodataProfile;
  variant?: 'featured' | 'grid';
}

export const ProfileCard: React.FC<ProfileCardProps> = ({
  profile,
  variant = 'grid',
}) => {
  const navigate = useNavigate();
  const { t, localize, formatNum } = useLanguage();
  const {
    auth,
    shortlistedIds,
    toggleShortlist,
    getInterestForProfile,
    sendInterest,
  } = useAppState();
  const { showToast } = useToast();
  const [imgFailed, setImgFailed] = useState(false);

  const isShortlisted = shortlistedIds.includes(profile.id);
  const interest = getInterestForProfile(profile.id);
  const isConnected = interest?.status === 'accepted';
  const photoProtection = resolvePhotoProtection(profile, {
    isAuthenticated: auth.isAuthenticated,
    isConnected,
  });
  const photoBlurred = photoProtection.blurred;
  const primaryPhoto = photoProtection.photos[0];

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

  const handleShortlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!auth.isAuthenticated) {
      showToast(t.biodata.signInRequiredAction, 'info');
      navigate(`/auth/login?redirect=${encodeURIComponent(`/biodata/${profile.id}`)}`);
      return;
    }
    const added = toggleShortlist(profile.id);
    showToast(
      added ? t.interests.toastShortlisted : t.interests.toastRemovedShortlist,
      'info'
    );
  };

  const handleSendInterest = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!auth.isAuthenticated) {
      showToast(t.biodata.signInRequiredAction, 'info');
      navigate(`/auth/login?redirect=${encodeURIComponent(`/biodata/${profile.id}`)}`);
      return;
    }
    if (interest) return;
    sendInterest(profile.id);
    showToast(t.interests.toastSent, 'success');
  };

  const openProfile = () => navigate(`/biodata/${profile.id}`);

  const heightFeet = profile.heightLabel;
  const educationLabel = t.enums.education[profile.educationLevel];

  return (
    <article
      className={`group overflow-hidden rounded-3xl border border-[#E8E0D6] bg-white transition-all duration-200 hover:border-[#D7B98E] ${
        variant === 'featured' ? 'shadow-sm shadow-[#38252F]/5' : ''
      }`}
    >
      {/* Portrait photography frame */}
      <div
        onClick={openProfile}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openProfile();
          }
        }}
        className={`relative w-full cursor-pointer overflow-hidden bg-[#EFE9DF] ${
          variant === 'featured' ? 'aspect-[4/3.6] sm:aspect-[4/3]' : 'aspect-[4/3.4]'
        }`}
      >
        {primaryPhoto && !imgFailed ? (
          <img
            src={primaryPhoto}
            alt={displayName}
            referrerPolicy="no-referrer"
            draggable={!photoBlurred}
            onContextMenu={photoBlurred ? (e) => e.preventDefault() : undefined}
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover object-top transition-transform duration-500 ${
              photoBlurred
                ? 'pointer-events-none select-none scale-105 blur-[2px]'
                : 'group-hover:scale-[1.03]'
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F3E9DD] to-[#EAE0D3] text-[#762F43]/60">
            <User className="h-12 w-12" />
          </div>
        )}

        {photoBlurred && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#38252F]/25 px-4 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#762F43] shadow-sm">
              <Lock className="h-4.5 w-4.5" />
            </div>
            <span className="mt-2 max-w-[190px] text-xs font-medium text-white drop-shadow-sm">
              {photoNoticeText}
            </span>
          </div>
        )}

        {/* Top overlay controls */}
        <div className="absolute inset-x-3.5 top-3.5 flex items-start justify-end sm:justify-between gap-2">
         
          <button
            type="button"
            onClick={handleShortlist}
            aria-label={isShortlisted ? t.common.shortlisted : t.common.shortlist}
            aria-pressed={isShortlisted}
            className={`flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43] ${
              isShortlisted
                ? 'bg-[#762F43] text-white'
                : 'bg-[#38252F]/45 text-white hover:bg-[#38252F]/65'
            }`}
          >
            <Bookmark className={`h-4.5 w-4.5 ${isShortlisted ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Card body — editorial typography, clean unboxed metadata */}
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <button
              type="button"
              onClick={openProfile}
              className="flex max-w-full items-center gap-1.5 text-left focus-visible:outline-none focus-visible:underline"
            >
              <h3 className="truncate font-editorial text-xl font-semibold text-[#30242A] sm:text-[22px]">
                {displayName},{' '}
                <span className="tabular-nums font-sans font-semibold">
                  {formatNum(profile.age)}
                </span>
              </h3>
              <VerificationBadge
                verification={profile.verification}
                variant="icon"
                className="sm:hidden"
              />
            </button>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-[#81767A] sm:text-sm">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#762F43]" />
              <span className="truncate">{localize(profile.currentLocation)}</span>
            </div>
          </div>
          <span className="tabular-nums shrink-0 text-[11px] font-medium text-[#81767A] hidden md:block">
            {profile.code}
          </span>
        </div>

        {/* Clean unboxed editorial metadata line */}
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[#F1EAE1] pt-3 text-xs text-[#594B51] sm:text-[13px]">
          <span className="font-medium text-[#38252F]">{educationLabel}</span>
          <span aria-hidden="true" className="text-[#C7B9AA]">·</span>
          <span>{localize(profile.professionTitle)}</span>
          <span aria-hidden="true" className="text-[#C7B9AA]">·</span>
          <span className="tabular-nums">{heightFeet}</span>
        </div>

        {/* Actions */}
        {variant === 'featured' ? (
          <div className="mt-4 flex items-center gap-2.5">
            <Button
              variant="primary"
              fullWidth
              rightIcon={<ArrowRight className="h-4 w-4" />}
              onClick={openProfile}
            >
              {t.common.viewBiodata}
            </Button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Button variant="secondary" size="sm" onClick={openProfile}>
              {t.common.viewBiodata}
            </Button>
            {interest ? (
              <Button
                variant="soft"
                size="sm"
                leftIcon={<Check className="h-3.5 w-3.5 text-[#4A6D53]" />}
                onClick={() => navigate('/interests')}
              >
                {interest.status === 'accepted'
                  ? t.common.interestAccepted
                  : t.common.interestSent}
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Heart className="h-3.5 w-3.5" />}
                onClick={handleSendInterest}
              >
                {t.common.sendInterest}
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  );
};
