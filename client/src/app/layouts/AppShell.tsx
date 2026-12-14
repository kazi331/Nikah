import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { BottomNav } from '../../components/navigation/BottomNav';
import { DesktopSidebar } from '../../components/navigation/DesktopSidebar';
import { OfflineIndicator } from '../../components/shared/PWAInstallButton';

export const AppShell: React.FC = () => {
  const { pathname } = useLocation();
  const isAdminWorkspace = pathname.startsWith('/admin');

  return (
    <div className="min-h-dvh bg-[#F7F4EF] text-[#30242A]">
      <DesktopSidebar />
      <main className="min-h-dvh pb-24 lg:pb-12 lg:pl-72">
        <div
          className={`mx-auto w-full ${
            isAdminWorkspace
              ? 'max-w-[1600px] px-4 sm:px-6 lg:px-8 2xl:px-12'
              : 'max-w-5xl px-4 sm:px-6 lg:px-10'
          }`}
        >
          <Outlet />
        </div>
      </main>
      <BottomNav />
      <OfflineIndicator />
    </div>
  );
};
