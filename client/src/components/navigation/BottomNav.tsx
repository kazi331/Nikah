import React from 'react';
import { NavLink } from 'react-router-dom';
import { Compass, Heart, Home, MessageCircle, User } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppState } from '../../services/AppStateContext';

export const BottomNav: React.FC = () => {
  const { t, formatNum } = useLanguage();
  const { unreadMessagesCount, interests } = useAppState();

  const receivedCount = interests.filter((i) => i.status === 'received').length;

  const items = [
    { to: '/home', label: t.nav.home, icon: Home, badge: 0 },
    { to: '/discover', label: t.nav.discover, icon: Compass, badge: 0 },
    { to: '/interests', label: t.nav.interests, icon: Heart, badge: receivedCount },
    { to: '/messages', label: t.nav.messages, icon: MessageCircle, badge: unreadMessagesCount },
    { to: '/profile', label: t.nav.profile, icon: User, badge: 0 },
  ];

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-40 transform-gpu border-t border-[#E8E0D6] bg-white/95 backdrop-blur-md pb-safe lg:hidden"
    >
      <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-1">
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
