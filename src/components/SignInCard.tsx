import { useState, type FormEvent } from 'react';
import { ChevronDown, Eye, EyeOff, RefreshCw, Shield } from 'lucide-react';
import { HELPLINE_NUMBER } from '../data/schools';
import type { AuthSession, UserRole } from '../types';
import { loginPortal } from '../services/cloudSync';
import { generateCaptchaCode, stripWhitespace, verifyCaptcha } from '../utils/tdsLogic';
import { CaptchaCanvas } from './CaptchaCanvas';

interface SignInCardProps {
  onSuccess: (session: AuthSession) => void;
  onForgotPassword: () => void;
}

export function SignInCard({ onSuccess, onForgotPassword }: SignInCardProps) {
  const [role, setRole] = useState<UserRole>('user');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [captchaCode, setCaptchaCode] = useState(() => generateCaptchaCode(6));
  const [captchaInput, setCaptchaInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const refreshCaptcha = () => {
    setCaptchaCode(generateCaptchaCode(6));
    setCaptchaInput('');
  };

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanedId = stripWhitespace(userId);
    const cleanedPwd = password.trim();

    if (!cleanedId) {
      setError(role === 'user' ? 'Please enter your TAN Number.' : 'Please enter your User ID.');
      return;
    }
    if (!cleanedPwd) {
      setError('Please enter your password.');
      return;
    }
    if (!verifyCaptcha(captchaCode, captchaInput)) {
      setError('CAPTCHA verification failed. Please enter the 6 characters shown.');
      refreshCaptcha();
      return;
    }

    setSubmitting(true);
    try {
      const session = await loginPortal(role, cleanedId, cleanedPwd);
      onSuccess(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed. Please check your details.');
      refreshCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden">
        {/* Navy gradient header */}
        <div className="bg-gradient-to-r from-[#0f2a52] to-[#153668] px-5 sm:px-6 py-3 sm:py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-amber-400 shrink-0" />
            <h1 className="text-lg font-bold tracking-tight">Portal Sign In</h1>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-bold tracking-wide">
            TDS
          </span>
        </div>

        {/* Single active tab bar reading LOGIN */}
        <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 flex">
          <div className="relative px-5 sm:px-6 py-2 sm:py-3 text-xs font-bold tracking-wider text-[#0f2a52] dark:text-amber-300">
            LOGIN
            <span
              aria-hidden="true"
              className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#0f2a52] dark:bg-amber-400"
            />
          </div>
        </div>

        {/* Sign In Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-3 sm:space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-sm text-red-700 dark:text-red-300 font-medium"
            >
              {error}
            </div>
          )}

          {/* User Type */}
          <div className="space-y-1 sm:space-y-1.5">
            <label
              htmlFor="signin-user-type"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              User Type <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <select
                id="signin-user-type"
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                className="w-full min-h-[44px] appearance-none rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-3.5 pr-10 py-2 sm:py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
              >
                <option value="admin">Admin</option>
                <option value="user">User</option>
              </select>
              <ChevronDown
                aria-hidden="true"
                className="w-4 h-4 text-slate-500 dark:text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
              />
            </div>
          </div>

          {/* User ID */}
          <div className="space-y-1 sm:space-y-1.5">
            <label
              htmlFor="signin-user-id"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              User ID <span className="text-red-600">*</span>
            </label>
            <input
              id="signin-user-id"
              type="text"
              value={userId}
              onChange={(e) => setUserId(stripWhitespace(e.target.value))}
              placeholder={role === 'user' ? 'Enter TAN Number' : 'Enter User ID'}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="off"
              required
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 sm:py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
            />
          </div>

          {/* Password */}
          <div className="space-y-1 sm:space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="signin-password"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Password <span className="text-red-600">*</span>
              </label>
              <button
                type="button"
                data-link="true"
                onClick={onForgotPassword}
                className="text-xs font-semibold text-[#153668] dark:text-amber-400 hover:underline focus-visible:outline-2 focus-visible:outline-amber-500 rounded"
              >
                Forgot Password?
              </button>
            </div>
            <div className="relative">
              <input
                id="signin-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(stripWhitespace(e.target.value))}
                placeholder="Enter password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="current-password"
                required
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-3.5 pr-12 py-2 sm:py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* CAPTCHA */}
          <div className="space-y-1.5 sm:space-y-2">
            <label
              htmlFor="signin-captcha"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Text Verification (CAPTCHA) <span className="text-red-600">*</span>
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              <CaptchaCanvas code={captchaCode} />
              <button
                type="button"
                onClick={refreshCaptcha}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 sm:py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-[#0f2a52] dark:text-amber-200 transition-colors shrink-0 whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </button>
            </div>
            <input
              id="signin-captcha"
              type="text"
              value={captchaInput}
              onChange={(e) => setCaptchaInput(stripWhitespace(e.target.value))}
              placeholder="Enter 6-character code"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="off"
              maxLength={8}
              required
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 sm:py-2.5 text-base sm:text-sm font-mono tracking-wider text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
            />
          </div>

          {/* Primary Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#0f2a52] hover:bg-[#153668] disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {/* Card Footer */}
        <div className="px-5 sm:px-6 py-2.5 sm:py-3 bg-slate-50 dark:bg-slate-950/50 border-t border-slate-200 dark:border-slate-800 text-center text-xs font-medium text-slate-600 dark:text-slate-300">
          Login Queries (Toll Free):{' '}
          <span className="font-mono font-bold tabular-nums text-[#0f2a52] dark:text-amber-300">
            {HELPLINE_NUMBER}
          </span>
        </div>
      </div>
    </div>
  );
}
