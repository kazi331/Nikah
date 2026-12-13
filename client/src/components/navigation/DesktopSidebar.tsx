import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Compass, Heart, Home, Lock, LogIn, MessageCircle, User, UserPlus } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppState } from '../../services/AppStateContext';
import { NikahLogo } from '../shared/NikahLogo';
import { LanguageSwitcher } from '../shared/LanguageSwitcher';
import { PWAInstallButton } from '../shared/PWAInstallButton';
import { Avatar } from '../ui/Avatar';

export const DesktopSidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, formatNum } = useLanguage();
  const { auth, userBiodata, unreadMessagesCount, interests, profileCompletionPercent } =
    useAppState();

  const receivedCount = interests.filter((i) => i.status === 'received').length;
  const redirectParam = `?redirect=${encodeURIComponent(location.pathname)}`;

  const items = auth.isAuthenticated
    ? [
        { to: '/home', label: t.nav.home, icon: Home, badge: 0 },
        { to: '/discover', label: t.nav.discover, icon: Compass, badge: 0 },
        { to: '/interests', label: t.nav.interests, icon: Heart, badge: receivedCount },
        { to: '/messages', label: t.nav.messages, icon: MessageCircle, badge: unreadMessagesCount },
        { to: '/profile', label: t.nav.profile, icon: User, badge: 0 },
      ]
    : [
        { to: '/discover', label: t.nav.discover, icon: Compass, badge: 0 },
        { to: `/auth/login${redirectParam}`, label: t.nav.signIn, icon: LogIn, badge: 0 },
        { to: '/auth/register', label: t.nav.createAccount, icon: UserPlus, badge: 0 },
      ];

  return (
    <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-72 lg:flex-col lg:border-r lg:border-[#E8E0D6] lg:bg-white">
      <div className="flex items-center justify-between px-6 py-6">
        <button
          type="button"
          onClick={() => navigate(auth.isAuthenticated ? '/home' : '/')}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43] rounded-xl"
        >
          <NikahLogo size="sm" />
        </button>
        <LanguageSwitcher />
      </div>

      {/* Member quick card or Guest prompt card */}
      {auth.isAuthenticated ? (
        <div className="mx-5 mb-4 rounded-2xl border border-[#EFE9DF] bg-[#FAF7F2] p-3.5">
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="flex w-full items-center gap-3 text-left"
          >
            <Avatar src={userBiodata.photoUrl} alt={userBiodata.fullName} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#30242A]">
                {userBiodata.fullName}
              </p>
              <p className="tabular-nums text-xs text-[#81767A]">
                {t.profile.completionLabel}: {formatNum(profileCompletionPercent)}%
              </p>
            </div>
          </button>
        </div>
      ) : (
        <div className="mx-5 mb-4 rounded-2xl border border-[#EADBC8] bg-[#F3E9DD]/60 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#762F43]">
              <Lock className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#30242A]">{t.nav.guestTitle}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#6E6166]">
                {t.nav.guestSubtitle}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Primary desktop nav */}
      <nav aria-label="Primary desktop navigation" className="flex-1 space-y-1 px-4">
        {items.map(({ to, label, icon: Icon, badge }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex min-h-[48px] items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#762F43] text-white font-semibold shadow-xs'
                  : 'text-[#55474D] hover:bg-[#F7F4EF] hover:text-[#30242A]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3">
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="whitespace-nowrap">{label}</span>
                </span>
                {badge > 0 && (
                  <span
                    className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F6ECEF] text-[#762F43]'
                    }`}
                  >
                    {formatNum(badge)}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Subtle footer with PWA install & honest demo note */}
      <div className="space-y-3 border-t border-[#EFE9DF] p-5">
        <PWAInstallButton compact fullWidth />
        <p className="text-[11px] leading-relaxed text-[#81767A]">
          {t.common.demoNotice}
        </p>
      </div>
    </aside>
  );
};
