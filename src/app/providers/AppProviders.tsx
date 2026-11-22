import React from 'react';
import { LanguageProvider } from '../../i18n/LanguageContext';
import { ToastProvider } from '../../components/ui/Toast';
import { AppStateProvider } from '../../services/AppStateContext';

export const AppProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <LanguageProvider>
      <ToastProvider>
        <AppStateProvider>{children}</AppStateProvider>
      </ToastProvider>
    </LanguageProvider>
  );
};
