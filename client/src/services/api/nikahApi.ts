import { apiRequest, getAccessToken } from '../../lib/apiClient';
import type {
  BiodataProfile,
  BiodataReviewStatus,
  ChatMessage,
  Conversation,
  InterestRecord,
  NotificationItem,
  PrivacySettings,
  UserBiodataDraft,
} from '../../types';

export interface OtpRequestResponse {
  phone: string;
  expiresInSeconds: number;
  demoCode?: string | null;
}

export interface AuthSessionResponse {
  accessToken: string;
  tokenType: string;
  userId: string;
  phone: string;
  onboardingCompleted: boolean;
  isAdmin: boolean;
}

export interface BootstrapResponse {
  userId: string;
  phone: string;
  onboardingCompleted: boolean;
  isAdmin: boolean;
  accountSuspended: boolean;
  suspensionNote: string | null;
  userBiodata: UserBiodataDraft;
  biodataReview: BiodataReviewStatus;
  privacy: PrivacySettings;
  profiles: BiodataProfile[];
  shortlistedIds: string[];
  interests: InterestRecord[];
  conversations: Conversation[];
  blockedIds: string[];
  notifications: NotificationItem[];
}

export interface DiscoverQueryParams {
  q?: string;
  division?: string;
  district?: string;
  age_min?: number;
  age_max?: number;
  height_min_cm?: number;
  education_level?: string;
  profession_category?: string;
  marital_status?: string;
  religious_practice_level?: string;
  verified_only?: boolean;
  recently_joined_only?: boolean;
}

export const nikahApi = {
  // Authentication & Bootstrap
  requestOtp(phone: string): Promise<OtpRequestResponse> {
    return apiRequest<OtpRequestResponse>('/auth/otp/request', {
      method: 'POST',
      body: { phone },
      skipAuth: true,
    });
  },

  verifyOtp(phone: string, code: string): Promise<AuthSessionResponse> {
    return apiRequest<AuthSessionResponse>('/auth/otp/verify', {
      method: 'POST',
      body: { phone, code },
      skipAuth: true,
    });
  },

  demoLogin(): Promise<AuthSessionResponse> {
    return apiRequest<AuthSessionResponse>('/auth/demo', {
      method: 'POST',
      skipAuth: true,
    });
  },

  getBootstrap(): Promise<BootstrapResponse> {
    return apiRequest<BootstrapResponse>('/auth/bootstrap');
  },

  // Biodata & Discovery
  getMyBiodata(): Promise<UserBiodataDraft> {
    return apiRequest<UserBiodataDraft>('/me/biodata');
  },

  updateMyBiodata(
    payload: UserBiodataDraft & { onboardingCompleted?: boolean }
  ): Promise<UserBiodataDraft> {
    return apiRequest<UserBiodataDraft>('/me/biodata', {
      method: 'PATCH',
      body: payload,
    });
  },

  discoverBiodata(params: DiscoverQueryParams = {}): Promise<BiodataProfile[]> {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '' && value !== null) {
        search.set(key, String(value));
      }
    });
    const qs = search.toString();
    return apiRequest<BiodataProfile[]>(`/biodata${qs ? `?${qs}` : ''}`, {
      skipAuth: !getAccessToken(),
    });
  },

  getBiodataDetail(profileId: string): Promise<BiodataProfile> {
    return apiRequest<BiodataProfile>(`/biodata/${encodeURIComponent(profileId)}`, {
      skipAuth: !getAccessToken(),
    });
  },

  // Shortlist & Interests
  toggleShortlist(profileId: string): Promise<{ shortlisted: boolean; profileId: string }> {
    return apiRequest<{ shortlisted: boolean; profileId: string }>(
      `/shortlist/${encodeURIComponent(profileId)}`,
      { method: 'POST' }
    );
  },

  sendInterest(profileId: string, note?: string): Promise<InterestRecord> {
    return apiRequest<InterestRecord>('/interests', {
      method: 'POST',
      body: { profileId, note: note || undefined },
    });
  },

  respondToInterest(
    interestId: string,
    action: 'accepted' | 'declined'
  ): Promise<InterestRecord> {
    return apiRequest<InterestRecord>(`/interests/${encodeURIComponent(interestId)}`, {
      method: 'PATCH',
      body: { action },
    });
  },

  // Messaging
  ensureConversationForProfile(profileId: string): Promise<Conversation> {
    return apiRequest<Conversation>(
      `/conversations/for-profile/${encodeURIComponent(profileId)}`,
      { method: 'POST' }
    );
  },

  sendMessage(conversationId: string, text: string): Promise<ChatMessage> {
    return apiRequest<ChatMessage>(
      `/conversations/${encodeURIComponent(conversationId)}/messages`,
      {
        method: 'POST',
        body: { text },
      }
    );
  },

  markConversationRead(conversationId: string): Promise<{ ok: boolean }> {
    return apiRequest<{ ok: boolean }>(
      `/conversations/${encodeURIComponent(conversationId)}/read`,
      { method: 'POST' }
    );
  },

  // Privacy, Safety & Notifications
  updatePrivacy(patch: Partial<PrivacySettings>): Promise<PrivacySettings> {
    return apiRequest<PrivacySettings>('/me/privacy', {
      method: 'PATCH',
      body: patch,
    });
  },

  blockProfile(profileId: string): Promise<{ blocked: boolean; profileId: string }> {
    return apiRequest<{ blocked: boolean; profileId: string }>(
      `/blocks/${encodeURIComponent(profileId)}`,
      { method: 'POST' }
    );
  },

  unblockProfile(profileId: string): Promise<{ blocked: boolean; profileId: string }> {
    return apiRequest<{ blocked: boolean; profileId: string }>(
      `/blocks/${encodeURIComponent(profileId)}`,
      { method: 'DELETE' }
    );
  },

  reportProfile(profileId: string, reason: string): Promise<{ reported: boolean }> {
    return apiRequest<{ reported: boolean }>('/reports', {
      method: 'POST',
      body: { profileId, reason },
    });
  },

  markAllNotificationsRead(): Promise<{ ok: boolean }> {
    return apiRequest<{ ok: boolean }>('/notifications/read-all', {
      method: 'POST',
    });
  },

  markNotificationRead(notificationId: string): Promise<{ ok: boolean }> {
    return apiRequest<{ ok: boolean }>(
      `/notifications/${encodeURIComponent(notificationId)}/read`,
      { method: 'POST' }
    );
  },
};
