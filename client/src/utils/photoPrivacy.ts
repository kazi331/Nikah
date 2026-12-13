import { BLURRED_STATIC_ASSETS, FALLBACK_BLURRED_PHOTO } from '../data/blurredAssets';
import type { BiodataProfile, PhotoLockReason } from '../types';

export interface ViewerPhotoContext {
  isAuthenticated: boolean;
  isConnected?: boolean;
  isViewerVerified?: boolean;
}

export function toBlurredPhotoSrc(src: string): string {
  if (!src) return FALLBACK_BLURRED_PHOTO;
  if (BLURRED_STATIC_ASSETS[src]) {
    return BLURRED_STATIC_ASSETS[src];
  }
  return FALLBACK_BLURRED_PHOTO;
}

export function resolvePhotoProtection(
  profile: BiodataProfile,
  viewer: ViewerPhotoContext
): {
  blurred: boolean;
  reason: PhotoLockReason | null;
  photos: string[];
} {
  // Server-enforced blur takes precedence
  if (profile.photoBlurred) {
    return {
      blurred: true,
      reason: profile.photoLockReason ?? (viewer.isAuthenticated ? 'on_request' : 'login_required'),
      photos: (profile.photos || []).map(toBlurredPhotoSrcIfNotDataJpeg),
    };
  }

  const requireLogin = profile.requireLoginForPhoto !== false;

  if (!viewer.isAuthenticated) {
    if (requireLogin || profile.photoPrivacy !== 'everyone') {
      return {
        blurred: true,
        reason: 'login_required',
        photos: (profile.photos || []).map(toBlurredPhotoSrc),
      };
    }
    return {
      blurred: false,
      reason: null,
      photos: profile.photos || [],
    };
  }

  if (profile.photoPrivacy === 'on_request' && !viewer.isConnected) {
    return {
      blurred: true,
      reason: 'on_request',
      photos: (profile.photos || []).map(toBlurredPhotoSrc),
    };
  }

  if (
    profile.photoPrivacy === 'verified_only' &&
    !viewer.isViewerVerified &&
    !viewer.isConnected
  ) {
    return {
      blurred: true,
      reason: 'verified_only',
      photos: (profile.photos || []).map(toBlurredPhotoSrc),
    };
  }

  return {
    blurred: false,
    reason: null,
    photos: profile.photos || [],
  };
}

function toBlurredPhotoSrcIfNotDataJpeg(src: string): string {
  // Server already returns blurred data:image/jpeg;base64,... when photoBlurred is true.
  if (src.startsWith('data:image/jpeg;base64,')) {
    return src;
  }
  return toBlurredPhotoSrc(src);
}

export function sanitizeProfileForViewer(
  profile: BiodataProfile,
  viewer: ViewerPhotoContext
): BiodataProfile {
  const protection = resolvePhotoProtection(profile, viewer);
  if (!protection.blurred) return profile;
  return {
    ...profile,
    photos: protection.photos,
    photoBlurred: true,
    photoLockReason: protection.reason,
  };
}
