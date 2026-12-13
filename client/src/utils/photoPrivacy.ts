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

/**
 * Resize and JPEG-compress user-uploaded portraits client-side so biodata
 * payloads and bootstrap responses stay small and fast.
 */
export function compressUploadedPhoto(
  file: File,
  maxDimension = 720,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') {
        reject(new Error('Invalid image data.'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
