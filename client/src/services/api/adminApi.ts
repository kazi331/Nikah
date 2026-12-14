import { apiRequest, getAccessToken } from '../../lib/apiClient';

const ADMIN_CACHE_TTL_MS = 30_000;
const ADMIN_CACHE_LIMIT = 100;
let adminCacheGeneration = 0;
let adminCacheToken = getAccessToken();
const adminCache = new Map<string, { value: unknown; updatedAt: number }>();
const inFlightAdminRequests = new Map<string, Promise<unknown>>();

function clearCacheForTokenChange(): void {
  const token = getAccessToken();
  if (token !== adminCacheToken) {
    adminCacheToken = token;
    invalidateAdminCache();
  }
}

export function readAdminCache<T>(key: string): T | undefined {
  clearCacheForTokenChange();
  return adminCache.get(key)?.value as T | undefined;
}

export function requestAdminCache<T>(
  key: string,
  request: () => Promise<T>,
  forceRefresh = false
): Promise<T> {
  clearCacheForTokenChange();
  const cached = adminCache.get(key);
  if (!forceRefresh && cached && Date.now() - cached.updatedAt < ADMIN_CACHE_TTL_MS) {
    return Promise.resolve(cached.value as T);
  }

  const inFlight = inFlightAdminRequests.get(key);
  if (inFlight) return inFlight as Promise<T>;

  const generation = adminCacheGeneration;
  const pendingRequest = request()
    .then((value) => {
      if (generation === adminCacheGeneration) {
        adminCache.set(key, { value, updatedAt: Date.now() });
        if (adminCache.size > ADMIN_CACHE_LIMIT) {
          const oldestKey = adminCache.keys().next().value;
          if (oldestKey) adminCache.delete(oldestKey);
        }
      }
      return value;
    })
    .finally(() => {
      if (inFlightAdminRequests.get(key) === pendingRequest) {
        inFlightAdminRequests.delete(key);
      }
    });

  inFlightAdminRequests.set(key, pendingRequest);
  return pendingRequest;
}

export function invalidateAdminCache(): void {
  adminCacheGeneration += 1;
  adminCache.clear();
  inFlightAdminRequests.clear();
}

export interface AdminMetrics {
  users_total: number;
  profiles_total: number;
  active_users: number;
  suspended_users: number;
  reports_total: number;
  open_reports: number;
  pending_reviews: number;
}

export interface AdminActivity {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface AdminOverview {
  metrics: AdminMetrics;
  signup_trend: Array<{ date: string; count: number }>;
  recent_activity: AdminActivity[];
  settings: AdminSettings;
}

export interface AdminSettings {
  discovery_enabled: boolean;
  require_biodata_review: boolean;
}

export interface AdminProfile {
  id: string;
  user_id: string;
  code: string;
  name: string;
  phone: string;
  gender: string;
  division: string;
  visibility: string;
  created_at: string;
  review_status: 'pending' | 'approved' | 'rejected' | 'unreviewed';
  review_note: string | null;
  suspended: boolean;
}

export type AdminBilingualValue = string | { en?: string; bn?: string } | null;

export interface AdminReviewDetails {
  id: string;
  user_id: string;
  code: string;
  name: AdminBilingualValue;
  gender: string;
  managed_by: string;
  guardian_relation: string | null;
  date_of_birth: string;
  age: number;
  height_cm: number;
  blood_group: string;
  marital_status: string;
  religion: string;
  division: string;
  district: string;
  upazila: string;
  hometown: AdminBilingualValue;
  current_location: AdminBilingualValue;
  photos: string[];
  about: AdminBilingualValue;
  education_level: string;
  education_degree: AdminBilingualValue;
  institution: AdminBilingualValue;
  education_details: AdminBilingualValue;
  ssc_year: string;
  hsc_year: string;
  profession_category: string;
  profession_title: AdminBilingualValue;
  organization: AdminBilingualValue;
  career_details: AdminBilingualValue;
  family_type: AdminBilingualValue;
  father_occupation: AdminBilingualValue;
  mother_occupation: AdminBilingualValue;
  siblings_summary: AdminBilingualValue;
  family_background: AdminBilingualValue;
  guardian_name: AdminBilingualValue;
  guardian_phone: string;
  religious_practice_level: string;
  prayer_habit: AdminBilingualValue;
  religious_practices: AdminBilingualValue;
  lifestyle: AdminBilingualValue;
  dietary_preference: AdminBilingualValue;
  smoking_habit: AdminBilingualValue;
  partner_age_min: number;
  partner_age_max: number;
  partner_height_range: string;
  partner_location_pref: string;
  partner_expectations: AdminBilingualValue;
  member: {
    phone: string;
    onboarding_completed: boolean;
    profile_visibility: string;
    discoverable_in_search: boolean;
    photo_privacy: string;
    contact_privacy: string;
    phone_verified_at: string | null;
    identity_verified_at: string | null;
    biodata_reviewed_at: string | null;
    created_at: string;
    updated_at: string;
  };
  review: {
    status: string;
    note: string | null;
    updated_at: string | null;
  };
  suspended: boolean;
}

export interface AdminReport {
  id: string;
  reason: string;
  created_at: string;
  reporter_user_id: string;
  profile_id: string;
  profile_code: string;
  profile_name: string;
  profile_phone: string;
  status: 'open' | 'resolved' | 'dismissed';
  resolution_note: string | null;
}

export interface AdminAuditRecord extends AdminActivity {
  admin_phone: string;
}

export const adminApi = {
  getOverview(): Promise<AdminOverview> {
    return apiRequest<AdminOverview>('/admin/overview');
  },

  getProfiles(query: string, status: string): Promise<AdminProfile[]> {
    const search = new URLSearchParams({ status });
    if (query.trim()) search.set('query', query.trim());
    return apiRequest<AdminProfile[]>(`/admin/profiles?${search.toString()}`);
  },

  getProfileReviewDetails(profileId: string): Promise<AdminReviewDetails> {
    return apiRequest<AdminReviewDetails>(
      `/admin/profiles/${encodeURIComponent(profileId)}/review-details`
    );
  },

  reviewProfile(
    id: string,
    status: 'approved' | 'rejected',
    note?: string
  ): Promise<{ id: string; status: string; note: string | null }> {
    return apiRequest(`/admin/profiles/${encodeURIComponent(id)}/review`, {
      method: 'PATCH',
      body: { status, note },
    });
  },

  setSuspended(
    userId: string,
    suspended: boolean,
    note?: string
  ): Promise<{ user_id: string; suspended: boolean }> {
    return apiRequest(`/admin/users/${encodeURIComponent(userId)}/suspension`, {
      method: 'PATCH',
      body: { suspended, note },
    });
  },

  getReports(status: string): Promise<AdminReport[]> {
    return apiRequest<AdminReport[]>(`/admin/reports?status=${encodeURIComponent(status)}`);
  },

  decideReport(
    id: string,
    status: 'resolved' | 'dismissed',
    note?: string
  ): Promise<{ id: string; status: string; note: string | null }> {
    return apiRequest(`/admin/reports/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: { status, note },
    });
  },

  getSettings(): Promise<AdminSettings> {
    return apiRequest<AdminSettings>('/admin/settings');
  },

  updateSetting(key: keyof AdminSettings, value: boolean): Promise<{ key: string; value: boolean }> {
    return apiRequest(`/admin/settings/${key}`, {
      method: 'PATCH',
      body: { value },
    });
  },

  getAudit(): Promise<AdminAuditRecord[]> {
    return apiRequest<AdminAuditRecord[]>('/admin/audit');
  },
};
