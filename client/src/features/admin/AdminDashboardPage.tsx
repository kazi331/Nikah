import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  FileCheck2,
  Flag,
  Heart,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  RefreshCw,
  Search,
  Settings2,
  Shield,
  ShieldCheck,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../../lib/apiClient';
import { useAppState } from '../../services/AppStateContext';
import {
  adminApi,
  type AdminAnalytics,
  type AdminAuditLog,
  type AdminIdentity,
  type AdminReport,
  type AdminReview,
  type AdminSettings,
  type AdminUser,
} from '../../services/api/adminApi';
import { useToast } from '../../components/ui/Toast';

type AdminSection = 'overview' | 'users' | 'reviews' | 'reports' | 'settings' | 'audit';
type LoadState = 'loading' | 'allowed' | 'denied' | 'error';

const navigation: Array<{
  id: AdminSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Members', icon: UsersRound },
  { id: 'reviews', label: 'Profile review', icon: FileCheck2 },
  { id: 'reports', label: 'Safety reports', icon: Flag },
  { id: 'settings', label: 'Platform settings', icon: Settings2 },
  { id: 'audit', label: 'Admin activity', icon: Activity },
];

const dateLabel = (value: string, options?: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en', options ?? { month: 'short', day: 'numeric' }).format(
    new Date(value)
  );

const dateTimeLabel = (value: string) =>
  new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));

const shortId = (value: string) => value.slice(0, 8).toUpperCase();

function PageTitle({ eyebrow, title, detail }: { eyebrow: string; title: string; detail: string }) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9A6E63]">{eyebrow}</p>
      <h1 className="mt-1 font-editorial text-3xl font-semibold tracking-tight text-[#30242A] sm:text-[2.1rem]">
        {title}
      </h1>
      <p className="mt-1 max-w-2xl text-sm leading-6 text-[#81767A]">{detail}</p>
    </div>
  );
}

function EmptyPanel({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center rounded-3xl border border-dashed border-[#DED3C8] bg-white px-6 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7F1EA] text-[#762F43]">
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="mt-4 text-sm font-bold text-[#30242A]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-6 text-[#81767A]">{description}</p>
    </div>
  );
}

function LoadingPanel({ label = 'Loading secure admin data…' }: { label?: string }) {
  return (
    <div className="flex min-h-56 items-center justify-center gap-3 rounded-3xl border border-[#E8E0D6] bg-white text-sm font-medium text-[#81767A]">
      <LoaderCircle className="h-5 w-5 animate-spin text-[#762F43]" />
      {label}
    </div>
  );
}

function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = 'burgundy',
}: {
  label: string;
  value: number;
  detail: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: 'burgundy' | 'sage' | 'amber' | 'plum';
}) {
  const tones = {
    burgundy: 'bg-[#F7ECEF] text-[#762F43]',
    sage: 'bg-[#EDF3EE] text-[#4A6D53]',
    amber: 'bg-[#F8F1E7] text-[#9A6E35]',
    plum: 'bg-[#F1EDF4] text-[#625273]',
  };
  return (
    <article className="rounded-3xl border border-[#E8E0D6] bg-white p-5 shadow-sm shadow-[#38252F]/[0.025]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#81767A]">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-[#30242A] tabular-nums">
            {value.toLocaleString()}
          </p>
        </div>
        <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${tones[tone]}`}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 text-xs leading-5 text-[#81767A]">{detail}</p>
    </article>
  );
}

function ActivityChart({
  points,
}: {
  points: AdminAnalytics['activity'];
}) {
  const width = 720;
  const height = 220;
  const padX = 12;
  const padY = 18;
  const max = Math.max(1, ...points.flatMap((point) => [point.users, point.profiles, point.interests]));
  const x = (index: number) =>
    padX + (points.length <= 1 ? 0 : (index * (width - 2 * padX)) / (points.length - 1));
  const y = (value: number) => height - padY - (value / max) * (height - 2 * padY);
  const polyline = (key: 'users' | 'profiles' | 'interests') =>
    points.map((point, index) => `${x(index)},${y(point[key])}`).join(' ');
  const labelStep = Math.max(1, Math.ceil(points.length / 6));

  return (
    <div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-[#6E6166]">
        {[
          ['users', 'New members', '#762F43'],
          ['profiles', 'Profiles', '#4A6D53'],
          ['interests', 'Introductions', '#C09661'],
        ].map(([key, label, color]) => (
          <span key={key} className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
            {label}
          </span>
        ))}
      </div>
      <div className="mt-5 overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Daily registrations, profiles, and introductions"
          className="h-52 w-full overflow-visible"
          preserveAspectRatio="none"
        >
          {[0, 1, 2, 3].map((line) => {
            const lineY = padY + (line * (height - 2 * padY)) / 3;
            return (
              <line
                key={line}
                x1={0}
                x2={width}
                y1={lineY}
                y2={lineY}
                stroke="#EEE8E1"
                strokeDasharray="4 6"
              />
            );
          })}
          <polyline points={polyline('users')} fill="none" stroke="#762F43" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
          <polyline points={polyline('profiles')} fill="none" stroke="#4A6D53" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          <polyline points={polyline('interests')} fill="none" stroke="#C09661" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          {points.map((point, index) =>
            index % labelStep === 0 || index === points.length - 1 ? (
              <text
                key={point.date}
                x={x(index)}
                y={height}
                fill="#94878A"
                fontSize="10"
                textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'}
              >
                {dateLabel(point.date)}
              </text>
            ) : null
          )}
        </svg>
      </div>
    </div>
  );
}

function OverviewSection({
  analytics,
  period,
  onPeriodChange,
}: {
  analytics: AdminAnalytics | null;
  period: number;
  onPeriodChange: (days: number) => void;
}) {
  if (!analytics) return <LoadingPanel />;
  const metrics = analytics.metrics;
  const divisionMax = Math.max(1, ...analytics.byDivision.map((entry) => entry.count));
  const engagement: Array<{
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { label: 'Interests sent', count: metrics.interests, icon: Heart },
    { label: 'Conversations', count: metrics.conversations, icon: Activity },
    { label: 'Messages', count: metrics.messages, icon: BarChart3 },
    { label: 'Admin-paused profiles', count: metrics.suspendedUsers, icon: Shield },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered members" value={metrics.totalUsers} detail={`+${metrics.newUsers} in the last ${period} days`} icon={UsersRound} />
        <StatCard label="Completed profiles" value={metrics.totalProfiles} detail={`+${metrics.newProfiles} in the last ${period} days`} icon={UserRound} tone="sage" />
        <StatCard label="Awaiting review" value={metrics.pendingReviews} detail="Profiles held for admin approval" icon={FileCheck2} tone="amber" />
        <StatCard label="Open safety reports" value={metrics.openReports} detail="Reports requiring moderator action" icon={Flag} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(260px,0.8fr)]">
        <section className="rounded-3xl border border-[#E8E0D6] bg-white p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9A6E63]">Platform activity</p>
              <h2 className="mt-1 text-lg font-bold text-[#30242A]">A steady view of growth</h2>
            </div>
            <select
              aria-label="Analytics period"
              value={period}
              onChange={(event) => onPeriodChange(Number(event.target.value))}
              className="rounded-xl border border-[#E8E0D6] bg-[#FFFEFC] px-3 py-2 text-xs font-semibold text-[#55474D] outline-none focus:border-[#762F43]"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </div>
          <ActivityChart points={analytics.activity} />
        </section>

        <section className="rounded-3xl border border-[#E8E0D6] bg-white p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9A6E63]">Member snapshot</p>
          <h2 className="mt-1 text-lg font-bold text-[#30242A]">Where members are</h2>
          {analytics.byDivision.length ? (
            <div className="mt-5 space-y-4">
              {analytics.byDivision.map((item) => (
                <div key={item.label}>
                  <div className="mb-1.5 flex justify-between gap-3 text-xs">
                    <span className="truncate font-semibold capitalize text-[#55474D]">{item.label}</span>
                    <span className="shrink-0 tabular-nums text-[#81767A]">{item.count.toLocaleString()}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#F1ECE6]">
                    <div className="h-full rounded-full bg-[#9D596A]" style={{ width: `${Math.max(3, (item.count / divisionMax) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-8 text-sm text-[#81767A]">Division data will appear as profiles are completed.</p>
          )}
          <div className="mt-6 border-t border-[#F0EAE3] pt-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#81767A]">Brides</span>
              <span className="font-semibold tabular-nums text-[#30242A]">
                {(analytics.byGender.find((entry) => entry.label === 'bride')?.count ?? 0).toLocaleString()}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="text-[#81767A]">Grooms</span>
              <span className="font-semibold tabular-nums text-[#30242A]">
                {(analytics.byGender.find((entry) => entry.label === 'groom')?.count ?? 0).toLocaleString()}
              </span>
            </div>
          </div>
        </section>
      </div>

      <section className="rounded-3xl border border-[#E8E0D6] bg-white p-5 sm:p-6">
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9A6E63]">Engagement</p>
          <h2 className="mt-1 text-lg font-bold text-[#30242A]">Healthy introductions start with trust</h2>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {engagement.map(({ label, count, icon: Icon }) => (
            <div key={label} className="rounded-2xl bg-[#FAF8F5] p-4">
              <Icon className="h-4 w-4 text-[#9A6E63]" />
              <p className="mt-3 text-xl font-bold tabular-nums text-[#30242A]">{count.toLocaleString()}</p>
              <p className="mt-1 text-xs text-[#81767A]">{label}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function MembersSection({
  users,
  total,
  page,
  search,
  filter,
  busyId,
  adminId,
  loading,
  onSearch,
  onFilter,
  onPage,
  onSuspend,
}: {
  users: AdminUser[];
  total: number;
  page: number;
  search: string;
  filter: string;
  busyId: string | null;
  adminId: string;
  loading: boolean;
  onSearch: (value: string) => void;
  onFilter: (value: string) => void;
  onPage: (page: number) => void;
  onSuspend: (user: AdminUser) => void;
}) {
  const pageSize = 20;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-3xl border border-[#E8E0D6] bg-white p-4 sm:flex-row sm:items-center">
        <label className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A8D90]" />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Search name, phone, profile code or member ID"
            className="h-11 w-full rounded-xl border border-[#E8E0D6] bg-[#FFFEFC] pl-10 pr-3 text-sm text-[#30242A] outline-none placeholder:text-[#AA9FA0] focus:border-[#762F43]"
          />
        </label>
        <select
          aria-label="Filter members by account status"
          value={filter}
          onChange={(event) => onFilter(event.target.value)}
          className="h-11 rounded-xl border border-[#E8E0D6] bg-white px-3 text-sm text-[#55474D] outline-none focus:border-[#762F43]"
        >
          <option value="all">All members</option>
          <option value="active">Active</option>
          <option value="suspended">Admin-paused profiles</option>
        </select>
      </div>
      {loading ? <LoadingPanel label="Loading member directory…" /> : users.length === 0 ? (
        <EmptyPanel icon={UsersRound} title="No members found" description="Try a different search or status filter." />
      ) : (
        <div className="overflow-hidden rounded-3xl border border-[#E8E0D6] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-[#FAF8F5] text-[11px] uppercase tracking-[0.1em] text-[#81767A]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Member</th>
                  <th className="px-5 py-3 font-semibold">Profile</th>
                  <th className="px-5 py-3 font-semibold">Joined</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EAE3]">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-[#FFFEFC]">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#30242A]">{user.name || 'Profile not completed'}</p>
                      <p className="mt-0.5 text-xs text-[#81767A]">{user.phone} · {shortId(user.id)}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-[#55474D]">{user.profileCode ?? 'Not created'}</p>
                      <p className="mt-0.5 text-xs capitalize text-[#81767A]">{user.visibility.replaceAll('_', ' ')}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-[#6E6166]">{dateLabel(user.joinedAt, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${user.suspended ? 'bg-[#FAEDED] text-[#A63A3A]' : 'bg-[#ECF2ED] text-[#4A6D53]'}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${user.suspended ? 'bg-[#A63A3A]' : 'bg-[#4A6D53]'}`} />
                        {user.suspended ? 'Admin paused' : user.onboardingCompleted ? 'Active' : 'Onboarding'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {user.id === adminId ? (
                        <span className="text-xs text-[#9A8D90]">You</span>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === user.id}
                          onClick={() => onSuspend(user)}
                          className={`rounded-xl px-3 py-2 text-xs font-bold transition-colors disabled:opacity-50 ${user.suspended ? 'border border-[#DAD0C6] text-[#55474D] hover:bg-[#F7F4EF]' : 'border border-[#E9CDD2] text-[#8F3A50] hover:bg-[#FAF0F2]'}`}
                        >
                          {busyId === user.id ? 'Saving…' : user.suspended ? 'Restore profile' : 'Pause profile'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pages={pages} total={total} onPage={onPage} />
        </div>
      )}
    </div>
  );
}

function Pagination({
  page,
  pages,
  total,
  onPage,
}: {
  page: number;
  pages: number;
  total: number;
  onPage: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between border-t border-[#F0EAE3] px-4 py-3 text-xs text-[#81767A]">
      <span>{total ? `Page ${page} of ${pages} · ${total.toLocaleString()} results` : 'No results'}</span>
      <div className="flex gap-2">
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page" className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E0D6] disabled:opacity-40">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page" className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8E0D6] disabled:opacity-40">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function ReviewsSection({
  reviews,
  loading,
  busyId,
  onDecide,
}: {
  reviews: AdminReview[];
  loading: boolean;
  busyId: string | null;
  onDecide: (review: AdminReview, status: 'approved' | 'rejected') => void;
}) {
  if (loading) return <LoadingPanel label="Loading profiles awaiting review…" />;
  if (!reviews.length) return <EmptyPanel icon={FileCheck2} title="Review queue is clear" description="New profiles will appear here when the review requirement is enabled." />;
  return (
    <div className="space-y-3">
      {reviews.map((review) => (
        <article key={review.profileId} className="rounded-3xl border border-[#E8E0D6] bg-white p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-[#30242A]">{review.name || 'Unnamed member'}</h3>
                <span className="rounded-full bg-[#F7F1EA] px-2.5 py-1 text-[10px] font-bold text-[#7D654F]">{review.code}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF2E3] px-2.5 py-1 text-[10px] font-bold text-[#8E672B]">
                  <Clock3 className="h-3 w-3" /> Awaiting review
                </span>
              </div>
              <p className="mt-1 text-xs text-[#81767A]">{review.phone} · {review.gender} · {review.age} years · {review.district}, {review.division}</p>
              <p className="mt-1 text-[11px] text-[#9A8D90]">Submitted {dateTimeLabel(review.submittedAt)}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-[#FAF8F5] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9A6E63]">About</p>
                  <p className="mt-1.5 line-clamp-3 text-xs leading-5 text-[#55474D]">{review.about || 'No introduction provided.'}</p>
                </div>
                <div className="rounded-2xl bg-[#FAF8F5] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9A6E63]">Education & work</p>
                  <p className="mt-1.5 text-xs leading-5 text-[#55474D]">{[review.education, review.profession].filter(Boolean).join(' · ') || 'Not provided'}</p>
                </div>
              </div>
              {review.note && <p className="mt-3 rounded-xl border border-[#EFE4D9] px-3 py-2 text-xs text-[#6E6166]">Previous review note: {review.note}</p>}
            </div>
            <div className="flex shrink-0 gap-2 sm:flex-col">
              <button type="button" disabled={busyId === review.profileId} onClick={() => onDecide(review, 'approved')} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#4A6D53] px-4 text-xs font-bold text-white hover:bg-[#3D5C45] disabled:opacity-50">
                <Check className="h-4 w-4" /> Approve
              </button>
              <button type="button" disabled={busyId === review.profileId} onClick={() => onDecide(review, 'rejected')} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#E7CDD1] px-4 text-xs font-bold text-[#A63A3A] hover:bg-[#FAEDED] disabled:opacity-50">
                <X className="h-4 w-4" /> Reject
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

function ReportsSection({
  reports,
  loading,
  busyId,
  status,
  onStatus,
  onDecide,
}: {
  reports: AdminReport[];
  loading: boolean;
  busyId: string | null;
  status: string;
  onStatus: (value: string) => void;
  onDecide: (report: AdminReport, status: 'resolved' | 'dismissed') => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <select value={status} onChange={(event) => onStatus(event.target.value)} aria-label="Filter safety reports" className="h-10 rounded-xl border border-[#E8E0D6] bg-white px-3 text-xs font-semibold text-[#55474D] outline-none focus:border-[#762F43]">
          <option value="open">Open reports</option>
          <option value="all">All reports</option>
          <option value="resolved">Resolved</option>
          <option value="dismissed">Dismissed</option>
        </select>
      </div>
      {loading ? <LoadingPanel label="Loading safety reports…" /> : reports.length === 0 ? (
        <EmptyPanel icon={ShieldCheck} title={status === 'open' ? 'No open reports' : 'No reports found'} description="Reported profiles and their moderation status will be listed here." />
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <article key={report.id} className="flex flex-col gap-4 rounded-3xl border border-[#E8E0D6] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-[#30242A]">{report.profileName || 'Unnamed profile'}</h3>
                  <span className="rounded-full bg-[#F7F1EA] px-2.5 py-1 text-[10px] font-bold text-[#7D654F]">{report.profileCode}</span>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${report.status === 'open' ? 'bg-[#FBF2E3] text-[#8E672B]' : report.status === 'resolved' ? 'bg-[#ECF2ED] text-[#4A6D53]' : 'bg-[#F1EDF4] text-[#625273]'}`}>{report.status}</span>
                </div>
                <p className="mt-1.5 text-sm text-[#55474D]">Reported for <span className="font-semibold">{report.reason.replaceAll('_', ' ')}</span></p>
                <p className="mt-1 text-[11px] text-[#9A8D90]">Received {dateTimeLabel(report.reportedAt)} · Report {shortId(report.id)}</p>
                {report.note && <p className="mt-2 text-xs text-[#81767A]">Resolution note: {report.note}</p>}
              </div>
              {report.status === 'open' && (
                <div className="flex shrink-0 gap-2">
                  <button type="button" disabled={busyId === report.id} onClick={() => onDecide(report, 'resolved')} className="min-h-10 rounded-xl bg-[#4A6D53] px-3.5 text-xs font-bold text-white hover:bg-[#3D5C45] disabled:opacity-50">Resolve</button>
                  <button type="button" disabled={busyId === report.id} onClick={() => onDecide(report, 'dismissed')} className="min-h-10 rounded-xl border border-[#E8E0D6] px-3.5 text-xs font-bold text-[#55474D] hover:bg-[#F7F4EF] disabled:opacity-50">Dismiss</button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function SettingsSection({
  settings,
  saving,
  onChange,
}: {
  settings: AdminSettings | null;
  saving: string | null;
  onChange: (key: keyof AdminSettings, value: boolean) => void;
}) {
  if (!settings) return <LoadingPanel label="Loading platform controls…" />;
  const controls: Array<{
    key: keyof AdminSettings;
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      key: 'discoveryEnabled',
      title: 'Profile discovery',
      description: 'Allow members and visitors to browse biodata. Turning this off pauses discovery across the platform.',
      icon: Search,
    },
    {
      key: 'requireBiodataReview',
      title: 'Require profile review',
      description: 'Hold new or updated profiles from discovery until an administrator approves them.',
      icon: FileCheck2,
    },
  ];
  return (
    <div className="space-y-3">
      {controls.map(({ key, title, description, icon: Icon }) => (
        <article key={key} className="flex items-start gap-4 rounded-3xl border border-[#E8E0D6] bg-white p-5 sm:p-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F7ECEF] text-[#762F43]"><Icon className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-[#30242A]">{title}</h3>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-[#81767A]">{description}</p>
          </div>
          <button
            type="button"
            aria-pressed={settings[key]}
            disabled={saving === key}
            onClick={() => onChange(key, !settings[key])}
            className={`relative mt-1 h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${settings[key] ? 'bg-[#762F43]' : 'bg-[#D6CECA]'}`}
          >
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${settings[key] ? 'translate-x-6' : 'translate-x-1'}`} />
            <span className="sr-only">{saving === key ? 'Saving' : settings[key] ? 'Enabled' : 'Disabled'}</span>
          </button>
        </article>
      ))}
      <div className="flex gap-3 rounded-2xl border border-[#EAE1D8] bg-[#FAF8F5] p-4 text-xs leading-5 text-[#6E6166]">
        <CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6E63]" />
        These controls apply platform-wide. Changes are saved immediately and recorded in the admin activity log.
      </div>
    </div>
  );
}

function AuditSection({ logs, loading }: { logs: AdminAuditLog[]; loading: boolean }) {
  if (loading) return <LoadingPanel label="Loading admin activity…" />;
  if (!logs.length) return <EmptyPanel icon={Activity} title="No admin actions yet" description="Changes made by administrators will be recorded here." />;
  return (
    <div className="overflow-hidden rounded-3xl border border-[#E8E0D6] bg-white">
      <div className="divide-y divide-[#F0EAE3]">
        {logs.map((log) => (
          <article key={log.id} className="flex gap-3 px-5 py-4">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F7F1EA] text-[#762F43]"><Activity className="h-4 w-4" /></span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="text-sm font-bold capitalize text-[#30242A]">{log.action.replaceAll('_', ' ')}</p>
                <span className="rounded-full bg-[#FAF8F5] px-2 py-0.5 text-[10px] font-semibold capitalize text-[#81767A]">{log.entityType}</span>
              </div>
              <p className="mt-1 break-all text-[11px] text-[#81767A]">ID {log.entityId} · by {log.adminPhone}</p>
              <time className="mt-1 block text-[10px] text-[#A09698]">{dateTimeLabel(log.createdAt)}</time>
            </div>
            {typeof log.details.note === 'string' && log.details.note && <p className="hidden max-w-xs text-xs text-[#81767A] sm:block">{log.details.note}</p>}
          </article>
        ))}
      </div>
    </div>
  );
}

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { logout } = useAppState();
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [identity, setIdentity] = useState<AdminIdentity | null>(null);
  const [section, setSection] = useState<AdminSection>('overview');
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [period, setPeriod] = useState(30);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [userTotal, setUserTotal] = useState(0);
  const [userPage, setUserPage] = useState(1);
  const [userSearch, setUserSearch] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [userFilter, setUserFilter] = useState('all');
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [reportFilter, setReportFilter] = useState('open');
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [loadingSection, setLoadingSection] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  const loadIdentity = useCallback(async () => {
    setLoadState('loading');
    try {
      const currentAdmin = await adminApi.getIdentity();
      setIdentity(currentAdmin);
      setLoadState('allowed');
      setErrorMessage('');
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) {
        setLoadState('denied');
      } else {
        setLoadState('error');
        setErrorMessage(error instanceof Error ? error.message : 'Unable to verify admin access.');
      }
    }
  }, []);

  const loadSection = useCallback(async () => {
    if (loadState !== 'allowed') return;
    setLoadingSection(true);
    setErrorMessage('');
    try {
      if (section === 'overview') setAnalytics(await adminApi.getAnalytics(period));
      if (section === 'users') {
        const result = await adminApi.getUsers({
          q: userQuery,
          status: userFilter,
          limit: 20,
          offset: (userPage - 1) * 20,
        });
        setUsers(result.items);
        setUserTotal(result.total);
      }
      if (section === 'reviews') setReviews((await adminApi.getReviews()).items);
      if (section === 'reports') setReports((await adminApi.getReports(reportFilter)).items);
      if (section === 'settings') setSettings(await adminApi.getSettings());
      if (section === 'audit') setAuditLogs((await adminApi.getAudit()).items);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load this section.');
    } finally {
      setLoadingSection(false);
    }
  }, [loadState, section, period, userQuery, userFilter, userPage, reportFilter]);

  useEffect(() => {
    void loadIdentity();
  }, [loadIdentity]);

  useEffect(() => {
    void loadSection();
  }, [loadSection]);

  const changeSection = (next: AdminSection) => {
    setSection(next);
    setErrorMessage('');
  };

  const refreshOverview = async () => {
    try {
      setAnalytics(await adminApi.getAnalytics(period));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to refresh analytics.');
    }
  };

  const handleSuspend = async (user: AdminUser) => {
    const action = user.suspended ? 'restore' : 'pause';
    const confirmed = window.confirm(
        `${action === 'pause' ? 'Pause' : 'Restore'} ${user.name || user.phone}'s profile? ${action === 'pause' ? 'Their profile will be hidden from discovery. This does not revoke their current sign-in session.' : 'Their previous profile visibility will be restored.'}`
    );
    if (!confirmed) return;
    setBusyId(user.id);
    try {
      await adminApi.setUserSuspension(user.id, !user.suspended);
      showToast(`Profile ${action === 'pause' ? 'paused' : 'restored'} successfully.`);
      await loadSection();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not update this account.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleReview = async (review: AdminReview, status: 'approved' | 'rejected') => {
    const note = window.prompt(
      status === 'approved' ? 'Optional note for this approval:' : 'Reason for rejecting this profile:'
    );
    if (note === null) return;
    if (status === 'rejected' && !note.trim()) {
      showToast('Add a short reason before rejecting a profile.', 'info');
      return;
    }
    setBusyId(review.profileId);
    try {
      await adminApi.decideReview(review.profileId, status, note.trim() || undefined);
      showToast(`Profile ${status}.`);
      await loadSection();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not update this review.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleReport = async (report: AdminReport, status: 'resolved' | 'dismissed') => {
    const note = window.prompt(
      status === 'resolved' ? 'Optional resolution note:' : 'Reason for dismissing this report:'
    );
    if (note === null) return;
    if (status === 'dismissed' && !note.trim()) {
      showToast('Add a short reason before dismissing a report.', 'info');
      return;
    }
    setBusyId(report.id);
    try {
      await adminApi.decideReport(report.id, status, note.trim() || undefined);
      showToast(`Report ${status}.`);
      await loadSection();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not update this report.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const updateSetting = async (key: keyof AdminSettings, value: boolean) => {
    if (!settings) return;
    setSettings({ ...settings, [key]: value });
    setBusyId(key);
    try {
      setSettings(await adminApi.updateSettings({ [key]: value }));
      showToast('Platform setting saved.');
    } catch (error) {
      setSettings({ ...settings, [key]: !value });
      showToast(error instanceof Error ? error.message : 'Could not save this setting.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const submitSearch = () => {
    setUserQuery(userSearch.trim());
    setUserPage(1);
  };

  const pageTitle = useMemo(() => {
    const titles: Record<AdminSection, { eyebrow: string; title: string; detail: string }> = {
      overview: { eyebrow: 'NIKAH · ADMINISTRATION', title: 'Good evening, Admin', detail: 'A clear view of platform health, member growth, and the work that needs your attention.' },
      users: { eyebrow: 'MEMBER MANAGEMENT', title: 'Members', detail: 'Find accounts, review onboarding status, and manage member access.' },
      reviews: { eyebrow: 'TRUST & QUALITY', title: 'Profile review', detail: 'Review submitted biodata before it becomes visible to the community.' },
      reports: { eyebrow: 'SAFETY & MODERATION', title: 'Safety reports', detail: 'Assess concerns raised by members and document each moderation decision.' },
      settings: { eyebrow: 'PLATFORM CONTROL', title: 'Settings', detail: 'Manage discovery availability and the profile approval workflow.' },
      audit: { eyebrow: 'ACCOUNTABILITY', title: 'Admin activity', detail: 'A durable record of administrative changes made on the platform.' },
    };
    return titles[section];
  }, [section]);

  if (loadState === 'loading') {
    return <main className="grid min-h-dvh place-items-center bg-[#F7F4EF] p-5"><LoadingPanel label="Verifying administrator access…" /></main>;
  }

  if (loadState === 'denied') {
    return (
      <main className="grid min-h-dvh place-items-center bg-[#F7F4EF] p-5">
        <section className="w-full max-w-md rounded-3xl border border-[#E8E0D6] bg-white p-8 text-center shadow-sm">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FAEDED] text-[#A63A3A]"><Shield className="h-6 w-6" /></span>
          <h1 className="mt-5 text-xl font-bold text-[#30242A]">Administrator access only</h1>
          <p className="mt-2 text-sm leading-6 text-[#81767A]">This account is not authorized to manage NIKAH. Ask an existing platform owner to add your account ID to the server’s <code className="rounded bg-[#F7F4EF] px-1">ADMIN_USER_IDS</code> allowlist.</p>
          <Link to="/home" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#762F43] px-5 text-sm font-bold text-white">Return to NIKAH</Link>
        </section>
      </main>
    );
  }

  if (loadState === 'error') {
    return (
      <main className="grid min-h-dvh place-items-center bg-[#F7F4EF] p-5">
        <section className="w-full max-w-md rounded-3xl border border-[#E8E0D6] bg-white p-8 text-center shadow-sm">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FBF2E3] text-[#9A6E35]"><AlertTriangle className="h-6 w-6" /></span>
          <h1 className="mt-5 text-xl font-bold text-[#30242A]">Admin workspace unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-[#81767A]">{errorMessage}</p>
          <button type="button" onClick={() => void loadIdentity()} className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#762F43] px-5 text-sm font-bold text-white"><RefreshCw className="h-4 w-4" /> Try again</button>
        </section>
      </main>
    );
  }

  return (
    <div className="min-h-dvh bg-[#F7F4EF] text-[#30242A]">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-[250px] lg:flex-col lg:border-r lg:border-[#E8E0D6] lg:bg-white">
        <div className="flex items-center gap-3 border-b border-[#F0EAE3] px-6 py-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#762F43] text-white"><span className="font-editorial text-xl">N</span></span>
          <div>
            <p className="font-editorial text-lg font-semibold">NIKAH</p>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#9A6E63]">Admin workspace</p>
          </div>
        </div>
        <nav aria-label="Admin navigation" className="flex-1 space-y-1 px-3 py-5">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button type="button" key={id} onClick={() => changeSection(id)} className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold transition-colors ${section === id ? 'bg-[#762F43] text-white shadow-sm' : 'text-[#6E6166] hover:bg-[#F7F4EF] hover:text-[#30242A]'}`}>
              <Icon className="h-[18px] w-[18px]" />
              {label}
              {id === 'reviews' && analytics?.metrics.pendingReviews ? <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${section === id ? 'bg-white/20 text-white' : 'bg-[#FBF2E3] text-[#8E672B]'}`}>{analytics.metrics.pendingReviews}</span> : null}
              {id === 'reports' && analytics?.metrics.openReports ? <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${section === id ? 'bg-white/20 text-white' : 'bg-[#FAEDED] text-[#A63A3A]'}`}>{analytics.metrics.openReports}</span> : null}
            </button>
          ))}
        </nav>
        <div className="border-t border-[#F0EAE3] p-4">
          <div className="flex items-center gap-3 rounded-2xl bg-[#FAF8F5] p-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFE5E7] text-[#762F43]"><ShieldCheck className="h-4 w-4" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[#30242A]">Verified admin</p>
              <p className="truncate text-[10px] text-[#81767A]">{identity?.phone}</p>
            </div>
          </div>
          <button type="button" onClick={() => { logout(); navigate('/'); }} className="mt-2 flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-xs font-semibold text-[#81767A] hover:bg-[#FAF0F2] hover:text-[#A63A3A]">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>

      <main className="mx-auto min-h-dvh max-w-[1500px] px-4 pb-10 pt-5 sm:px-7 lg:ml-[250px] lg:px-9 lg:pt-8">
        <header className="mb-6 flex items-center justify-between gap-4 border-b border-[#E8E0D6] pb-5">
          <div className="flex items-center gap-3 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#762F43] text-white"><span className="font-editorial text-xl">N</span></span>
            <div>
              <p className="font-editorial text-lg font-semibold">NIKAH</p>
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#9A6E63]">Admin workspace</p>
            </div>
          </div>
          <div className="hidden lg:block">
            <p className="text-[11px] font-semibold text-[#81767A]">Administration / <span className="capitalize text-[#55474D]">{section === 'overview' ? 'Overview' : section}</span></p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-[#DCE7DE] bg-[#F2F6F2] px-3 py-1.5 text-[10px] font-bold text-[#4A6D53] sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#4A6D53]" /> SECURE SESSION
            </span>
            <button
              type="button"
              onClick={() => section === 'overview' ? void refreshOverview() : void loadSection()}
              aria-label="Refresh current page"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8E0D6] bg-white text-[#6E6166] hover:text-[#762F43]"
            >
              <RefreshCw className={`h-4 w-4 ${loadingSection ? 'animate-spin' : ''}`} />
            </button>
            <button type="button" onClick={() => { logout(); navigate('/'); }} aria-label="Sign out" className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8E0D6] bg-white text-[#6E6166] hover:text-[#A63A3A] lg:hidden"><LogOut className="h-4 w-4" /></button>
          </div>
        </header>

        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <PageTitle {...pageTitle} />
          {section === 'overview' && analytics && (
            <p className="flex items-center gap-1.5 text-[11px] text-[#81767A]"><Clock3 className="h-3.5 w-3.5" /> Updated {dateTimeLabel(analytics.generatedAt)}</p>
          )}
        </div>

        {errorMessage && (
          <div role="alert" className="mb-4 flex items-start gap-2 rounded-2xl border border-[#EACFD3] bg-[#FCF2F3] p-3.5 text-xs text-[#8F3A50]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {errorMessage}
          </div>
        )}

        <div className="mb-5 flex gap-2 overflow-x-auto pb-1 lg:hidden">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button type="button" key={id} onClick={() => changeSection(id)} className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3 text-xs font-bold ${section === id ? 'bg-[#762F43] text-white' : 'border border-[#E8E0D6] bg-white text-[#6E6166]'}`}>
              <Icon className="h-4 w-4" /> {label}
              {id === 'reviews' && analytics?.metrics.pendingReviews ? <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[9px]">{analytics.metrics.pendingReviews}</span> : null}
            </button>
          ))}
        </div>

        {section === 'overview' && <OverviewSection analytics={analytics} period={period} onPeriodChange={setPeriod} />}
        {section === 'users' && (
          <MembersSection
            users={users}
            total={userTotal}
            page={userPage}
            search={userSearch}
            filter={userFilter}
            busyId={busyId}
            adminId={identity?.id ?? ''}
            loading={loadingSection}
            onSearch={setUserSearch}
            onFilter={(value) => { setUserFilter(value); setUserPage(1); }}
            onPage={setUserPage}
            onSuspend={(user) => void handleSuspend(user)}
          />
        )}
        {section === 'reviews' && <ReviewsSection reviews={reviews} loading={loadingSection} busyId={busyId} onDecide={(review, status) => void handleReview(review, status)} />}
        {section === 'reports' && <ReportsSection reports={reports} loading={loadingSection} busyId={busyId} status={reportFilter} onStatus={setReportFilter} onDecide={(report, status) => void handleReport(report, status)} />}
        {section === 'settings' && <SettingsSection settings={settings} saving={busyId} onChange={(key, value) => void updateSetting(key, value)} />}
        {section === 'audit' && <AuditSection logs={auditLogs} loading={loadingSection} />}

        {section === 'users' && (
          <div className="mt-4 flex justify-end">
            <button type="button" onClick={submitSearch} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#762F43] px-4 text-xs font-bold text-white hover:bg-[#612436]"><Search className="h-4 w-4" /> Apply search</button>
          </div>
        )}
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E0D6] pt-4 text-[10px] text-[#9A8D90]">
          <span>NIKAH Admin · Restricted to approved platform administrators</span>
          <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" /> Changes are audited</span>
        </footer>
      </main>
    </div>
  );
};
