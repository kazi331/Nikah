import { apiRequest } from '../../lib/apiClient';

export interface AdminIdentity {
  id: string;
  phone: string;
}

export interface AdminAnalytics {
  generatedAt: string;
  periodDays: number;
  metrics: {
    totalUsers: number;
    totalProfiles: number;
    suspendedUsers: number;
    pendingReviews: number;
    openReports: number;
    interests: number;
    conversations: number;
    messages: number;
    newUsers: number;
    newProfiles: number;
  };
  activity: Array<{ date: string; users: number; profiles: number; interests: number }>;
  byGender: Array<{ label: string; count: number }>;
  byDivision: Array<{ label: string; count: number }>;
}

export interface AdminList<T> {
  total: number;
  items: T[];
}

export interface AdminUser {
  id: string;
  phone: string;
  name: string;
  profileCode: string | null;
  joinedAt: string;
  onboardingCompleted: boolean;
  visibility: string;
  suspended: boolean;
}

export interface AdminReview {
  profileId: string;
  code: string;
  name: string;
  phone: string;
  gender: string;
  age: number;
  division: string;
  district: string;
  submittedAt: string;
  note: string | null;
  about: string;
  education: string;
  profession: string;
}

export interface AdminReport {
  id: string;
  profileId: string;
  profileCode: string;
  profileName: string;
  reason: string;
  reporterId: string;
  reportedAt: string;
  status: 'open' | 'resolved' | 'dismissed';
  note: string | null;
}

export interface AdminSettings {
  discoveryEnabled: boolean;
  requireBiodataReview: boolean;
}

export interface AdminAuditLog {
  id: string;
  adminPhone: string;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export const adminApi = {
  getIdentity: () => apiRequest<AdminIdentity>('/admin/me'),
  getAnalytics: (days: number) =>
    apiRequest<AdminAnalytics>(`/admin/analytics?days=${days}`),
  getUsers: (params: { q?: string; status?: string; limit?: number; offset?: number }) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') query.set(key, String(value));
    });
    return apiRequest<AdminList<AdminUser>>(`/admin/users?${query.toString()}`);
  },
  setUserSuspension: (userId: string, suspended: boolean) =>
    apiRequest<{ userId: string; suspended: boolean }>(
      `/admin/users/${encodeURIComponent(userId)}/suspension`,
      { method: 'PATCH', body: { suspended } }
    ),
  getReviews: () => apiRequest<AdminList<AdminReview>>('/admin/reviews'),
  decideReview: (profileId: string, status: 'approved' | 'rejected', note?: string) =>
    apiRequest<{ profileId: string; status: string }>(
      `/admin/reviews/${encodeURIComponent(profileId)}`,
      { method: 'PATCH', body: { status, note } }
    ),
  getReports: (status = 'open') =>
    apiRequest<AdminList<AdminReport>>(`/admin/reports?status=${status}`),
  decideReport: (reportId: string, status: 'resolved' | 'dismissed', note?: string) =>
    apiRequest<{ reportId: string; status: string }>(
      `/admin/reports/${encodeURIComponent(reportId)}`,
      { method: 'PATCH', body: { status, note } }
    ),
  getSettings: () => apiRequest<AdminSettings>('/admin/settings'),
  updateSettings: (patch: Partial<AdminSettings>) =>
    apiRequest<AdminSettings>('/admin/settings', { method: 'PATCH', body: patch }),
  getAudit: (limit = 50, offset = 0) =>
    apiRequest<AdminList<AdminAuditLog>>(`/admin/audit?limit=${limit}&offset=${offset}`),
};
