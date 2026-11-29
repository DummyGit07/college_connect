import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Loader2,
  Lock,
  Moon,
  Search,
  Settings,
  Shield,
  Sun,
  Trash2,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { api, ApiError, type AdminUserItem, type SafeProfile } from '../lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

const CAMPUSES = ['Bhimtal', 'Haldwani', 'Dehradun'] as const;

const COURSES = [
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

type SectionKey = 'general' | 'settings' | 'users';

function IncognitoAvatar() {
  return (
    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-base border-2 border-border bg-main text-main-foreground shadow-shadow">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-10 w-10"
        aria-hidden="true"
      >
        <path d="M3 11h18" />
        <path d="M5 11l1.7-5.1A2 2 0 0 1 8.6 4.5h6.8a2 2 0 0 1 1.9 1.4L19 11" />
        <circle cx="7.5" cy="16" r="2.8" />
        <circle cx="16.5" cy="16" r="2.8" />
        <path d="M10.3 16h3.4" />
      </svg>
    </div>
  );
}

export function ProfilePage() {
  const navigate = useNavigate();
  const { user, isLoading, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [profile, setProfile] = useState<SafeProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Desktop defaults to 'general'; Mobile starts on menu (null) and opens a section on tap
  const [activeTab, setActiveTab] = useState<SectionKey>('general');
  const [mobileSection, setMobileSection] = useState<SectionKey | null>(null);
  const [openGeneralCard, setOpenGeneralCard] = useState<'stats' | 'password' | null>(null);

  const [copiedHandle, setCopiedHandle] = useState(false);
  const [themeToast, setThemeToast] = useState<{ id: number; message: string } | null>(null);
  const themeToastTimerRef = useRef<number | null>(null);

  // General form state
  const [campus, setCampus] = useState('');
  const [course, setCourse] = useState('');
  const [branch, setBranch] = useState('');
  const [batch, setBatch] = useState('');
  const [bio, setBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Admin users state
  const [adminUsers, setAdminUsers] = useState<AdminUserItem[]>([]);
  const [adminTotal, setAdminTotal] = useState(0);
  const [userSearch, setUserSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [togglingUserId, setTogglingUserId] = useState<number | null>(null);

  const isAdmin = (profile?.role ?? user?.role) === 'admin';

  const hasProfileChanges = Boolean(
    profile &&
    (campus !== (profile.campus || '') ||
      course !== (profile.course || '') ||
      branch.trim() !== (profile.branch || '') ||
      batch.trim() !== (profile.batch || '') ||
      bio.trim() !== (profile.bio || ''))
  );

  const isPasswordFormFilled =
    currentPassword.trim().length > 0 &&
    newPassword.trim().length > 0 &&
    confirmPassword.trim().length > 0;

  useEffect(() => {
    if (!user?.is_onboarded) return;
    let active = true;
    setLoadingProfile(true);
    setProfileError(null);

    api
      .getSafeProfile()
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setCampus(data.campus || '');
        setCourse(data.course || '');
        setBranch(data.branch || '');
        setBatch(data.batch || '');
        setBio(data.bio || '');
      })
      .catch((err) => {
        if (!active) return;
        setProfileError(err instanceof ApiError ? err.message : 'Failed to load profile.');
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, [user?.is_onboarded]);

  useEffect(() => {
    if (!isAdmin) return;
    const isViewingUsers = activeTab === 'users' || mobileSection === 'users';
    if (!isViewingUsers) return;

    let active = true;
    setLoadingUsers(true);
    setUsersError(null);

    const timer = setTimeout(() => {
      api
        .getAdminUsers({
          search: userSearch.trim() || undefined,
          status_filter: statusFilter,
          limit: 50,
          offset: 0,
        })
        .then((res) => {
          if (!active) return;
          setAdminUsers(res.users);
          setAdminTotal(res.total);
        })
        .catch((err) => {
          if (!active) return;
          setUsersError(err instanceof ApiError ? err.message : 'Failed to load users.');
        })
        .finally(() => {
          if (active) setLoadingUsers(false);
        });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isAdmin, activeTab, mobileSection, userSearch, statusFilter]);

  if (!isLoading && !user) {
    return <Navigate to="/signin" replace />;
  }

  if (!isLoading && user && !user.is_onboarded) {
    return <Navigate to="/onboarding" replace />;
  }

  const handleCopyUserId = async () => {
    if (!profile?.user_id) return;
    try {
      await navigator.clipboard.writeText(`@${profile.user_id}`);
      setCopiedHandle(true);
      setTimeout(() => setCopiedHandle(false), 1800);
    } catch {
      // Clipboard API may be blocked in insecure contexts
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!campus) {
      setSaveError('Please select a campus.');
      return;
    }

    setSavingProfile(true);
    setSaveError(null);
    setSaveMessage(null);

    try {
      const updated = await api.updateProfile({
        campus,
        course: course || null,
        branch: branch.trim() || null,
        batch: batch.trim() || null,
        bio: bio.trim() || null,
      });
      setProfile(updated);
      await refreshUser();
      setSaveMessage('Profile updated.');
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Failed to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordMessage(null);

    if (!currentPassword.trim()) {
      setPasswordError('Current password is required.');
      return;
    }
    if (newPassword.trim().length < 8) {
      setPasswordError('New password must be at least 8 non-space characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setChangingPassword(true);
    try {
      const res = await api.changePassword(currentPassword, newPassword);
      setPasswordMessage(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordError(err instanceof ApiError ? err.message : 'Failed to update password.');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleToggleSuspend = async (target: AdminUserItem) => {
    if (target.id === user?.id) return;
    setTogglingUserId(target.id);
    setUsersError(null);

    try {
      const res = await api.setUserActiveStatus(target.id, !target.is_active);
      setAdminUsers((prev) =>
        prev.map((u) => (u.id === res.id ? { ...u, is_active: res.is_active } : u))
      );
    } catch (err) {
      setUsersError(err instanceof ApiError ? err.message : 'Failed to update user status.');
    } finally {
      setTogglingUserId(null);
    }
  };

  const openSection = (section: SectionKey) => {
    setActiveTab(section);
    setMobileSection(section);
  };

  useEffect(() => {
    return () => {
      if (themeToastTimerRef.current !== null) {
        window.clearTimeout(themeToastTimerRef.current);
      }
    };
  }, []);

  const handleSelectTheme = (nextTheme: 'light' | 'dark') => {
    if (theme !== nextTheme) {
      toggleTheme();
    }
    const message =
      nextTheme === 'dark'
        ? 'It\'s dark. Like your Career 💀'
        : 'It\'s light. Unlike your future 😭';
    const toastId = Date.now();
    setThemeToast({ id: toastId, message });
    if (themeToastTimerRef.current !== null) {
      window.clearTimeout(themeToastTimerRef.current);
    }
    themeToastTimerRef.current = window.setTimeout(() => {
      setThemeToast((prev) => (prev?.id === toastId ? null : prev));
    }, 3300);
  };

  const renderGeneralSection = () => {
    const isStatsOpen = openGeneralCard === 'stats';
    const isPasswordOpen = openGeneralCard === 'password';
    const statsPreview = [
      profile?.user_id ? `@${profile.user_id}` : null,
      profile?.campus || null,
      profile?.course || null,
    ]
      .filter(Boolean)
      .join(' · ');

    return (
      <div className="space-y-4">
        <Card className="overflow-hidden">
          <button
            type="button"
            aria-expanded={isStatsOpen}
            onClick={() => setOpenGeneralCard((prev) => (prev === 'stats' ? null : 'stats'))}
            className="flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-background"
          >
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-foreground">
                Your Character Stats:
              </h2>
              {statsPreview && (
                <p className="mt-0.5 truncate text-xs font-medium text-muted-foreground">
                  {statsPreview}
                </p>
              )}
            </div>
            <ChevronDown
              className={cn(
                'h-4 w-4 shrink-0 text-foreground transition-transform duration-200',
                isStatsOpen && 'rotate-180'
              )}
            />
          </button>

          {isStatsOpen && (
            <form
              onSubmit={handleSaveProfile}
              className="border-t-2 border-border px-5 pb-5 pt-4"
            >
              {saveError && (
                <div className="mb-4 rounded-base border-2 border-border bg-rose-300 px-3.5 py-2.5 text-xs font-bold text-black">
                  {saveError}
                </div>
              )}
              {saveMessage && (
                <div className="mb-4 rounded-base border-2 border-border bg-emerald-300 px-3.5 py-2.5 text-xs font-bold text-black">
                  {saveMessage}
                </div>
              )}

              <div className="space-y-4">
                {/* Locked User ID */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
                    Your Anonymous ID
                  </label>
                  <div className="relative">
                    <Input
                      type="text"
                      readOnly
                      value={profile?.user_id ? `@${profile.user_id}` : ''}
                      className="cursor-not-allowed bg-background pr-10 text-muted-foreground"
                    />
                    <Lock className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  </div>
                </div>

                {/* Campus */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
                    Which Campus?
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {CAMPUSES.map((c) => {
                      const selected = campus === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCampus(c)}
                          className={cn(
                            'min-h-[44px] cursor-pointer rounded-base border-2 border-border px-2 text-xs font-bold transition-all',
                            selected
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

                {/* Course & Branch */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
                      Which Course?
                    </label>
                    <select
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                      className="h-10 w-full rounded-base border-2 border-border bg-secondary-background px-3 text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="">Select course</option>
                      {COURSES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
                      Which Branch?
                    </label>
                    <Input
                      type="text"
                      maxLength={80}
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      placeholder="e.g. CSE"
                    />
                  </div>
                </div>

                {/* Batch */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
                    Which Batch?
                  </label>
                  <Input
                    type="text"
                    maxLength={40}
                    value={batch}
                    onChange={(e) => setBatch(e.target.value)}
                    placeholder="e.g. 2022-2026"
                  />
                </div>

                {/* Bio */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
                    Bio
                  </label>
                  <Textarea
                    rows={3}
                    maxLength={300}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Describe your existence in 150 characters..."
                    className="resize-none"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={savingProfile || !hasProfileChanges || !campus}
                  className="min-h-[44px] w-full"
                >
                  {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
                  Lock it
                </Button>
              </div>
            </form>
          )}
        </Card>

        {/* Change Password */}
        <Card className="overflow-hidden">
          <button
            type="button"
            aria-expanded={isPasswordOpen}
            onClick={() =>
              setOpenGeneralCard((prev) => (prev === 'password' ? null : 'password'))
            }
            className="flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-background"
          >
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-foreground">
                Change Password
              </h2>
              <p className="mt-0.5 truncate text-xs font-medium text-muted-foreground">
                Update your account password
              </p>
            </div>
            <ChevronDown
              className={cn(
                'h-4 w-4 shrink-0 text-foreground transition-transform duration-200',
                isPasswordOpen && 'rotate-180'
              )}
            />
          </button>

          {isPasswordOpen && (
            <form
              onSubmit={handleChangePassword}
              className="border-t-2 border-border px-5 pb-5 pt-4"
            >
              {passwordError && (
                <div className="mb-4 rounded-base border-2 border-border bg-rose-300 px-3.5 py-2.5 text-xs font-bold text-black">
                  {passwordError}
                </div>
              )}
              {passwordMessage && (
                <div className="mb-4 rounded-base border-2 border-border bg-emerald-300 px-3.5 py-2.5 text-xs font-bold text-black">
                  {passwordMessage}
                </div>
              )}

              <div className="space-y-3.5">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
                    Current Password
                  </label>
                  <Input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
                    New Password
                  </label>
                  <Input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-muted-foreground">
                    Confirm New Password
                  </label>
                  <Input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>

                <Button
                  type="submit"
                  variant="neutral"
                  disabled={changingPassword || !isPasswordFormFilled}
                  className="min-h-[44px] w-full bg-foreground text-background"
                >
                  {changingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
                  Update Password
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    );
  };

  const renderSettingsSection = () => (
    <Card className="p-5">
      <h2 className="text-base font-extrabold text-foreground">Set the Vibe</h2>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => handleSelectTheme('light')}
          className={cn(
            'flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-base border-2 border-border px-4 py-3 text-sm font-bold transition-all',
            theme === 'light'
              ? 'bg-[#ffdc58] text-black shadow-shadow-sm'
              : 'bg-secondary-background text-foreground hover:bg-background'
          )}
        >
          <Sun className="h-4 w-4" />
          Light
        </button>

        <button
          type="button"
          onClick={() => handleSelectTheme('dark')}
          className={cn(
            'flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-base border-2 border-border px-4 py-3 text-sm font-bold transition-all',
            theme === 'dark'
              ? 'bg-main text-main-foreground shadow-shadow-sm'
              : 'bg-secondary-background text-foreground hover:bg-background'
          )}
        >
          <Moon className="h-4 w-4" />
          Dark
        </button>
      </div>
    </Card>
  );

  const renderUsersSection = () => (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-foreground">
            Users ({adminTotal})
          </h2>
        </div>

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Search @user_id, name, or student ID..."
            className="pl-10"
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {(['all', 'active', 'suspended'] as const).map((statusKey) => {
            const active = statusFilter === statusKey;
            return (
              <button
                key={statusKey}
                type="button"
                onClick={() => setStatusFilter(statusKey)}
                className={cn(
                  'min-h-[36px] cursor-pointer rounded-base border-2 border-border px-3.5 text-xs font-bold capitalize transition-all',
                  active
                    ? 'bg-main text-main-foreground shadow-shadow-sm'
                    : 'bg-secondary-background text-foreground hover:bg-background'
                )}
              >
                {statusKey}
              </button>
            );
          })}
        </div>
      </Card>

      {usersError && (
        <div className="rounded-base border-2 border-border bg-rose-300 px-4 py-3 text-xs font-bold text-black">
          {usersError}
        </div>
      )}

      {loadingUsers ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-main" />
        </div>
      ) : adminUsers.length === 0 ? (
        <Card className="p-8 text-center text-sm font-bold text-muted-foreground">
          No users match your filter.
        </Card>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {adminUsers.map((u) => {
              const isSelf = u.id === user?.id;
              return (
                <Card key={u.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-foreground">
                        {u.user_id ? `@${u.user_id}` : '(not onboarded)'}
                        {isSelf && (
                          <span className="ml-1.5 text-xs font-medium text-muted-foreground">
                            (You)
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 truncate text-xs font-medium text-muted-foreground">
                        {u.full_name || '—'} · {u.student_id || '—'}
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-muted-foreground">
                        {u.campus || 'No campus'} · <span className="capitalize">{u.role}</span>
                      </p>
                    </div>

                    <span
                      className={cn(
                        'shrink-0 rounded-base border-2 border-border px-2.5 py-0.5 text-[11px] font-bold',
                        u.is_active
                          ? 'bg-emerald-300 text-black'
                          : 'bg-rose-300 text-black'
                      )}
                    >
                      {u.is_active ? 'Active' : 'Suspended'}
                    </span>
                  </div>

                  <div className="mt-3.5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isSelf || togglingUserId === u.id}
                      onClick={() => handleToggleSuspend(u)}
                      className={cn(
                        'min-h-[42px] cursor-pointer rounded-base border-2 border-border px-3 text-xs font-bold shadow-shadow-sm transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none disabled:cursor-not-allowed disabled:opacity-50',
                        u.is_active
                          ? 'bg-[#ffdc58] text-black'
                          : 'bg-emerald-300 text-black'
                      )}
                    >
                      {togglingUserId === u.id
                        ? 'Updating...'
                        : u.is_active
                          ? 'Block User'
                          : 'Unblock User'}
                    </button>

                    <button
                      type="button"
                      disabled
                      title="Delete account coming soon"
                      className="inline-flex min-h-[42px] cursor-not-allowed items-center justify-center gap-1.5 rounded-base border-2 border-border bg-background px-3 text-xs font-bold text-muted-foreground opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Desktop Table */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b-2 border-border bg-background text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-extrabold">User ID</th>
                    <th className="px-4 py-3 font-extrabold">Name</th>
                    <th className="px-4 py-3 font-extrabold">Student ID</th>
                    <th className="px-4 py-3 font-extrabold">Campus</th>
                    <th className="px-4 py-3 font-extrabold">Role</th>
                    <th className="px-4 py-3 font-extrabold">Status</th>
                    <th className="px-4 py-3 text-right font-extrabold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-border/15">
                  {adminUsers.map((u) => {
                    const isSelf = u.id === user?.id;
                    return (
                      <tr key={u.id} className="hover:bg-background/60">
                        <td className="px-4 py-3 font-bold text-foreground">
                          {u.user_id ? `@${u.user_id}` : '—'}
                          {isSelf && (
                            <span className="ml-1.5 text-[11px] font-medium text-muted-foreground">
                              (You)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">
                          {u.full_name || '—'}
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">
                          {u.student_id || '—'}
                        </td>
                        <td className="px-4 py-3 font-medium text-muted-foreground">
                          {u.campus || '—'}
                        </td>
                        <td className="px-4 py-3 font-medium capitalize text-muted-foreground">
                          {u.role}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              'inline-flex rounded-base border-2 border-border px-2 py-0.5 text-[11px] font-bold',
                              u.is_active
                                ? 'bg-emerald-300 text-black'
                                : 'bg-rose-300 text-black'
                            )}
                          >
                            {u.is_active ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              disabled={isSelf || togglingUserId === u.id}
                              onClick={() => handleToggleSuspend(u)}
                              className={cn(
                                'cursor-pointer rounded-base border-2 border-border px-2.5 py-1.5 text-[11px] font-bold shadow-shadow-sm transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none disabled:cursor-not-allowed disabled:opacity-50',
                                u.is_active
                                  ? 'bg-[#ffdc58] text-black'
                                  : 'bg-emerald-300 text-black'
                              )}
                            >
                              {togglingUserId === u.id
                                ? '...'
                                : u.is_active
                                  ? 'Block'
                                  : 'Unblock'}
                            </button>

                            <button
                              type="button"
                              disabled
                              title="Delete account coming soon"
                              className="inline-flex cursor-not-allowed items-center gap-1 rounded-base border-2 border-border bg-background px-2.5 py-1.5 text-[11px] font-bold text-muted-foreground opacity-60"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-5 pb-12">
        {/* Top Back Navigation */}
        <div className="mb-4 flex items-center justify-between">
          {mobileSection ? (
            <Button
              type="button"
              variant="neutral"
              size="sm"
              onClick={() => setMobileSection(null)}
              className="md:hidden"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Profile
            </Button>
          ) : (
            <Button
              type="button"
              variant="neutral"
              size="sm"
              onClick={() => navigate('/home')}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to chaos
            </Button>
          )}

          {mobileSection && (
            <Button
              type="button"
              variant="neutral"
              size="sm"
              onClick={() => navigate('/home')}
              className="hidden md:inline-flex"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to chaos
            </Button>
          )}
        </div>

        {loadingProfile ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-7 w-7 animate-spin text-main" />
          </div>
        ) : profileError ? (
          <Card className="bg-rose-300 p-6 text-center text-sm font-bold text-black">
            {profileError}
          </Card>
        ) : (
          <>
            {/* Profile Header */}
            <div className={cn(mobileSection ? 'hidden md:block' : 'block', 'mb-6 text-center')}>
              <IncognitoAvatar />
              <div className="mt-3 flex items-center justify-center">
                <Button
                  type="button"
                  variant="neutral"
                  size="sm"
                  onClick={handleCopyUserId}
                >
                  <span>@{profile?.user_id || 'anonymous'}</span>
                  {copiedHandle ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                  )}
                </Button>
              </div>
              {copiedHandle && (
                <p className="mt-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  Copied to clipboard
                </p>
              )}
            </div>

            {/* Mobile Menu List */}
            {!mobileSection && (
              <Card className="overflow-hidden md:hidden">
                <button
                  type="button"
                  onClick={() => openSection('general')}
                  className="flex min-h-[56px] w-full cursor-pointer items-center justify-between px-4 py-3.5 text-left transition hover:bg-background"
                >
                  <span className="flex items-center gap-3 text-sm font-bold">
                    <UserIcon className="h-4 w-4 text-main" />
                    General
                  </span>
                  <ChevronRight className="h-4 w-4 text-foreground" />
                </button>

                <div className="h-[2px] bg-border" />

                <button
                  type="button"
                  onClick={() => openSection('settings')}
                  className="flex min-h-[56px] w-full cursor-pointer items-center justify-between px-4 py-3.5 text-left transition hover:bg-background"
                >
                  <span className="flex items-center gap-3 text-sm font-bold">
                    <Settings className="h-4 w-4 text-main" />
                    Control Room
                  </span>
                  <ChevronRight className="h-4 w-4 text-foreground" />
                </button>

                {isAdmin && (
                  <>
                    <div className="h-[2px] bg-border" />
                    <button
                      type="button"
                      onClick={() => openSection('users')}
                      className="flex min-h-[56px] w-full cursor-pointer items-center justify-between px-4 py-3.5 text-left transition hover:bg-background"
                    >
                      <span className="flex items-center gap-3 text-sm font-bold">
                        <Shield className="h-4 w-4 text-main" />
                        Users
                      </span>
                      <ChevronRight className="h-4 w-4 text-foreground" />
                    </button>
                  </>
                )}
              </Card>
            )}

            {/* Mobile Active Sub-view */}
            {mobileSection && (
              <div className="md:hidden">
                {mobileSection === 'general' && renderGeneralSection()}
                {mobileSection === 'settings' && renderSettingsSection()}
                {mobileSection === 'users' && isAdmin && renderUsersSection()}
              </div>
            )}

            {/* Desktop Split Layout */}
            <div className="hidden gap-6 md:grid md:grid-cols-[220px_1fr]">
              <aside>
                <Card className="p-2">
                  <nav className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab('general')}
                      className={cn(
                        'flex w-full cursor-pointer items-center gap-3 rounded-base border-2 px-3 py-2.5 text-sm font-bold transition-all',
                        activeTab === 'general'
                          ? 'border-border bg-main text-main-foreground shadow-shadow-sm'
                          : 'border-transparent text-foreground hover:border-border hover:bg-background'
                      )}
                    >
                      <UserIcon className="h-4 w-4" />
                      General
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      className={cn(
                        'flex w-full cursor-pointer items-center gap-3 rounded-base border-2 px-3 py-2.5 text-sm font-bold transition-all',
                        activeTab === 'settings'
                          ? 'border-border bg-main text-main-foreground shadow-shadow-sm'
                          : 'border-transparent text-foreground hover:border-border hover:bg-background'
                      )}
                    >
                      <Settings className="h-4 w-4" />
                      Control Room
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('users')}
                        className={cn(
                          'flex w-full cursor-pointer items-center gap-3 rounded-base border-2 px-3 py-2.5 text-sm font-bold transition-all',
                          activeTab === 'users'
                            ? 'border-border bg-main text-main-foreground shadow-shadow-sm'
                            : 'border-transparent text-foreground hover:border-border hover:bg-background'
                        )}
                      >
                        <Users className="h-4 w-4" />
                        Users
                      </button>
                    )}
                  </nav>
                </Card>
              </aside>

              <section>
                {activeTab === 'general' && renderGeneralSection()}
                {activeTab === 'settings' && renderSettingsSection()}
                {activeTab === 'users' && isAdmin && renderUsersSection()}
              </section>
            </div>
          </>
        )}
      </main>

      <AnimatePresence>
        {themeToast && (
          <motion.div
            key={themeToast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{
              opacity: [0, 1, 1, 0],
              y: [40, -10, -150, -210],
              scale: [0.96, 1, 1, 0.98],
            }}
            transition={{
              duration: 3.2,
              times: [0, 0.12, 0.82, 1],
              ease: 'linear',
            }}
            className="pointer-events-none fixed bottom-8 left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-base border-2 border-border bg-[#ffdc58] px-6 py-3.5 text-center text-sm font-extrabold text-black shadow-shadow sm:text-base"
          >
            {themeToast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
