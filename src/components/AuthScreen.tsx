import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Mail, Phone, AlertCircle, Lock, UserPlus } from 'lucide-react';
import { UserAccount } from '../types';
import { DynamicBrandIcon } from './DynamicBrandIcon';

interface AuthScreenProps {
  onAuthenticated: (token: string, user: UserAccount, rememberLogin?: boolean) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login');
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp'>('password');

  // Login state
  const [identifier, setIdentifier] = useState('@aarav_films.01');
  const [loginPassword, setLoginPassword] = useState('zestora123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberLogin, setRememberLogin] = useState(true);
  const [loginOtp, setLoginOtp] = useState('');

  // Signup state
  const [userId, setUserId] = useState('@');
  const [userIdCheck, setUserIdCheck] = useState<{
    valid: boolean;
    reason: string | null;
    duplicateCount: number;
    note: string;
  } | null>(null);
  const [gmail, setGmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupOtp, setSignupOtp] = useState('');
  const [useOtpForSignup, setUseOtpForSignup] = useState(false);
  const [appLockPin, setAppLockPin] = useState('1234');

  const [previewOtpBanner, setPreviewOtpBanner] = useState<string | null>(null);
  const [otpTargetInfo, setOtpTargetInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Live @user_id validation with green checkmark
  useEffect(() => {
    if (authTab !== 'signup') return;
    if (!userId || userId === '@') {
      setUserIdCheck({
        valid: false,
        reason: 'Start with @ and include _ (numbers, - and . allowed)',
        duplicateCount: 0,
        note: 'Start with @ and include _',
      });
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/auth/check-userid?userId=${encodeURIComponent(userId)}`);
        if (res.ok) {
          const data = await res.json();
          setUserIdCheck(data);
        }
      } catch {
        const valid = userId.startsWith('@') && userId.includes('_') && /^@[a-zA-Z0-9_.-]+$/.test(userId) && userId.length >= 4;
        setUserIdCheck({
          valid,
          reason: valid ? null : 'Must start with @ and contain _',
          duplicateCount: 0,
          note: valid ? 'Available' : 'Must start with @ and contain _',
        });
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [userId, authTab]);

  const handleSendOtp = async (payload: { gmail?: string; identifier?: string }) => {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send OTP');
      setPreviewOtpBanner(data.previewOtp || null);
      setOtpTargetInfo(data.gmail || null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP');
    } finally {
      setBusy(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier,
          mode: loginMethod,
          password: loginPassword,
          otpCode: loginOtp,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      onAuthenticated(data.token, data.user, rememberLogin);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!userIdCheck?.valid) {
      setError(userIdCheck?.reason || 'Please enter a valid @user_id with _');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          gmail,
          mobile,
          displayName,
          password: signupPassword,
          otpCode: useOtpForSignup ? signupOtp : '',
          appLockPin,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      onAuthenticated(data.token, data.user, true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  const quickDemoLogin = async (demoId: string) => {
    setIdentifier(demoId);
    setLoginPassword('zestora123');
    setLoginMethod('password');
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: demoId, mode: 'password', password: 'zestora123' }),
      });
      const data = await res.json();
      if (res.ok) onAuthenticated(data.token, data.user, rememberLogin);
      else setError(data.error || 'Login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 lg:p-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Desktop Showcase Left Column */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          className="hidden lg:flex lg:col-span-6 flex-col gap-6 pr-4"
        >
          <div className="flex items-center gap-3">
            <DynamicBrandIcon iconId="prism" size={44} />
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight font-display">Enjoy</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Stories · Reels · Videos · Messages
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
              <img
                src="/src/assets/images/reel_neon_dance_1796473872837.jpg"
                alt="Reels"
                referrerPolicy="no-referrer"
                className="w-full h-64 object-cover"
              />
              <div className="p-3">
                <p className="text-xs font-semibold">Reels</p>
              </div>
            </div>
            <div className="rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm mt-6">
              <img
                src="/src/assets/images/feed_mountain_sunrise_1796473872720.jpg"
                alt="Videos"
                referrerPolicy="no-referrer"
                className="w-full h-64 object-cover"
              />
              <div className="p-3">
                <p className="text-xs font-semibold">Stories & Videos</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Instagram-Style Clean Login / Signup Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 280, damping: 24 }}
          className="lg:col-span-6 w-full max-w-md mx-auto"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col items-center gap-2 mb-6">
              <DynamicBrandIcon iconId="prism" size={44} />
              <span className="text-2xl font-extrabold tracking-tight font-display">Enjoy</span>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {previewOtpBanner && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p>OTP: <strong className="font-mono-nums text-sm">{previewOtpBanner}</strong></p>
                  {otpTargetInfo && <p className="text-[10px] opacity-80 truncate">{otpTargetInfo}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (authTab === 'login') setLoginOtp(previewOtpBanner);
                    else setSignupOtp(previewOtpBanner);
                  }}
                  className="px-2.5 py-1 rounded-md bg-emerald-600 text-white font-semibold whitespace-nowrap shrink-0"
                >
                  Fill
                </button>
              </div>
            )}

            {authTab === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="@user_id, email, or mobile number"
                  required
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#0095f6]"
                />

                {loginMethod === 'password' ? (
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Password"
                      required
                      className="w-full h-11 pl-10 pr-10 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#0095f6]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={loginOtp}
                      onChange={(e) => setLoginOtp(e.target.value)}
                      placeholder="6-digit Email OTP"
                      maxLength={6}
                      required
                      className="flex-1 h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono-nums tracking-widest focus:outline-none focus:ring-2 focus:ring-[#0095f6]"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSendOtp({ identifier })}
                      className="h-11 px-4 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      Send OTP
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs pt-0.5">
                  <label className="flex items-center gap-2 text-slate-600 dark:text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberLogin}
                      onChange={(e) => setRememberLogin(e.target.checked)}
                    />
                    <span>Save login info</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginMethod((m) => (m === 'password' ? 'otp' : 'password'));
                      setError(null);
                    }}
                    className="font-semibold text-[#0095f6] hover:underline"
                  >
                    {loginMethod === 'password' ? 'Log in with Email OTP' : 'Use password instead'}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-11 rounded-xl bg-[#0095f6] hover:bg-[#0086dd] text-white font-semibold text-sm flex items-center justify-center transition-colors disabled:opacity-60"
                >
                  {busy ? 'Logging in...' : 'Log in'}
                </button>

                {/* Saved Accounts Quick Switch */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <p className="text-[11px] font-medium text-slate-500 text-center">Quick accounts</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => quickDemoLogin('@aarav_films.01')}
                      className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-left transition-colors"
                    >
                      <img src="/src/assets/images/avatar_creator_one_1796473873366.jpg" alt="Aarav" className="w-8 h-8 rounded-full object-cover" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">Aarav</p>
                        <p className="text-[10px] text-slate-500 truncate font-mono-nums">@aarav_films.01</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => quickDemoLogin('@meera_beats-99')}
                      className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-left transition-colors"
                    >
                      <img src="/src/assets/images/avatar_creator_two_1796473874169.jpg" alt="Meera" className="w-8 h-8 rounded-full object-cover" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">Meera</p>
                        <p className="text-[10px] text-slate-500 truncate font-mono-nums">@meera_beats-99</p>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-center text-xs">
                  <span className="text-slate-500">Don&apos;t have an account? </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('signup');
                      setError(null);
                    }}
                    className="font-bold text-[#0095f6]"
                  >
                    Sign up
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSignupSubmit} className="space-y-3">
                {/* @user_id with green checkmark */}
                <div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={userId}
                      onChange={(e) => {
                        let val = e.target.value;
                        if (!val.startsWith('@')) val = '@' + val.replace(/^@+/, '');
                        setUserId(val);
                      }}
                      placeholder="@user_id (must include _ )"
                      required
                      className="flex-1 h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono-nums focus:outline-none focus:ring-2 focus:ring-[#0095f6]"
                    />
                    {userIdCheck?.valid && (
                      <CheckCircle2 className="w-6 h-6 fill-emerald-500 text-white dark:text-slate-900 shrink-0" />
                    )}
                  </div>
                  <p className={`text-[11px] mt-1 ${userIdCheck?.valid ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-slate-500'}`}>
                    {userIdCheck?.valid ? userIdCheck.note : userIdCheck?.reason || 'Start with @ and include _'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                    <input
                      type="email"
                      value={gmail}
                      onChange={(e) => setGmail(e.target.value)}
                      placeholder="Email"
                      required
                      className="w-full h-11 pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#0095f6]"
                    />
                  </div>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                    <input
                      type="tel"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="Mobile number"
                      required
                      className="w-full h-11 pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#0095f6]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Full name"
                    className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#0095f6]"
                  />
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                    <input
                      type="text"
                      value={appLockPin}
                      onChange={(e) => setAppLockPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="App PIN"
                      maxLength={6}
                      className="w-full h-11 pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono-nums focus:outline-none focus:ring-2 focus:ring-[#0095f6]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Sign up with:</span>
                  <button
                    type="button"
                    onClick={() => setUseOtpForSignup((v) => !v)}
                    className="font-semibold text-[#0095f6]"
                  >
                    {useOtpForSignup ? 'Use Password instead' : 'Verify with Email OTP'}
                  </button>
                </div>

                {!useOtpForSignup ? (
                  <input
                    type="password"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="Password (min 4 characters)"
                    required
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-[#0095f6]"
                  />
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={signupOtp}
                      onChange={(e) => setSignupOtp(e.target.value)}
                      placeholder="6-digit Email OTP"
                      maxLength={6}
                      required
                      className="flex-1 h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono-nums"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendOtp({ gmail })}
                      className="h-11 px-4 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      Get OTP
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-11 rounded-xl bg-[#0095f6] hover:bg-[#0086dd] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{busy ? 'Creating...' : 'Sign up'}</span>
                </button>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-center text-xs">
                  <span className="text-slate-500">Have an account? </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('login');
                      setError(null);
                    }}
                    className="font-bold text-[#0095f6]"
                  >
                    Log in
                  </button>
                </div>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
