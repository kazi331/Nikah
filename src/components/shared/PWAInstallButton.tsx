import React, { useState } from 'react';
import { Download, Share, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useLanguage } from '../../i18n/LanguageContext';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

export interface PWAInstallButtonProps {
  compact?: boolean;
  fullWidth?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  fullWidth = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { t } = useLanguage();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <Button
        variant="secondary"
        size={compact ? 'sm' : 'md'}
        fullWidth={fullWidth}
        leftIcon={<Download className="h-4 w-4" />}
        onClick={install}
      >
        {t.common.installApp}
      </Button>
    );
  }

  if (isIOS) {
    return (
      <>
        <Button
          variant="secondary"
          size={compact ? 'sm' : 'md'}
          fullWidth={fullWidth}
          leftIcon={<Share className="h-4 w-4" />}
          onClick={() => setShowIOSGuide(true)}
        >
          {t.common.installOnIOS}
        </Button>

        <Modal
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title={t.common.iosInstallTitle}
          footer={
            <Button variant="primary" size="sm" onClick={() => setShowIOSGuide(false)}>
              {t.common.close}
            </Button>
          }
        >
          <ol className="space-y-3 text-sm text-[#30242A] leading-relaxed list-decimal pl-5">
            <li>{t.common.iosInstallStep1}</li>
            <li>{t.common.iosInstallStep2}</li>
          </ol>
        </Modal>
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { t } = useLanguage();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 right-4 z-[70] mx-auto flex max-w-md items-center justify-center gap-2 rounded-2xl bg-[#38252F] px-4 py-2.5 text-xs font-medium text-[#F7F4EF] shadow-lg md:bottom-5 md:left-auto md:right-5"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-[#D7B98E]" />
      <span>{t.common.offlineBanner}</span>
    </div>
  );
};
