import React, { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAppState } from '../../services/AppStateContext';
import { AppShell } from '../layouts/AppShell';
import { WelcomePage } from '../../features/authentication/WelcomePage';
import { AuthPage } from '../../features/authentication/AuthPage';
import { AccountTypePage } from '../../features/onboarding/AccountTypePage';
import { BiodataWizardPage } from '../../features/onboarding/BiodataWizardPage';
import { HomeDashboardPage } from '../../features/discovery/HomeDashboardPage';
import { DiscoverPage } from '../../features/discovery/DiscoverPage';
import { BiodataDetailPage } from '../../features/biodata/BiodataDetailPage';
import { InterestsPage } from '../../features/interests/InterestsPage';
import { MessagingPage } from '../../features/messaging/MessagingPage';
import { ProfileSettingsPage } from '../../features/settings/ProfileSettingsPage';

const AdminConsolePage = React.lazy(() =>
  import('../../features/admin/AdminConsolePage').then((module) => ({
    default: module.AdminConsolePage,
  }))
);

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { auth } = useAppState();
  if (!auth.isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

export const AppRoutes: React.FC = () => {
  const { auth } = useAppState();

  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Public / Editorial Entry */}
        <Route
          path="/"
          element={
            auth.isAuthenticated && auth.onboardingCompleted ? (
              <Navigate to="/home" replace />
            ) : (
              <WelcomePage />
            )
          }
        />
        <Route path="/auth/register" element={<AuthPage mode="register" />} />
        <Route path="/auth/login" element={<AuthPage mode="login" />} />

        {/* Onboarding Flow */}
        <Route
          path="/onboarding/account-type"
          element={
            <RequireAuth>
              <AccountTypePage />
            </RequireAuth>
          }
        />
        <Route
          path="/onboarding/biodata"
          element={
            <RequireAuth>
              <BiodataWizardPage mode="create" />
            </RequireAuth>
          }
        />
        <Route
          path="/profile/edit"
          element={
            <RequireAuth>
              <BiodataWizardPage mode="edit" />
            </RequireAuth>
          }
        />

        {/* Public Discovery & Biodata Detail (accessible without login) */}
        <Route element={<AppShell />}>
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/biodata/:id" element={<BiodataDetailPage />} />
        </Route>

        {/* Authenticated Main Application Shell */}
        <Route
          element={
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          }
        >
          <Route path="/home" element={<HomeDashboardPage />} />
          <Route path="/interests" element={<InterestsPage />} />
          <Route path="/messages" element={<MessagingPage />} />
          <Route path="/profile" element={<ProfileSettingsPage />} />
          <Route
            path="/admin/*"
            element={
              <React.Suspense
                fallback={
                  <div className="flex min-h-64 items-center justify-center text-sm text-[#81767A]">
                    Loading administration console…
                  </div>
                }
              >
                <AdminConsolePage />
              </React.Suspense>
            }
          />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
};
