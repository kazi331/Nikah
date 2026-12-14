import React, { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, LoaderCircle, Shield } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppState } from '../../services/AppStateContext';
import { NikahLogo } from '../../components/shared/NikahLogo';
import { LanguageSwitcher } from '../../components/shared/LanguageSwitcher';
import { Button } from '../../components/ui/Button';
import { TextInput } from '../../components/ui/Input';
import { useToast } from '../../components/ui/Toast';

export interface AuthPageProps {
  mode: 'register' | 'login';
}

export const AuthPage: React.FC<AuthPageProps> = ({ mode }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t } = useLanguage();
  const { apiConnected, requestOtp, verifyOtpAndLogin, loginWithPhone, loginAsDemoUser } =
    useAppState();
  const { showToast } = useToast();

  const rawRedirect = searchParams.get('redirect') || '';
  const safeRedirect =
    rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '';

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [devOtpCode, setDevOtpCode] = useState<string>('123456');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDemoLogin, setIsDemoLogin] = useState(false);
  const [isResendingOtp, setIsResendingOtp] = useState(false);

  const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
  const [otpError, setOtpError] = useState('');
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const cleanDigits = (raw: string) =>
    raw.replace(/\D/g, '').replace(/^880/, '').replace(/^0/, '').slice(0, 10);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cleanDigits(phoneDigits);
    if (!/^1[3-9]\d{8}$/.test(cleaned)) {
      setPhoneError(t.auth.errors.invalidPhone);
      return;
    }
    setPhoneError('');

    if (apiConnected) {
      setIsSubmitting(true);
      try {
        const res = await requestOtp(`+880${cleaned}`);
        if (res.demoCode) {
          setDevOtpCode(res.demoCode);
        }
        setStep('otp');
        window.setTimeout(() => otpRefs.current[0]?.focus(), 60);
      } catch (err) {
        const message = err instanceof Error ? err.message : t.auth.errors.invalidPhone;
        setPhoneError(message);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    setStep('otp');
    window.setTimeout(() => otpRefs.current[0]?.focus(), 60);
  };

  const handleOtpChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[index] = digit;
    setOtp(next);
    setOtpError('');
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const fillDemoCode = () => {
    setOtp(devOtpCode.padEnd(6, '0').slice(0, 6).split(''));
    setOtpError('');
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length !== 6) {
      setOtpError(t.auth.errors.invalidOtp);
      return;
    }
    const cleaned = cleanDigits(phoneDigits);
    const formattedPhone = `+880 ${cleaned.slice(0, 4)} ${cleaned.slice(4, 7)} ${cleaned.slice(7)}`;

    if (apiConnected) {
      setIsSubmitting(true);
      try {
        const session = await verifyOtpAndLogin(`+880${cleaned}`, code);
        if (safeRedirect) {
          navigate(safeRedirect);
        } else if (session.onboardingCompleted) {
          navigate('/home');
        } else {
          navigate('/onboarding/account-type');
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : t.auth.errors.invalidOtp;
        setOtpError(message);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    loginWithPhone(formattedPhone, mode === 'login');
    if (safeRedirect) {
      navigate(safeRedirect);
    } else if (mode === 'login') {
      navigate('/home');
    } else {
      navigate('/onboarding/account-type');
    }
  };

  const handleResendOtp = async () => {
    setIsResendingOtp(true);
    try {
      if (apiConnected) {
        const cleaned = cleanDigits(phoneDigits);
        const res = await requestOtp(`+880${cleaned}`);
        if (res.demoCode) {
          setDevOtpCode(res.demoCode);
        }
        showToast(t.auth.resendSent, 'info');
        return;
      }
      showToast(t.auth.resendSent, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.auth.resendSent, 'error');
    } finally {
      setIsResendingOtp(false);
    }
  };

  const handleQuickDemo = async () => {
    setIsDemoLogin(true);
    try {
      await loginAsDemoUser();
      navigate(safeRedirect || '/home');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to sign in.', 'error');
    } finally {
      setIsDemoLogin(false);
    }
  };

  const formattedDisplay = (() => {
    const c = cleanDigits(phoneDigits);
    if (!c) return '+880';
    return `+880 ${c.slice(0, 4)} ${c.slice(4, 7)} ${c.slice(7)}`.trim();
  })();

  return (
    <div className="flex min-h-dvh flex-col bg-[#F7F4EF] px-4 py-5 sm:px-6">
      <div className="mx-auto flex w-full max-w-lg items-center justify-between">
        <button
          type="button"
          onClick={() => (step === 'otp' ? setStep('phone') : navigate('/'))}
          disabled={isSubmitting || isDemoLogin}
          aria-label={t.common.back}
          className="flex h-11 w-11 items-center justify-center rounded-full text-[#38252F] transition-colors hover:bg-white disabled:opacity-50"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <NikahLogo size="sm" />
        <LanguageSwitcher />
      </div>

      <div className="mx-auto my-auto w-full max-w-md py-8">
        <div className="rounded-3xl border border-[#E8E0D6] bg-white p-6 sm:p-8">
          {step === 'phone' ? (
            <form onSubmit={handleSendOtp} className="space-y-6" noValidate>
              <div>
                <h1 className="font-editorial text-2xl font-semibold text-[#762F43] sm:text-3xl">
                  {mode === 'register' ? t.auth.registerTitle : t.auth.loginTitle}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#6F6368]">
                  {mode === 'register' ? t.auth.registerSubtitle : t.auth.loginSubtitle}
                </p>
              </div>

              <TextInput
                label={t.auth.phoneLabel}
                disabled={isSubmitting || isDemoLogin}
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={phoneDigits}
                onChange={(e) => {
                  setPhoneDigits(e.target.value);
                  if (phoneError) setPhoneError('');
                }}
                placeholder={t.auth.phonePlaceholder}
                helperText={t.auth.phoneHint}
                error={phoneError}
                prefixNode={
                  <span className="flex items-center gap-1.5 border-r border-[#E6DDD3] pr-2.5 text-sm font-semibold text-[#38252F]">
                    <span className="inline-block h-3.5 w-5 rounded-[3px] bg-[#006A4E] relative overflow-hidden">
                      <span className="absolute left-1.5 top-0.5 h-2.5 w-2.5 rounded-full bg-[#F42A41]" />
                    </span>
                    <span className="tabular-nums">+880</span>
                  </span>
                }
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={isSubmitting}
                disabled={isDemoLogin}
                aria-busy={isSubmitting}
                rightIcon={<ArrowRight className="h-4.5 w-4.5" />}
              >
                {t.auth.sendOtp}
              </Button>

              <div className="space-y-3 border-t border-[#F0EAE1] pt-5 text-center">
                <button
                  type="button"
                  disabled={isSubmitting || isDemoLogin}
                  onClick={() =>
                    navigate(mode === 'register' ? '/auth/login' : '/auth/register')
                  }
                  className="text-sm font-medium text-[#5A4C52] hover:text-[#762F43] disabled:opacity-50"
                >
                  {mode === 'register' ? t.auth.switchToLogin : t.auth.switchToRegister}
                </button>
                <div>
                  <button
                    type="button"
                    disabled={isSubmitting || isDemoLogin}
                    aria-busy={isDemoLogin}
                    onClick={handleQuickDemo}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#762F43] underline-offset-4 hover:underline disabled:opacity-60"
                  >
                    {isDemoLogin && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
                    {t.auth.quickDemoLogin}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-6" noValidate>
              <div>
                <h1 className="font-editorial text-2xl font-semibold text-[#762F43] sm:text-3xl">
                  {t.auth.otpTitle}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#6F6368]">
                  {t.auth.otpSubtitle}{' '}
                  <span className="tabular-nums font-semibold text-[#30242A]">
                    {formattedDisplay}
                  </span>
                </p>
              </div>

              {/* Transparent local demo OTP helper */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5D7C5] bg-[#F3E9DD]/65 px-4 py-3 text-xs text-[#38252F]">
                <span className="flex items-center gap-2">
                  <Shield className="h-4 w-4 shrink-0 text-[#762F43]" />
                  <span>{t.auth.otpDemoHint}</span>
                </span>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={fillDemoCode}
                  className="shrink-0 font-semibold text-[#762F43] underline-offset-2 hover:underline disabled:opacity-50"
                >
                  {t.auth.otpFillDemo}
                </button>
              </div>

              <div>
                <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        otpRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      aria-label={`Verification digit ${index + 1}`}
                      value={digit}
                      disabled={isSubmitting}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      className={`tabular-nums h-13 w-full rounded-2xl border bg-[#FAF8F5] text-center text-lg font-bold text-[#30242A] transition-colors focus:border-[#762F43] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#762F43]/15 disabled:opacity-60 ${
                        otpError ? 'border-[#A63A3A]' : 'border-[#E2D8CE]'
                      }`}
                    />
                  ))}
                </div>
                {otpError && (
                  <p className="mt-2 text-xs font-medium text-[#A63A3A]" role="alert">
                    {otpError}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={isSubmitting}
                aria-busy={isSubmitting}
                rightIcon={<CheckCircle2 className="h-4.5 w-4.5" />}
              >
                {t.auth.verifyContinue}
              </Button>

              <div className="flex items-center justify-between text-xs font-medium text-[#81767A]">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setStep('phone')}
                  className="hover:text-[#30242A] disabled:opacity-50"
                >
                  {t.auth.changeNumber}
                </button>
                <button
                  type="button"
                  disabled={isSubmitting || isResendingOtp}
                  aria-busy={isResendingOtp}
                  onClick={handleResendOtp}
                  className="inline-flex items-center gap-1.5 text-[#762F43] hover:underline disabled:opacity-60"
                >
                  {isResendingOtp && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
                  {t.auth.resendCode}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
