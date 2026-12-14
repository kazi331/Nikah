import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { BarChart3, Compass, Heart, Home, LogIn, MessageCircle, User, UserPlus } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppState } from '../../services/AppStateContext';

export const BottomNav: React.FC = () => {
  const location = useLocation();
  const { t, formatNum } = useLanguage();
  const { auth, unreadMessagesCount, interests } = useAppState();

  const receivedCount = interests.filter((i) => i.status === 'received').length;
  const redirectParam = `?redirect=${encodeURIComponent(location.pathname)}`;

  const memberItems = auth.isAuthenticated
    ? [
        { to: '/home', label: t.nav.home, icon: Home, badge: 0 },
        { to: '/discover', label: t.nav.discover, icon: Compass, badge: 0 },
        { to: '/interests', label: t.nav.interests, icon: Heart, badge: receivedCount },
        { to: '/messages', label: t.nav.messages, icon: MessageCircle, badge: unreadMessagesCount },
        { to: '/profile', label: t.nav.profile, icon: User, badge: 0 },
      ]
    : null;
  const items = memberItems
    ? [
        ...memberItems,
        ...(auth.isAdmin
          ? [{ to: '/admin', label: 'Admin', icon: BarChart3, badge: 0 }]
          : []),
      ]
    : [
        { to: '/discover', label: t.nav.discover, icon: Compass, badge: 0 },
        { to: `/auth/login${redirectParam}`, label: t.nav.signIn, icon: LogIn, badge: 0 },
        { to: '/auth/register', label: t.nav.createAccount, icon: UserPlus, badge: 0 },
      ];

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-40 transform-gpu border-t border-[#E8E0D6] bg-white/95 backdrop-blur-md pb-safe lg:hidden"
    >
      <div
        className={`mx-auto grid h-16 max-w-lg items-center px-1 ${
          auth.isAuthenticated ? (auth.isAdmin ? 'grid-cols-6' : 'grid-cols-5') : 'grid-cols-3'
        }`}
      >
        {items.map(({ to, label, icon: Icon, badge }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[#762F43] font-semibold' : 'text-[#81767A] hover:text-[#30242A]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="relative flex items-center justify-center">
                  <Icon
                    className={`h-5.5 w-5.5 transition-transform ${
                      isActive ? 'stroke-[2.2]' : 'stroke-[1.75]'
                    }`}
                  />
                  {badge > 0 && (
                    <span className="tabular-nums absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#762F43] px-1 text-[10px] font-bold text-white">
                      {formatNum(badge)}
                    </span>
                  )}
                </span>
                <span className="truncate max-w-full leading-none">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
};
