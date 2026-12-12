import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Heart, MessageCircle, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppState } from '../../services/AppStateContext';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';

export interface NotificationsSheetProps {
  open: boolean;
  onClose: () => void;
}

export const NotificationsSheet: React.FC<NotificationsSheetProps> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const { t, localize } = useLanguage();
  const { notifications, markAllNotificationsRead, markNotificationRead } = useAppState();

  const iconForType = (type: string) => {
    switch (type) {
      case 'interest_received':
      case 'interest_accepted':
        return <Heart className="h-4 w-4 text-[#762F43]" />;
      case 'message':
        return <MessageCircle className="h-4 w-4 text-[#762F43]" />;
      default:
        return <ShieldCheck className="h-4 w-4 text-[#4A6D53]" />;
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t.home.notifications}
      footer={
        notifications.length > 0 ? (
          <Button
            variant="secondary"
            fullWidth
            leftIcon={<CheckCheck className="h-4 w-4" />}
            onClick={markAllNotificationsRead}
          >
            {t.home.markAllRead}
          </Button>
        ) : undefined
      }
    >
      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title={t.home.notifications}
          description={t.home.noNotifications}
        />
      ) : (
        <div className="divide-y divide-[#EFE9DF] rounded-2xl border border-[#E8E0D6] bg-white">
          {notifications.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                markNotificationRead(item.id);
                onClose();
                navigate(item.targetPath);
              }}
              className={`flex w-full items-start gap-3.5 p-4 text-left transition-colors hover:bg-[#FAF7F3] ${
                !item.read ? 'bg-[#F6ECEF]/45' : ''
              }`}
            >
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3E9DD]">
                {iconForType(item.type)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-[#30242A]">{localize(item.title)}</p>
                  <span className="shrink-0 text-[11px] text-[#81767A]">
                    {localize(item.timestamp)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-[#6E6166]">
                  {localize(item.body)}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </BottomSheet>
  );
};
