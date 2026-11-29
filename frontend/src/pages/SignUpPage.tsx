import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { api, ApiError } from '../lib/api';
import { validateCollegeEmail } from '../lib/validation';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Step = 1 | 2 | 3;

export function SignUpPage() {
  const navigate = useNavigate();
  const { user, isLoading, setSession } = useAuth();

  const [step, setStep] = useState<Step>(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [registrationToken, setRegistrationToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [cooldown, setCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  if (!isLoading && user) {
    return <Navigate to={user.is_onboarded ? '/home' : '/onboarding'} replace />;
  }

  const emailCheck = validateCollegeEmail(email);
  const normalizedEmail = email.trim().toLowerCase();
  const passwordsValid = password.length >= 6 && password === confirmPassword;

  async function handleSendOtp(e?: FormEvent) {
    if (e) e.preventDefault();
    if (!emailCheck.valid || submitting || cooldown > 0) return;

    setSubmitting(true);
    setError(null);
    try {
      await api.sendOtp(normalizedEmail);
      setCooldown(60);
      setStep(2);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to send OTP.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    if (otp.trim().length !== 6 || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await api.verifyOtp(normalizedEmail, otp.trim());
      setRegistrationToken(res.registration_token);
      setStep(3);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Invalid verification code.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateAccount(e: FormEvent) {
    e.preventDefault();
    if (!passwordsValid || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await api.createAccount(normalizedEmail, password, registrationToken);
      await setSession(res.access_token);
      navigate('/onboarding', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />

      <main className="mx-auto flex max-w-sm flex-col justify-center px-4 py-16 sm:py-24">
        <Card className="p-6 sm:p-8">
          {/* 3-step progress bar */}
          <div className="mb-6 flex items-center gap-2">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={cn(
                  'h-2.5 flex-1 rounded-base border-2 border-border transition-colors',
                  s <= step ? 'bg-main' : 'bg-background'
                )}
              />
            ))}
          </div>

          {error && (
            <div className="mb-4 rounded-base border-2 border-border bg-rose-300 px-3.5 py-2.5 text-xs font-bold text-black">
              {error}
            </div>
          )}

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.form
                key="step1"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleSendOtp}
                className="space-y-4"
              >
                <h1 className="text-2xl font-black tracking-tight">Create account</h1>

                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError(null);
                    }}
                    placeholder="name.id@gehu.ac.in"
                    className="pl-10 pr-10"
                  />
                  {email.trim().length > 0 && (
                    emailCheck.valid ? (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      </span>
                    ) : (
                      <div className="group absolute right-3 top-1/2 -translate-y-1/2">
                        <button
                          type="button"
                          aria-label="Invalid email format"
                          className="flex cursor-help items-center text-rose-500 focus:outline-none"
                        >
                          <AlertCircle className="h-4 w-4" />
                        </button>
                        <div className="pointer-events-none absolute right-0 bottom-full z-20 mb-2 w-max max-w-[230px] rounded-base border-2 border-border bg-secondary-background px-2.5 py-1.5 text-[11px] font-bold text-foreground opacity-0 shadow-shadow-sm transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
                          Format: name.id@gehu.ac.in OR name.id@geu.ac.in
                        </div>
                      </div>
                    )
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={!emailCheck.valid || submitting || cooldown > 0}
                  className="w-full"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {cooldown > 0 ? `Wait ${cooldown}s` : 'Send OTP'}
                </Button>
              </motion.form>
            )}

            {step === 2 && (
              <motion.form
                key="step2"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleVerifyOtp}
                className="space-y-4"
              >
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setError(null);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {normalizedEmail}
                </button>

                <h1 className="text-2xl font-black tracking-tight">Enter OTP</h1>

                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="6-digit code"
                    className="pl-10 pr-4 text-center text-lg font-black tracking-[0.4em]"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={otp.length !== 6 || submitting}
                  className="w-full"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Verify
                </Button>

                <div className="text-center">
                  <button
                    type="button"
                    disabled={cooldown > 0 || submitting}
                    onClick={() => handleSendOtp()}
                    className="cursor-pointer text-xs font-bold text-main underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground"
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                  </button>
                </div>
              </motion.form>
            )}

            {step === 3 && (
              <motion.form
                key="step3"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleCreateAccount}
                className="space-y-3.5"
              >
                <div className="flex items-center justify-between">
                  <h1 className="text-2xl font-black tracking-tight">Set password</h1>
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                </div>

                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="New password (6+ chars)"
                    className="pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    className="pl-10 pr-10"
                  />
                  {confirmPassword.length > 0 && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2">
                      {password === confirmPassword ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-rose-500" />
                      )}
                    </span>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={!passwordsValid || submitting}
                  className="mt-1 w-full"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Create Account
                </Button>
              </motion.form>
            )}
          </AnimatePresence>

          <p className="mt-6 text-center text-xs font-medium text-muted-foreground">
            Already verified?{' '}
            <Link to="/signin" className="font-bold text-main underline-offset-2 hover:underline">
              Sign in
            </Link>
          </p>
        </Card>
      </main>
    </div>
  );
}
