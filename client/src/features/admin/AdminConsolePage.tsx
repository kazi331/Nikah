import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Compass,
  FileCheck2,
  Flag,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  Search,
  Settings2,
  Shield,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Modal } from '../../components/ui/Modal';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/Toast';
import { ApiError } from '../../lib/apiClient';
import {
  adminApi,
  invalidateAdminCache,
  readAdminCache,
  requestAdminCache,
  type AdminActivity,
  type AdminAuditRecord,
  type AdminMetrics,
  type AdminOverview,
  type AdminProfile,
  type AdminReport,
  type AdminReviewDetails,
  type AdminSettings,
} from '../../services/api/adminApi';

type Section = 'overview' | 'profiles' | 'reports' | 'settings' | 'audit';
type ProfileStatus = 'all' | 'pending' | 'approved' | 'rejected';

const EMPTY_METRICS: AdminMetrics = {
  users_total: 0,
  profiles_total: 0,
  active_users: 0,
  suspended_users: 0,
  reports_total: 0,
  open_reports: 0,
  pending_reviews: 0,
};

const EMPTY_SETTINGS: AdminSettings = {
  discovery_enabled: true,
  require_biodata_review: false,
};

const navItems: Array<{ section: Section; label: string; shortLabel: string; icon: typeof BarChart3 }> = [
  { section: 'overview', label: 'Overview & analytics', shortLabel: 'Overview', icon: BarChart3 },
  { section: 'profiles', label: 'Biodata review', shortLabel: 'Review', icon: FileCheck2 },
  { section: 'reports', label: 'Safety reports', shortLabel: 'Reports', icon: Flag },
  { section: 'settings', label: 'Platform settings', shortLabel: 'Settings', icon: Settings2 },
  { section: 'audit', label: 'Audit history', shortLabel: 'Audit', icon: ClipboardList },
];

function getSection(pathname: string): Section {
  const section = pathname.split('/')[2];
  return navItems.some((item) => item.section === section)
    ? (section as Section)
    : 'overview';
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function humanize(value: string): string {
  return value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <section className={`rounded-3xl border border-[#E8E0D6] bg-white p-5 shadow-sm sm:p-6 ${className}`}>
    {children}
  </section>
);

const SectionHeading: React.FC<{ title: string; description?: string }> = ({
  title,
  description,
}) => (
  <div className="mb-5">
    <h2 className="text-lg font-semibold text-[#30242A]">{title}</h2>
    {description && <p className="mt-1 text-sm leading-relaxed text-[#81767A]">{description}</p>}
  </div>
);

const ActivityFeed: React.FC<{ items: AdminActivity[] }> = ({ items }) => (
  <div className="divide-y divide-[#F0EBE5]">
    {items.length ? (
      items.map((item) => (
        <div key={item.id} className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F7F1EB] text-[#762F43]">
            <Activity className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#30242A]">
              {humanize(item.action)} <span className="font-normal text-[#81767A]">· {item.entity_type}</span>
            </p>
            <p className="mt-1 truncate text-xs text-[#81767A]">
              {item.details.note ? String(item.details.note) : item.entity_id}
            </p>
          </div>
          <time className="shrink-0 text-[11px] text-[#81767A]">{formatDate(item.created_at)}</time>
        </div>
      ))
    ) : (
      <p className="py-2 text-sm text-[#81767A]">No administrative actions have been recorded yet.</p>
    )}
  </div>
);

const SignupChart: React.FC<{ points: AdminOverview['signup_trend'] }> = ({ points }) => {
  const max = Math.max(1, ...points.map((point) => point.count));
  const coordinates = points
    .map((point, index) => {
      const x = points.length > 1 ? (index / (points.length - 1)) * 380 + 10 : 200;
      const y = 126 - (point.count / max) * 106;
      return `${x},${y}`;
    })
    .join(' ');
  const total = points.reduce((sum, point) => sum + point.count, 0);

  return (
    <Card>
      <div className="mb-2 flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#81767A]">New member registrations</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-[#30242A]">{total}</p>
          <p className="mt-1 text-xs text-[#81767A]">Daily sign-ups over the last 14 days</p>
        </div>
        <span className="rounded-full bg-[#EFF5EF] px-2.5 py-1 text-xs font-medium text-[#477252]">
          14 days
        </span>
      </div>
      <svg
        role="img"
        aria-label="Daily member sign-ups for the last fourteen days"
        viewBox="0 0 400 150"
        className="mt-5 h-40 w-full overflow-visible"
        preserveAspectRatio="none"
      >
        {[20, 55, 90, 125].map((y) => (
          <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="#F0EBE5" strokeDasharray="4 5" />
        ))}
        <polyline
          points={coordinates}
          fill="none"
          stroke="#762F43"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((point, index) => {
          const x = points.length > 1 ? (index / (points.length - 1)) * 380 + 10 : 200;
          const y = 126 - (point.count / max) * 106;
          return <circle key={point.date} cx={x} cy={y} r="3" fill="#762F43" />;
        })}
      </svg>
      <div className="flex justify-between text-[11px] text-[#81767A]">
        <span>{points[0]?.date}</span>
        <span>{points.at(-1)?.date}</span>
      </div>
    </Card>
  );
};

const MetricCard: React.FC<{
  label: string;
  value: number;
  detail: string;
  icon: typeof Users;
  tone?: 'wine' | 'green' | 'amber';
}> = ({ label, value, detail, icon: Icon, tone = 'wine' }) => {
  const tones = {
    wine: 'bg-[#F7ECEF] text-[#762F43]',
    green: 'bg-[#EFF5EF] text-[#477252]',
    amber: 'bg-[#FAF2E3] text-[#9A6B18]',
  };
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#81767A] sm:text-sm">{label}</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#30242A]">{value.toLocaleString()}</p>
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${tones[tone]}`}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 text-xs text-[#81767A]">{detail}</p>
    </Card>
  );
};

const AdminWorkspaceSkeleton: React.FC = () => (
  <div role="status" aria-label="Loading administration data" className="space-y-5">
    <span className="sr-only">Loading administration data…</span>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="space-y-4 rounded-3xl border border-[#E8E0D6] bg-white p-5">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-3 w-full" />
        </div>
      ))}
    </div>
    <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
      <Skeleton className="h-72 rounded-3xl" />
      <Skeleton className="h-72 rounded-3xl" />
    </div>
    <div className="grid gap-5 xl:grid-cols-2">
      <Skeleton className="h-52 rounded-3xl" />
      <Skeleton className="h-52 rounded-3xl" />
    </div>
  </div>
);

export const AdminConsolePage: React.FC = () => {
  const { pathname } = useLocation();
  const section = getSection(pathname);
  const { showToast } = useToast();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [profiles, setProfiles] = useState<AdminProfile[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [audit, setAudit] = useState<AdminAuditRecord[]>([]);
  const [settings, setSettings] = useState<AdminSettings>(EMPTY_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [profileStatus, setProfileStatus] = useState<ProfileStatus>('pending');
  const [reportStatus, setReportStatus] = useState('open');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState('');
  const loadedViewKey = useRef('');
  const activeLoadId = useRef(0);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timeout);
  }, [search]);

  const loadData = useCallback(async (forceRefresh = false, searchOverride?: string) => {
    const loadId = ++activeLoadId.current;
    const query = searchOverride ?? debouncedSearch;
    const viewKey =
      section === 'profiles'
        ? `profiles:${profileStatus}:${query}`
        : section === 'reports'
          ? `reports:${reportStatus}`
          : section;
    const primaryCacheKey =
      section === 'profiles'
        ? `profiles:${profileStatus}:${query}`
        : section === 'reports'
          ? `reports:${reportStatus}`
          : section;
    const hasViewData =
      loadedViewKey.current === viewKey || readAdminCache(primaryCacheKey) !== undefined;
    setLoading(!hasViewData);
    setRefreshing(hasViewData);
    setError('');
    try {
      const tasks: Promise<unknown>[] = [];
      const loadResource = <T,>(
        key: string,
        request: () => Promise<T>,
        update: (value: T) => void
      ) => {
        const cached = readAdminCache<T>(key);
        if (cached !== undefined) update(cached);
        tasks.push(
          requestAdminCache(key, request, forceRefresh).then((value) => {
            if (activeLoadId.current === loadId) update(value);
            return value;
          })
        );
      };

      if (section === 'overview') {
        loadResource('overview', () => adminApi.getOverview(), (data) => {
          setOverview(data);
          setSettings(data.settings);
        });
        loadResource('profiles:pending:', () => adminApi.getProfiles('', 'pending'), (queue) => {
          setProfiles(queue.slice(0, 5));
        });
        loadResource('reports:open', () => adminApi.getReports('open'), (openReports) => {
          setReports(openReports.slice(0, 5));
        });
      } else if (section === 'profiles') {
        loadResource(`profiles:${profileStatus}:${query}`, () => adminApi.getProfiles(query, profileStatus), setProfiles);
      } else if (section === 'reports') {
        loadResource(`reports:${reportStatus}`, () => adminApi.getReports(reportStatus), setReports);
      } else if (section === 'settings') {
        loadResource('settings', () => adminApi.getSettings(), setSettings);
      } else {
        loadResource('audit', () => adminApi.getAudit(), setAudit);
      }
      await Promise.all(tasks);
      if (activeLoadId.current === loadId) loadedViewKey.current = viewKey;
    } catch (caught) {
      if (activeLoadId.current === loadId) {
        setError(
          caught instanceof ApiError
            ? caught.detail
            : 'Unable to load the administration console. Please try again.'
        );
      }
    } finally {
      if (activeLoadId.current === loadId) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [debouncedSearch, profileStatus, reportStatus, section]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const refreshIfStale = () => {
      if (document.visibilityState === 'visible') void loadData();
    };
    window.addEventListener('focus', refreshIfStale);
    document.addEventListener('visibilitychange', refreshIfStale);
    const interval = window.setInterval(refreshIfStale, 60_000);
    return () => {
      window.removeEventListener('focus', refreshIfStale);
      document.removeEventListener('visibilitychange', refreshIfStale);
      window.clearInterval(interval);
    };
  }, [loadData]);

  const runAction = useCallback(
    async (key: string, action: () => Promise<unknown>, success: string) => {
      setBusyId(key);
      setError('');
      try {
        await action();
        showToast(success);
        invalidateAdminCache();
        await loadData(true);
      } catch (caught) {
        const message =
          caught instanceof ApiError ? caught.detail : 'The action could not be completed.';
        setError(message);
        showToast(message, 'error');
      } finally {
        setBusyId('');
      }
    },
    [loadData, showToast]
  );

  const currentMetrics = overview?.metrics ?? EMPTY_METRICS;
  const heading = useMemo(
    () => navItems.find((item) => item.section === section)?.label ?? navItems[0].label,
    [section]
  );
  const sectionDescription = {
    overview: 'Member growth, moderation workload, and platform health at a glance.',
    profiles: 'Review complete biodata before making moderation decisions.',
    reports: 'Investigate member safety concerns and record clear outcomes.',
    settings: 'Manage discovery access and biodata review policy.',
    audit: 'Trace moderation decisions, account actions, and policy changes.',
  }[section];
  const isListSection = section === 'profiles' || section === 'reports';
  const showHeaderRefreshState = !isListSection && (refreshing || loading);

  return (
    <div className="space-y-6 py-5 sm:space-y-8 sm:py-8">
      <header className="flex flex-col justify-between gap-5 border-b border-[#E8E0D6] pb-5 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#E8D8D0] bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#762F43]">
            <Shield className="h-3.5 w-3.5" /> Administration
          </div>
          <h1 className="font-editorial text-3xl font-semibold leading-tight text-[#30242A] sm:text-4xl">
            {heading}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#81767A]">
            {sectionDescription}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadData(true)}
          disabled={showHeaderRefreshState}
          className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-[#762F43] px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#642739] disabled:cursor-wait disabled:opacity-60 sm:w-auto sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${showHeaderRefreshState ? 'animate-spin' : ''}`} />
          {showHeaderRefreshState ? 'Updating data' : 'Refresh data'}
        </button>
      </header>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[220px_minmax(0,1fr)] xl:gap-8">
        <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <nav
            aria-label="Administration"
            className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:block lg:space-y-1 lg:overflow-visible lg:rounded-2xl lg:border lg:border-[#E8E0D6] lg:bg-white lg:p-2 lg:shadow-sm"
          >
            <p className="hidden px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9A8E92] lg:block">
              Workspace
            </p>
            {navItems.map(({ section: itemSection, label, shortLabel, icon: Icon }) => (
              <NavLink
                key={itemSection}
                end={itemSection === 'overview'}
                to={itemSection === 'overview' ? '/admin' : `/admin/${itemSection}`}
                className={({ isActive }) =>
                  `inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl border px-3 text-xs font-semibold transition-colors lg:flex lg:min-h-12 lg:w-full lg:px-3 lg:text-sm ${isActive
                    ? 'border-[#762F43] bg-[#762F43] text-white shadow-sm'
                    : 'border-[#E8E0D6] bg-white text-[#65585D] hover:border-[#D7C8BE] hover:bg-[#FBF9F6] lg:border-transparent lg:bg-transparent lg:hover:border-transparent'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="lg:hidden">{shortLabel}</span>
                <span className="hidden lg:inline">{label}</span>
              </NavLink>
            ))}
          </nav>
        </aside>

        <section className="min-w-0 space-y-5">
          {error && (
            <div role="alert" className="flex items-start gap-3 rounded-2xl border border-[#EACACA] bg-[#FFF5F4] p-4 text-sm text-[#8D3434]">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{error.includes('Administrator access') ? 'Access restricted' : 'Could not complete request'}</p>
                <p className="mt-1 leading-relaxed">{error}</p>
                {/* {error.includes('Administrator access') && (
                  <p className="mt-2 text-xs">Ask an administrator to add your verified phone number to the server's ADMIN_PHONES setting.</p>
                )} */}
              </div>
              <button type="button" aria-label="Dismiss error" onClick={() => setError('')} className="rounded p-1 hover:bg-[#FBE8E6]">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {loading && section !== 'profiles' && section !== 'reports' ? (
            <AdminWorkspaceSkeleton />
          ) : (
            <>
              {section === 'overview' && (
                <OverviewSection
                  overview={overview}
                  metrics={currentMetrics}
                  profiles={profiles}
                  reports={reports}
                />
              )}
              {section === 'profiles' && (
                <ProfilesSection
                  profiles={profiles}
                  loading={loading}
                  search={search}
                  onSearch={setSearch}
                  status={profileStatus}
                  onStatus={setProfileStatus}
                  notes={notes}
                  onNote={(id, value) => setNotes((current) => ({ ...current, [id]: value }))}
                  busyId={busyId}
                  onReview={(profile, status) =>
                    void runAction(
                      profile.id,
                      () => adminApi.reviewProfile(profile.id, status, notes[profile.id]),
                      status === 'approved' ? `${profile.code} approved` : `${profile.code} returned for changes`
                    )
                  }
                  onSuspend={(profile, note) =>
                    void runAction(
                      profile.user_id,
                      () =>
                        adminApi.setSuspended(
                          profile.user_id,
                          !profile.suspended,
                          profile.suspended ? undefined : note
                        ),
                      profile.suspended ? 'Member reinstated' : 'Member suspended'
                    )
                  }
                  onRefresh={() => void loadData(true, search.trim())}
                />
              )}
              {section === 'reports' && (
                <ReportsSection
                  reports={reports}
                  loading={loading}
                  status={reportStatus}
                  onStatus={setReportStatus}
                  notes={notes}
                  onNote={(id, value) => setNotes((current) => ({ ...current, [id]: value }))}
                  busyId={busyId}
                  onDecision={(report, status) =>
                    void runAction(
                      report.id,
                      () => adminApi.decideReport(report.id, status, notes[report.id]),
                      status === 'resolved' ? 'Report marked resolved' : 'Report dismissed'
                    )
                  }
                />
              )}
              {section === 'settings' && (
                <SettingsSection
                  settings={settings}
                  busyId={busyId}
                  onToggle={(key, value) =>
                    void runAction(
                      key,
                      async () => {
                        await adminApi.updateSetting(key, value);
                        setSettings((current) => ({ ...current, [key]: value }));
                      },
                      'Platform policy updated'
                    )
                  }
                />
              )}
              {section === 'audit' && <AuditSection records={audit} />}
            </>
          )}
        </section>
      </div>
    </div>
  );
};

const OverviewSection: React.FC<{
  overview: AdminOverview | null;
  metrics: AdminMetrics;
  profiles: AdminProfile[];
  reports: AdminReport[];
}> = ({ overview, metrics, profiles, reports }) => (
  <div className="space-y-6">
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <MetricCard label="Registered members" value={metrics.users_total} detail="All verified accounts" icon={Users} />
      <MetricCard label="Completed biodata" value={metrics.profiles_total} detail={`${metrics.active_users} member accounts currently visible`} icon={BadgeCheck} tone="green" />
      <MetricCard label="Awaiting review" value={metrics.pending_reviews} detail="Profiles requiring moderator attention" icon={FileCheck2} tone="amber" />
      <MetricCard label="Open safety reports" value={metrics.open_reports} detail={`${metrics.reports_total} reports received in total`} icon={AlertTriangle} tone="amber" />
    </div>

    {metrics.suspended_users > 0 && (
      <div className="flex items-center gap-3 rounded-2xl border border-[#E8E0D6] bg-white px-4 py-3 text-sm text-[#65585D]">
        <LockKeyhole className="h-4 w-4 text-[#762F43]" />
        <span><strong className="text-[#30242A]">{metrics.suspended_users}</strong> member account{metrics.suspended_users === 1 ? '' : 's'} currently suspended.</span>
      </div>
    )}

    <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
      {overview && <SignupChart points={overview.signup_trend} />}
      <Card>
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#30242A]">Review queue</h2>
            <p className="mt-1 text-sm text-[#81767A]">Profiles waiting for a moderator decision</p>
          </div>
          <NavLink to="/admin/profiles" className="inline-flex items-center gap-1 text-xs font-semibold text-[#762F43] hover:underline">
            Open queue <ChevronRight className="h-4 w-4" />
          </NavLink>
        </div>
        <div className="divide-y divide-[#F0EBE5]">
          {profiles.length ? profiles.map((profile) => (
            <div key={profile.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#30242A]">{profile.name}</p>
                <p className="mt-1 text-xs text-[#81767A]">{profile.code} · {humanize(profile.division)}</p>
              </div>
              <span className="rounded-full bg-[#FAF2E3] px-2.5 py-1 text-[11px] font-semibold text-[#9A6B18]">Review</span>
            </div>
          )) : <p className="py-3 text-sm text-[#81767A]">No profiles are awaiting review.</p>}
        </div>
      </Card>
    </div>

    <div className="grid gap-5 xl:grid-cols-2">
      <Card>
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#30242A]">Latest reports</h2>
            <p className="mt-1 text-sm text-[#81767A]">Member-submitted safety concerns</p>
          </div>
          <NavLink to="/admin/reports" className="inline-flex items-center gap-1 text-xs font-semibold text-[#762F43] hover:underline">
            Manage reports <ChevronRight className="h-4 w-4" />
          </NavLink>
        </div>
        <div className="divide-y divide-[#F0EBE5]">
          {reports.length ? reports.map((report) => (
            <div key={report.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#30242A]">{report.profile_name} · {report.profile_code}</p>
                <p className="mt-1 truncate text-xs text-[#81767A]">{humanize(report.reason)}</p>
              </div>
              <span className="rounded-full bg-[#FFF0EF] px-2.5 py-1 text-[11px] font-semibold text-[#9B4141]">Open</span>
            </div>
          )) : <p className="py-3 text-sm text-[#81767A]">No open safety reports. Thank you for keeping the community safe.</p>}
        </div>
      </Card>
      <Card>
        <SectionHeading title="Recent admin activity" description="A traceable record of moderation and platform changes" />
        <ActivityFeed items={overview?.recent_activity ?? []} />
      </Card>
    </div>

    <div className="grid gap-3 sm:grid-cols-2">
      <PolicyPill
        icon={Compass}
        label="Member discovery"
        value={overview?.settings.discovery_enabled ? 'Enabled' : 'Paused'}
        active={Boolean(overview?.settings.discovery_enabled)}
      />
      <PolicyPill
        icon={Shield}
        label="Biodata review policy"
        value={overview?.settings.require_biodata_review ? 'Required before discovery' : 'Optional'}
        active={Boolean(overview?.settings.require_biodata_review)}
      />
    </div>
  </div>
);

const PolicyPill: React.FC<{ icon: typeof Compass; label: string; value: string; active: boolean }> = ({
  icon: Icon,
  label,
  value,
  active,
}) => (
  <div className="flex items-center gap-3 rounded-2xl border border-[#E8E0D6] bg-white p-4">
    <Icon className="h-5 w-5 text-[#762F43]" />
    <div className="min-w-0 flex-1">
      <p className="text-xs text-[#81767A]">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold text-[#30242A]">{value}</p>
    </div>
    <span className={`h-2.5 w-2.5 rounded-full ${active ? 'bg-[#4E8A5E]' : 'bg-[#B9ADB0]'}`} />
  </div>
);

const ProfilesSection: React.FC<{
  profiles: AdminProfile[];
  loading: boolean;
  search: string;
  onSearch: (value: string) => void;
  status: ProfileStatus;
  onStatus: (value: ProfileStatus) => void;
  notes: Record<string, string>;
  onNote: (id: string, value: string) => void;
  busyId: string;
  onReview: (profile: AdminProfile, status: 'approved' | 'rejected') => void;
  onSuspend: (profile: AdminProfile, note?: string) => void;
  onRefresh: () => void;
}> = ({ profiles, loading, search, onSearch, status, onStatus, notes, onNote, busyId, onReview, onSuspend, onRefresh }) => (
  <ProfilesReviewPanel
    profiles={profiles}
    loading={loading}
    search={search}
    onSearch={onSearch}
    status={status}
    onStatus={onStatus}
    notes={notes}
    onNote={onNote}
    busyId={busyId}
    onReview={onReview}
    onSuspend={onSuspend}
    onRefresh={onRefresh}
  />
);

const ProfilesReviewPanel: React.FC<{
  profiles: AdminProfile[];
  loading: boolean;
  search: string;
  onSearch: (value: string) => void;
  status: ProfileStatus;
  onStatus: (value: ProfileStatus) => void;
  notes: Record<string, string>;
  onNote: (id: string, value: string) => void;
  busyId: string;
  onReview: (profile: AdminProfile, status: 'approved' | 'rejected') => void;
  onSuspend: (profile: AdminProfile, note?: string) => void;
  onRefresh: () => void;
}> = ({ profiles, loading, search, onSearch, status, onStatus, notes, onNote, busyId, onReview, onSuspend, onRefresh }) => {
  const [openProfileId, setOpenProfileId] = useState('');
  const [details, setDetails] = useState<Record<string, AdminReviewDetails>>({});
  const [detailErrors, setDetailErrors] = useState<Record<string, string>>({});
  const [loadingDetailsId, setLoadingDetailsId] = useState('');
  const selectedProfile = profiles.find((profile) => profile.id === openProfileId);
  const selectedDetails = selectedProfile ? details[selectedProfile.id] : undefined;
  const canApprove = Boolean(selectedProfile && selectedProfile.review_status !== 'approved');
  const canReject = Boolean(selectedProfile && selectedProfile.review_status !== 'rejected');
  const canSuspend = Boolean(
    selectedProfile &&
    !selectedProfile.suspended &&
    selectedProfile.review_status !== 'rejected'
  );
  const canReinstate = Boolean(selectedProfile?.suspended);
  const actionNote = selectedProfile ? (notes[selectedProfile.id] ?? '').trim() : '';

  const loadReviewDetails = async (profile: AdminProfile) => {
    setDetailErrors((current) => ({ ...current, [profile.id]: '' }));
    const cacheKey = `profile-details:${profile.id}`;
    const cachedDetails = readAdminCache<AdminReviewDetails>(cacheKey);
    if (cachedDetails) {
      setDetails((current) => ({ ...current, [profile.id]: cachedDetails }));
    }
    if (!cachedDetails) setLoadingDetailsId(profile.id);
    try {
      const data = await requestAdminCache(
        cacheKey,
        () => adminApi.getProfileReviewDetails(profile.id)
      );
      setDetails((current) => ({ ...current, [profile.id]: data }));
    } catch (caught) {
      const message =
        caught instanceof ApiError
          ? caught.detail
          : 'Unable to load full biodata. Please try again.';
      setDetailErrors((current) => ({ ...current, [profile.id]: message }));
    } finally {
      setLoadingDetailsId((current) => (current === profile.id ? '' : current));
    }
  };

  const openProfileReview = async (profile: AdminProfile) => {
    setOpenProfileId(profile.id);
    onNote(profile.id, '');
    await loadReviewDetails(profile);
  };

  const closeProfileModal = () => {
    setOpenProfileId('');
  };

  return (
    <>
      <Card>
        <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#30242A]">Member biodata</h2>
            <p className="mt-1 text-sm text-[#81767A]">Review submissions, search member records, and manage account visibility.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative min-w-0 sm:w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A8E92]" />
              <input
                value={search}
                onChange={(event) => onSearch(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter') onRefresh(); }}
                placeholder="Search name, code, phone"
                className="h-10 w-full rounded-xl border border-[#E8E0D6] bg-[#FBF9F6] pl-9 pr-3 text-sm outline-none focus:border-[#762F43]"
              />
            </label>
            <select
              aria-label="Filter profile review status"
              value={status}
              onChange={(event) => onStatus(event.target.value as ProfileStatus)}
              className="h-10 rounded-xl border border-[#E8E0D6] bg-white px-3 text-sm text-[#55474D] outline-none focus:border-[#762F43]"
            >
              <option value="pending">Awaiting review</option>
              <option value="all">All profiles</option>
              <option value="approved">Approved</option>
              <option value="rejected">Returned</option>
            </select>
          </div>
        </div>
        <div className="space-y-3">
          {loading ? (
            <AdminListSkeleton label="Loading biodata profiles" />
          ) : profiles.length ? profiles.map((profile) => (
            <div key={profile.id} className="rounded-2xl border border-[#F0EBE5] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-[#30242A]">{profile.name}</h3>
                    <span className="rounded-full bg-[#F7F1EB] px-2 py-0.5 text-[11px] font-semibold text-[#65585D]">{profile.code}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${profile.review_status === 'approved' ? 'bg-[#EFF5EF] text-[#477252]' :
                        profile.review_status === 'rejected' ? 'bg-[#FFF0EF] text-[#9B4141]' : 'bg-[#FAF2E3] text-[#9A6B18]'
                      }`}>{humanize(profile.review_status)}</span>
                    {profile.suspended && <span className="rounded-full bg-[#FFF0EF] px-2 py-0.5 text-[11px] font-semibold text-[#9B4141]">Suspended</span>}
                  </div>
                  <p className="mt-1 text-sm text-[#65585D]">{profile.phone} · {humanize(profile.gender)} · {humanize(profile.division)}</p>
                  <p className="mt-1 text-xs text-[#81767A]">Joined {formatDate(profile.created_at)} · Visibility: {humanize(profile.visibility)}</p>
                  {profile.review_note && <p className="mt-2 text-xs text-[#65585D]">Moderator note: {profile.review_note}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => void openProfileReview(profile)}
                  aria-controls="biodata-review-modal"
                  className="inline-flex min-h-10 self-start items-center gap-2 rounded-xl border border-[#762F43]/30 px-4 text-sm font-semibold text-[#762F43] hover:bg-[#FDF6F8] sm:self-center sm:shrink-0"
                >
                  {loadingDetailsId === profile.id ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileCheck2 className="h-4 w-4" />
                  )}
                  Review
                </button>
              </div>
            </div>
          )) : <EmptyState title="No profiles match this view" description="Try changing the status filter or search terms." />}
        </div>
      </Card>

      <Modal
        id="biodata-review-modal"
        open={Boolean(selectedProfile)}
        onClose={closeProfileModal}
        title={selectedProfile ? `${selectedProfile.name} · ${selectedProfile.code}` : 'Member biodata'}
        subtitle="Review the complete biodata and choose an action below. Profile access is recorded."
        size="xl"
        footer={
          selectedProfile &&
            selectedDetails &&
            loadingDetailsId !== selectedProfile.id &&
            !detailErrors[selectedProfile.id] ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#81767A]">Your profile view is recorded for moderation.</span>
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" onClick={closeProfileModal} className="min-h-10 rounded-xl border border-[#E8E0D6] px-4 text-xs font-semibold text-[#65585D] hover:bg-white">
                  Close
                </button>
                {canApprove && (
                  <button
                    type="button"
                    onClick={() => onReview(selectedProfile, 'approved')}
                    disabled={busyId === selectedProfile.id || busyId === selectedProfile.user_id}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#762F43] px-4 text-xs font-semibold text-white hover:bg-[#642739] disabled:opacity-50"
                  >
                    {busyId === selectedProfile.id || busyId === selectedProfile.user_id
                      ? <LoaderCircle className="h-4 w-4 animate-spin" />
                      : <Check className="h-4 w-4" />}
                    Approve
                  </button>
                )}
                {canReject && (
                  <button
                    type="button"
                    onClick={() => onReview(selectedProfile, 'rejected')}
                    disabled={!actionNote || busyId === selectedProfile.id || busyId === selectedProfile.user_id}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#EACACA] px-4 text-xs font-semibold text-[#9B4141] hover:bg-[#FFF5F4] disabled:opacity-50"
                  >
                    <X className="h-4 w-4" /> Reject / return
                  </button>
                )}
                {canSuspend && (
                  <button
                    type="button"
                    onClick={() => onSuspend(selectedProfile, actionNote)}
                    disabled={!actionNote || busyId === selectedProfile.user_id}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#E8E0D6] px-4 text-xs font-semibold text-[#65585D] hover:bg-white disabled:opacity-50"
                  >
                    <LockKeyhole className="h-4 w-4" /> Suspend
                  </button>
                )}
                {canReinstate && (
                  <button
                    type="button"
                    onClick={() => onSuspend(selectedProfile)}
                    disabled={busyId === selectedProfile.user_id}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#762F43] px-4 text-xs font-semibold text-white hover:bg-[#642739] disabled:opacity-50"
                  >
                    {busyId === selectedProfile.user_id
                      ? <LoaderCircle className="h-4 w-4 animate-spin" />
                      : <LockKeyhole className="h-4 w-4" />}
                    Reinstate
                  </button>
                )}
              </div>
            </div>
          ) : undefined
        }
      >
        {selectedProfile && loadingDetailsId === selectedProfile.id ? (
          <BiodataReviewSkeleton />
        ) : selectedProfile && detailErrors[selectedProfile.id] ? (
          <div role="alert" className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-sm text-[#8D3434]">{detailErrors[selectedProfile.id]}</p>
            <button
              type="button"
              onClick={() => void loadReviewDetails(selectedProfile)}
              className="rounded-xl border border-[#EACACA] px-4 py-2 text-sm font-semibold text-[#9B4141]"
            >
              Retry loading biodata
            </button>
          </div>
        ) : selectedDetails ? (
          <div className="space-y-5">
            <ReviewDetails details={selectedDetails} />
            {(canReject || canSuspend) && (
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#30242A]" htmlFor={`review-note-${selectedProfile?.id}`}>
                  Admin note <span className="font-normal text-[#81767A]">(required for rejection and suspension)</span>
                </label>
                <textarea
                  id={`review-note-${selectedProfile?.id}`}
                  value={selectedProfile ? notes[selectedProfile.id] ?? '' : ''}
                  onChange={(event) => selectedProfile && onNote(selectedProfile.id, event.target.value)}
                  required
                  maxLength={500}
                  rows={3}
                  placeholder="Explain the reason for returning this biodata or suspending the account"
                  className="w-full resize-y rounded-xl border border-[#E8E0D6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#762F43]"
                />
                <p className="mt-1 text-xs text-[#81767A]">
                  This note will be saved with the moderation record. For biodata returns, it will also be shared with the member.
                </p>
              </div>
            )}
          </div>
        ) : null}
      </Modal>
    </>
  );
};

function formatDetailValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return 'Not provided';
  if (typeof value === 'object' && !Array.isArray(value)) {
    const bilingual = value as { en?: unknown; bn?: unknown };
    const english = typeof bilingual.en === 'string' ? bilingual.en.trim() : '';
    const bangla = typeof bilingual.bn === 'string' ? bilingual.bn.trim() : '';
    if (english && bangla && english !== bangla) return `${english} · ${bangla}`;
    return english || bangla || 'Not provided';
  }
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

const BiodataReviewSkeleton: React.FC = () => (
  <div role="status" aria-label="Loading complete member biodata" className="space-y-5">
    <span className="sr-only">Loading complete member biodata…</span>
    <div className="flex flex-col gap-3 rounded-2xl bg-[#FBF9F6] p-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="w-full space-y-3">
        <Skeleton className="h-5 w-56 max-w-full" />
        <Skeleton className="h-3 w-44 max-w-full" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-6 w-28 rounded-full" />
        <Skeleton className="h-6 w-32 rounded-full" />
      </div>
    </div>
    <div className="flex gap-3">
      <Skeleton className="h-36 w-28 shrink-0 rounded-xl" />
      <Skeleton className="h-36 w-28 shrink-0 rounded-xl" />
    </div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 12 }, (_, index) => (
        <div key={index} className="space-y-2">
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-4 w-full" />
        </div>
      ))}
    </div>
  </div>
);

const ReviewDetails: React.FC<{ details: AdminReviewDetails }> = ({ details }) => {
  const fields: Array<{ label: string; value: unknown }> = [
    { label: 'Full name', value: details.name },
    { label: 'Gender', value: humanize(details.gender) },
    { label: 'Date of birth / age', value: `${details.date_of_birth} · ${details.age}` },
    { label: 'Height', value: `${details.height_cm} cm` },
    { label: 'Blood group', value: details.blood_group },
    { label: 'Marital status', value: humanize(details.marital_status) },
    { label: 'Religion', value: humanize(details.religion) },
    { label: 'Managed by', value: `${humanize(details.managed_by)}${details.guardian_relation ? ` · ${humanize(details.guardian_relation)}` : ''}` },
    { label: 'Location', value: [details.upazila, details.district, details.division].filter(Boolean).map(humanize).join(', ') },
    { label: 'Hometown', value: details.hometown },
    { label: 'Current location', value: details.current_location },
    { label: 'About', value: details.about },
    { label: 'Education', value: [humanize(details.education_level), details.education_degree, details.institution].map(formatDetailValue).filter((value) => value !== 'Not provided').join(' · ') },
    { label: 'Education details', value: details.education_details },
    { label: 'SSC / HSC years', value: [details.ssc_year, details.hsc_year].filter(Boolean).join(' · ') },
    { label: 'Career', value: [details.profession_title, details.profession_category, details.organization].map(formatDetailValue).filter((value) => value !== 'Not provided').join(' · ') },
    { label: 'Career details', value: details.career_details },
    { label: 'Family type', value: details.family_type },
    { label: 'Father occupation', value: details.father_occupation },
    { label: 'Mother occupation', value: details.mother_occupation },
    { label: 'Siblings', value: details.siblings_summary },
    { label: 'Family background', value: details.family_background },
    { label: 'Guardian', value: details.guardian_name },
    { label: 'Guardian relationship', value: details.guardian_relation },
    { label: 'Guardian phone', value: details.guardian_phone },
    { label: 'Religious practice', value: humanize(details.religious_practice_level) },
    { label: 'Prayer habit', value: details.prayer_habit },
    { label: 'Religious notes', value: details.religious_practices },
    { label: 'Lifestyle', value: details.lifestyle },
    { label: 'Dietary preference', value: details.dietary_preference },
    { label: 'Smoking habit', value: details.smoking_habit },
    { label: 'Partner age range', value: `${details.partner_age_min}–${details.partner_age_max}` },
    { label: 'Partner height range', value: details.partner_height_range },
    { label: 'Partner location preference', value: details.partner_location_pref },
    { label: 'Partner expectations', value: details.partner_expectations },
  ];

  return (
    <div className="space-y-4 rounded-2xl bg-[#FBF9F6] p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h4 className="text-sm font-bold text-[#30242A]">Complete biodata · {details.code}</h4>
          <p className="mt-1 text-xs text-[#65585D]">Account: {details.member.phone} · Review status: {humanize(details.review.status)}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px]">
          <span className="rounded-full bg-white px-2.5 py-1 text-[#65585D]">Phone verified: {details.member.phone_verified_at ? 'Yes' : 'No'}</span>
          <span className="rounded-full bg-white px-2.5 py-1 text-[#65585D]">Identity verified: {details.member.identity_verified_at ? 'Yes' : 'No'}</span>
          <span className="rounded-full bg-white px-2.5 py-1 text-[#65585D]">Visible: {humanize(details.member.profile_visibility)}</span>
        </div>
      </div>
      {details.photos.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {details.photos.map((photo, index) => (
            <img key={`${details.id}-photo-${index}`} src={photo} alt={`${formatDetailValue(details.name)} biodata photo ${index + 1}`} className="h-36 w-28 rounded-xl border border-[#E8E0D6] bg-white object-cover" />
          ))}
        </div>
      )}
      <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
        {fields.map((field) => (
          <div key={field.label} className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#81767A]">{field.label}</p>
            <p className="mt-1 whitespace-pre-wrap break-words text-sm text-[#30242A]">{formatDetailValue(field.value)}</p>
          </div>
        ))}
      </div>
      {details.review.note && (
        <p className="rounded-xl border border-[#E8E0D6] bg-white p-3 text-sm text-[#65585D]">
          Previous moderator note: {details.review.note}
        </p>
      )}
      <div className="grid gap-x-6 gap-y-3 border-t border-[#E8E0D6] pt-4 sm:grid-cols-2 xl:grid-cols-3">
        {[
          { label: 'Member since', value: details.member.created_at },
          { label: 'Profile last updated', value: details.member.updated_at },
          { label: 'Onboarding completed', value: details.member.onboarding_completed },
          { label: 'Search discoverable', value: details.member.discoverable_in_search },
          { label: 'Photo privacy', value: humanize(details.member.photo_privacy) },
          { label: 'Contact privacy', value: humanize(details.member.contact_privacy) },
          { label: 'Identity verified at', value: details.member.identity_verified_at },
          { label: 'Previous biodata review', value: details.member.biodata_reviewed_at },
        ].map((field) => (
          <div key={field.label} className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#81767A]">{field.label}</p>
            <p className="mt-1 break-words text-sm text-[#30242A]">{formatDetailValue(field.value)}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

const ReportsSection: React.FC<{
  reports: AdminReport[];
  loading: boolean;
  status: string;
  onStatus: (value: string) => void;
  notes: Record<string, string>;
  onNote: (id: string, value: string) => void;
  busyId: string;
  onDecision: (report: AdminReport, status: 'resolved' | 'dismissed') => void;
}> = ({ reports, loading, status, onStatus, notes, onNote, busyId, onDecision }) => (
  <Card>
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-lg font-semibold text-[#30242A]">Safety and trust queue</h2>
        <p className="mt-1 text-sm text-[#81767A]">Investigate member reports and record the resolution for auditability.</p>
      </div>
      <select aria-label="Filter report status" value={status} onChange={(event) => onStatus(event.target.value)} className="h-10 rounded-xl border border-[#E8E0D6] bg-white px-3 text-sm outline-none focus:border-[#762F43]">
        <option value="open">Open reports</option>
        <option value="resolved">Resolved</option>
        <option value="dismissed">Dismissed</option>
        <option value="all">All reports</option>
      </select>
    </div>
    <div className="space-y-3">
      {loading ? (
        <AdminListSkeleton label="Loading safety reports" />
      ) : reports.length ? reports.map((report) => (
        <article key={report.id} className="rounded-2xl border border-[#F0EBE5] p-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-[#30242A]">{report.profile_name}</h3>
                <span className="rounded-full bg-[#F7F1EB] px-2 py-0.5 text-[11px] font-semibold text-[#65585D]">{report.profile_code}</span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${report.status === 'open' ? 'bg-[#FFF0EF] text-[#9B4141]' : 'bg-[#EFF5EF] text-[#477252]'}`}>{humanize(report.status)}</span>
              </div>
              <p className="mt-1 text-sm text-[#65585D]">Reason: {humanize(report.reason)}</p>
              <p className="mt-1 text-xs text-[#81767A]">Reported {formatDate(report.created_at)} · Profile owner {report.profile_phone}</p>
              {report.resolution_note && <p className="mt-2 rounded-xl bg-[#FBF9F6] p-2 text-xs text-[#65585D]">Resolution: {report.resolution_note}</p>}
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#81767A]"><AlertTriangle className="h-4 w-4 text-[#9A6B18]" /> Review with care</span>
          </div>
          {report.status === 'open' && (
            <div className="mt-4 border-t border-[#F0EBE5] pt-3">
              <label className="sr-only" htmlFor={`report-note-${report.id}`}>Resolution note for report</label>
              <input id={`report-note-${report.id}`} value={notes[report.id] ?? ''} onChange={(event) => onNote(report.id, event.target.value)} maxLength={500} placeholder="Add a brief resolution note (optional)" className="h-10 w-full rounded-xl border border-[#E8E0D6] bg-[#FBF9F6] px-3 text-sm outline-none focus:border-[#762F43]" />
              <div className="mt-2 flex justify-end gap-2">
                <button type="button" disabled={busyId === report.id} onClick={() => onDecision(report, 'dismissed')} className="min-h-9 rounded-xl border border-[#E8E0D6] px-3 text-xs font-semibold text-[#65585D] hover:bg-[#FBF9F6] disabled:opacity-50">Dismiss report</button>
                <button type="button" disabled={busyId === report.id} onClick={() => onDecision(report, 'resolved')} className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-[#762F43] px-3 text-xs font-semibold text-white hover:bg-[#642739] disabled:opacity-50">
                  {busyId === report.id ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Resolve
                </button>
              </div>
            </div>
          )}
        </article>
      )) : <EmptyState title="No reports in this view" description="New member safety reports will appear here." />}
    </div>
  </Card>
);

const AdminListSkeleton: React.FC<{ label: string }> = ({ label }) => (
  <div role="status" aria-label={label} className="space-y-3">
    <span className="sr-only">{label}…</span>
    {[0, 1, 2].map((row) => (
      <div
        key={row}
        aria-hidden="true"
        className="rounded-2xl border border-[#F0EBE5] p-4"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-16 rounded-full bg-[#F7F1EB]" />
            </div>
            <Skeleton className="h-3 w-2/3" />
          </div>
          <Skeleton className="h-9 w-24 shrink-0 rounded-xl bg-[#F7F1EB]" />
        </div>
      </div>
    ))}
  </div>
);

const SettingsSection: React.FC<{
  settings: AdminSettings;
  busyId: string;
  onToggle: (key: keyof AdminSettings, value: boolean) => void;
}> = ({ settings, busyId, onToggle }) => (
  <div className="space-y-5">
    <Card>
      <SectionHeading title="Discovery & safety policy" description="Changes are persisted server-side, audited, and apply to member-facing discovery." />
      <div className="divide-y divide-[#F0EBE5]">
        <SettingRow
          icon={Compass}
          title="Member discovery"
          description="Allow members and guests to browse eligible biodata. Turning this off pauses all profile discovery."
          enabled={settings.discovery_enabled}
          busy={busyId === 'discovery_enabled'}
          onToggle={() => onToggle('discovery_enabled', !settings.discovery_enabled)}
        />
        <SettingRow
          icon={FileCheck2}
          title="Require biodata review"
          description="Hold unreviewed and edited profiles out of discovery until an administrator approves them."
          enabled={settings.require_biodata_review}
          busy={busyId === 'require_biodata_review'}
          onToggle={() => onToggle('require_biodata_review', !settings.require_biodata_review)}
        />
      </div>
    </Card>
    <Card className="border-[#EADBC8] bg-[#FFFCF7]">
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6B18]" />
        <div>
          <h3 className="text-sm font-semibold text-[#30242A]">Operational controls</h3>
          <p className="mt-1 text-sm leading-relaxed text-[#65585D]">
            Account suspension pauses profile visibility and preserves the previous visibility preference for reinstatement. These controls do not delete member data or conversations.
          </p>
        </div>
      </div>
    </Card>
  </div>
);

const SettingRow: React.FC<{
  icon: typeof Compass;
  title: string;
  description: string;
  enabled: boolean;
  busy: boolean;
  onToggle: () => void;
}> = ({ icon: Icon, title, description, enabled, busy, onToggle }) => (
  <div className="flex items-start gap-4 py-5 first:pt-0 last:pb-0">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F7ECEF] text-[#762F43]">
      <Icon className="h-5 w-5" />
    </span>
    <div className="min-w-0 flex-1">
      <h3 className="text-sm font-semibold text-[#30242A]">{title}</h3>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#81767A]">{description}</p>
      <p className={`mt-2 text-xs font-semibold ${enabled ? 'text-[#477252]' : 'text-[#9B4141]'}`}>{enabled ? 'Enabled' : 'Disabled'}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={`${enabled ? 'Disable' : 'Enable'} ${title.toLowerCase()}`}
      onClick={onToggle}
      disabled={busy}
      className={`relative mt-1 flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors disabled:opacity-60 ${enabled ? 'bg-[#762F43]' : 'bg-[#C8BEC1]'}`}
    >
      {busy ? <LoaderCircle className="mx-auto h-4 w-4 animate-spin text-white" /> : <span className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${enabled ? 'translate-x-5' : 'translate-x-0'}`} />}
    </button>
  </div>
);

const AuditSection: React.FC<{ records: AdminAuditRecord[] }> = ({ records }) => (
  <Card>
    <SectionHeading title="Administrative audit history" description="Recent policy changes, profile decisions, and member account actions." />
    {records.length ? (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#E8E0D6] text-xs uppercase tracking-wide text-[#81767A]">
              <th className="pb-3 pr-4 font-semibold">Action</th>
              <th className="pb-3 pr-4 font-semibold">Record</th>
              <th className="pb-3 pr-4 font-semibold">Administrator</th>
              <th className="pb-3 pr-4 font-semibold">Details</th>
              <th className="pb-3 font-semibold">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0EBE5]">
            {records.map((record) => (
              <tr key={record.id} className="align-top">
                <td className="py-3 pr-4 font-semibold text-[#30242A]">{humanize(record.action)}</td>
                <td className="py-3 pr-4 text-[#65585D]">{humanize(record.entity_type)} · <span className="font-mono text-xs">{record.entity_id}</span></td>
                <td className="py-3 pr-4 text-[#65585D]">{record.admin_phone}</td>
                <td className="max-w-56 py-3 pr-4 text-xs text-[#81767A]">{JSON.stringify(record.details)}</td>
                <td className="whitespace-nowrap py-3 text-xs text-[#81767A]">{formatDate(record.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : <EmptyState title="No administrative changes yet" description="Actions taken in this console will be recorded here." />}
  </Card>
);

const EmptyState: React.FC<{ title: string; description: string }> = ({ title, description }) => (
  <div className="rounded-2xl border border-dashed border-[#E8E0D6] px-5 py-10 text-center">
    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#F7F1EB] text-[#762F43]">
      <ClipboardList className="h-5 w-5" />
    </div>
    <h3 className="mt-3 text-sm font-semibold text-[#30242A]">{title}</h3>
    <p className="mt-1 text-sm text-[#81767A]">{description}</p>
  </div>
);
