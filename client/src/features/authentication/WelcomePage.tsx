import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, Heart, LoaderCircle, ShieldCheck, Users, Lock } from 'lucide-react';
import { ASSETS } from '../../data/mockProfiles';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppState } from '../../services/AppStateContext';
import { NikahLogo } from '../../components/shared/NikahLogo';
import { LanguageSwitcher } from '../../components/shared/LanguageSwitcher';
import { PWAInstallButton } from '../../components/shared/PWAInstallButton';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';

export const WelcomePage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { loginAsDemoUser } = useAppState();
  const { showToast } = useToast();
  const [isDemoLogin, setIsDemoLogin] = useState(false);

  const handleQuickDemo = async () => {
    setIsDemoLogin(true);
    try {
      await loginAsDemoUser();
      navigate('/home');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to connect to server.', 'error');
    } finally {
      setIsDemoLogin(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F7F4EF] text-[#30242A]">
      {/* Mobile-first editorial showcase — expands to refined 2-column split on desktop */}
      <div className="mx-auto grid min-h-dvh max-w-7xl grid-cols-1 lg:grid-cols-12 lg:items-stretch">
        {/* Mobile Hero Image + Brand Overlay (hidden on lg where right column takes over) */}
        <div className="relative flex flex-col lg:hidden">
          <div className="relative h-[54dvh] min-h-[340px] max-h-[500px] w-full overflow-hidden">
            <img
              src={ASSETS.welcomeHero}
              alt="Bangladeshi Muslim couple standing gracefully together"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
            {/* Top ivory mist fade for crisp logo legibility */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#F7F4EF] via-[#F7F4EF]/85 to-transparent"
            />
            {/* Bottom ivory fade blending photo seamlessly into editorial copy */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#F7F4EF] via-[#F7F4EF]/75 to-transparent"
            />

            {/* Top language switcher */}
            <div className="absolute right-4 top-4 z-10 pt-safe">
              <LanguageSwitcher />
            </div>

            {/* Centered NIKAH emblem */}
            <div className="absolute inset-x-0 top-12 z-10 flex justify-center pt-safe">
              <NikahLogo size="md" layout="stacked" />
            </div>
          </div>

          {/* Mobile Copy & Primary Actions */}
          <div className="-mt-6 relative z-10 flex flex-1 flex-col justify-between px-6 pb-8 pt-2 text-center">
            <div className="mx-auto max-w-sm">
              <h1 className="font-editorial text-[34px] font-semibold leading-[1.15] text-[#762F43] sm:text-4xl">
                {t.welcome.heading}
              </h1>
              <p className="mt-3 text-[15px] leading-relaxed text-[#5E5056]">
                {t.welcome.subheading}
              </p>
            </div>

            <div className="mx-auto mt-7 w-full max-w-sm space-y-3">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                rightIcon={<ArrowRight className="h-4.5 w-4.5" />}
                onClick={() => navigate('/auth/register')}
              >
                {t.welcome.createAccount}
              </Button>
              <Button
                variant="secondary"
                size="lg"
                fullWidth
                onClick={() => navigate('/auth/login')}
              >
                {t.welcome.existingAccount}
              </Button>
              <Button
                variant="soft"
                size="lg"
                fullWidth
                leftIcon={<Compass className="h-4.5 w-4.5" />}
                onClick={() => navigate('/discover')}
              >
                {t.welcome.browseBiodata}
              </Button>
              <p className="text-[11px] leading-relaxed text-[#6F6368]">
                {t.welcome.browseBiodataHint}
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  disabled={isDemoLogin}
                  aria-busy={isDemoLogin}
                  onClick={handleQuickDemo}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#762F43] underline-offset-4 hover:underline disabled:opacity-60"
                >
                  {isDemoLogin && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
                  {t.auth.quickDemoLogin}
                </button>
              </div>

              <div className="flex justify-center pt-1">
                <PWAInstallButton compact />
              </div>

              {/* Subtle hairline heart divider matching reference */}
              <div className="flex items-center justify-center gap-3 pt-4 text-[#D7B98E]">
                <span className="h-px w-16 bg-[#E2D6C8]" />
                <Heart className="h-3.5 w-3.5 text-[#762F43]/70" />
                <span className="h-px w-16 bg-[#E2D6C8]" />
              </div>
            </div>
          </div>
        </div>

        {/* Desktop Left Editorial Column */}
        <div className="hidden lg:col-span-6 lg:flex lg:flex-col lg:justify-between lg:px-14 lg:py-10 xl:px-20">
          <header className="flex items-center justify-between gap-6">
            <NikahLogo size="md" layout="inline" />
            <LanguageSwitcher />
          </header>

          <div className="my-auto max-w-lg py-10">
            <p className="text-sm font-medium text-[#81767A]">
              {t.brand.editorialSubtitle}
            </p>
            <h1 className="mt-4 font-editorial text-5xl font-semibold leading-[1.12] text-[#762F43] xl:text-[56px]">
              {t.welcome.heading}
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-[#594B51]">
              {t.welcome.subheading}
            </p>

            {/* Quiet editorial trust pillars */}
            <div className="mt-8 space-y-3 border-y border-[#E6DDD3] py-6">
              <div className="flex items-center gap-3 text-sm text-[#38252F]">
                <Users className="h-4.5 w-4.5 shrink-0 text-[#762F43]" />
                <span>{t.welcome.trustPillar1}</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-[#38252F]">
                <Lock className="h-4.5 w-4.5 shrink-0 text-[#762F43]" />
                <span>{t.welcome.trustPillar2}</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-[#38252F]">
                <ShieldCheck className="h-4.5 w-4.5 shrink-0 text-[#4A6D53]" />
                <span>{t.welcome.trustPillar3}</span>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                variant="primary"
                size="lg"
                rightIcon={<ArrowRight className="h-4.5 w-4.5" />}
                onClick={() => navigate('/auth/register')}
                className="sm:flex-1"
              >
                {t.welcome.createAccount}
              </Button>
              <Button
                variant="secondary"
                size="lg"
                onClick={() => navigate('/auth/login')}
                className="sm:flex-1"
              >
                {t.welcome.existingAccount}
              </Button>
            </div>

            <div className="mt-3">
              <Button
                variant="soft"
                size="lg"
                fullWidth
                leftIcon={<Compass className="h-4.5 w-4.5" />}
                onClick={() => navigate('/discover')}
              >
                {t.welcome.browseBiodata}
              </Button>
              <p className="mt-2 text-xs text-[#6F6368]">{t.welcome.browseBiodataHint}</p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                disabled={isDemoLogin}
                aria-busy={isDemoLogin}
                onClick={handleQuickDemo}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#762F43] underline-offset-4 hover:underline disabled:opacity-60"
              >
                {isDemoLogin && <LoaderCircle className="h-4 w-4 animate-spin" />}
                {t.auth.quickDemoLogin} →
              </button>
              <PWAInstallButton compact />
            </div>
          </div>

          <footer className="flex items-center justify-between text-xs text-[#81767A]">
            <span>{t.common.demoNotice}</span>
            <Heart className="h-3.5 w-3.5 text-[#D7B98E]" />
          </footer>
        </div>

        {/* Desktop Right Full-Height Editorial Photography Column */}
        <div className="hidden lg:col-span-6 lg:block lg:p-6">
          <div className="relative h-full min-h-[640px] w-full overflow-hidden rounded-[32px] border border-[#E6DDD3] bg-[#EFE9DF]">
            <img
              src={ASSETS.welcomeHero}
              alt="Bangladeshi Muslim couple standing gracefully together"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#38252F]/55 via-[#38252F]/15 to-transparent"
            />
            <div className="absolute bottom-7 left-7 right-7 flex items-end justify-between text-white">
              <div>
                <p className="font-editorial text-2xl font-medium">
                  {t.brand.name}
                </p>
                <p className="mt-0.5 text-sm text-white/85">{t.brand.tagline}</p>
              </div>
              <span className="h-px w-16 bg-[#D7B98E]/80 mb-2" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
