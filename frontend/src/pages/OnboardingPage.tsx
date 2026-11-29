import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { api, ApiError } from '../lib/api';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const CAMPUSES = ['Bhimtal', 'Haldwani', 'Dehradun'] as const;

const GEHU_COURSES = [
  'B.Tech',
  'BCA',
  'BBA',
  'MBA',
  'MCA',
  'B.Sc',
  'B.Com',
  'B.A',
  'M.Tech',
  'Other',
] as const;

export function OnboardingPage() {
  const navigate = useNavigate();
  const { user, isLoading, refreshUser } = useAuth();

  const [userId, setUserId] = useState('');
  const [campus, setCampus] = useState('');
  const [course, setCourse] = useState('');
  const [batch, setBatch] = useState('');
  const [bio, setBio] = useState('');

  const [checkingHandle, setCheckingHandle] = useState(false);
  const [handleAvailable, setHandleAvailable] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cleanHandle = userId.trim().toLowerCase();

  useEffect(() => {
    if (cleanHandle.length < 3) {
      setHandleAvailable(null);
      setCheckingHandle(false);
      return;
    }

    setCheckingHandle(true);
    const timer = setTimeout(() => {
      api
        .checkUserId(cleanHandle)
        .then((res) => setHandleAvailable(res.is_available))
        .catch(() => setHandleAvailable(null))
        .finally(() => setCheckingHandle(false));
    }, 350);

    return () => clearTimeout(timer);
  }, [cleanHandle]);

  if (!isLoading && !user) {
    return <Navigate to="/signin" replace />;
  }

  if (!isLoading && user?.is_onboarded) {
    return <Navigate to="/home" replace />;
  }

  const canSubmit =
    cleanHandle.length >= 3 &&
    cleanHandle.length <= 30 &&
    handleAvailable !== false &&
    campus.length > 0 &&
    !submitting;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setError(null);
    try {
      await api.submitOnboarding({
        user_id: cleanHandle,
        campus,
        course: course || null,
        batch: batch.trim() || null,
        bio: bio.trim() || null,
      });
      await refreshUser();
      navigate('/home', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save onboarding details.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />

      <main className="mx-auto max-w-md px-4 py-12 sm:py-16">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Card className="p-6 sm:p-8">
            <h1 className="text-2xl font-black tracking-tight">Claim your handle</h1>

            {error && (
              <div className="mt-4 rounded-base border-2 border-border bg-rose-300 px-3.5 py-2.5 text-xs font-bold text-black">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {/* Compulsory: Handle */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
                  Handle <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">
                    @
                  </span>
                  <Input
                    type="text"
                    maxLength={30}
                    value={userId}
                    onChange={(e) => setUserId(e.target.value.replace(/\s+/g, ''))}
                    placeholder="vinod07"
                    className="pl-8 pr-10"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {checkingHandle && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                    {!checkingHandle && handleAvailable === true && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    )}
                    {!checkingHandle && handleAvailable === false && (
                      <XCircle className="h-4 w-4 text-rose-500" />
                    )}
                  </div>
                </div>
                {!checkingHandle && handleAvailable === false && (
                  <p className="mt-1 text-xs font-bold text-rose-500">Handle already taken.</p>
                )}
              </div>

              {/* Compulsory: Campus */}
              <div>
                <label className="mb-2 block text-xs font-bold text-muted-foreground">
                  Which Campus? <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {CAMPUSES.map((c) => {
                    const active = campus === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCampus(c)}
                        className={cn(
                          'cursor-pointer rounded-base border-2 border-border px-3 py-2.5 text-sm font-bold transition-all',
                          active
                            ? 'bg-main text-main-foreground shadow-shadow-sm'
                            : 'bg-secondary-background text-foreground hover:bg-background'
                        )}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional: Course & Batch */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
                    Which Arc?
                  </label>
                  <select
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    className="h-10 w-full rounded-base border-2 border-border bg-secondary-background px-3 text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">Optional</option>
                    {GEHU_COURSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
                    Which Era?
                  </label>
                  <Input
                    type="text"
                    value={batch}
                    onChange={(e) => setBatch(e.target.value)}
                    placeholder="2022-2026"
                  />
                </div>
              </div>

              {/* Optional: Bio */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-bold">Bio</span>
                  <span className="font-bold tabular-nums">{bio.length}/160</span>
                </div>
                <Textarea
                  rows={2}
                  maxLength={160}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Describe your existence..."
                  className="resize-none"
                />
              </div>

              <Button type="submit" disabled={!canSubmit} className="w-full">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Let's get Started
              </Button>
            </form>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
