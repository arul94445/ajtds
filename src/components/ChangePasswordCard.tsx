import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, LogOut } from 'lucide-react';
import { changeUserPassword } from '../services/cloudSync';
import type { AuthSession } from '../types';

interface ChangePasswordCardProps {
  session: AuthSession;
  mandatory?: boolean;
  onSuccess: (freshToken?: string) => void;
  onCancel?: () => void;
  onSignOut?: () => void;
}

export function ChangePasswordCard({
  session,
  mandatory = false,
  onSuccess,
  onCancel,
  onSignOut,
}: ChangePasswordCardProps) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const freshToken = await changeUserPassword(session, newPassword, confirmPassword);
      onSuccess(freshToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden">
        <div className="bg-gradient-to-r from-[#0f2a52] to-[#153668] px-6 py-4 flex items-center gap-2.5 text-white">
          <KeyRound className="w-5 h-5 text-amber-400 shrink-0" />
          <h1 className="text-lg font-bold tracking-tight">Change Your Password</h1>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4" noValidate>
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 px-4 py-3 text-sm">
            <p className="font-semibold text-[#0f2a52] dark:text-amber-100">
              {session.schoolName || 'Registered School / Office'}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              TAN Number:{' '}
              <span className="font-mono font-bold text-[#0f2a52] dark:text-amber-300">
                {session.userId}
              </span>
            </p>
            {mandatory && (
              <p className="text-xs text-amber-800 dark:text-amber-200 mt-2">
                For security, please set a new password (minimum 6 characters, different from your
                TAN) before entering the dashboard.
              </p>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-sm text-red-700 dark:text-red-300 font-medium"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="chg-new-password"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              New Password <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <input
                id="chg-new-password"
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value.replace(/\s+/g, ''))}
                placeholder="Minimum 6 characters"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-3.5 pr-12 py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
              />
              <button
                type="button"
                onClick={() => setShowNew((s) => !s)}
                aria-label={showNew ? 'Hide new password' : 'Show new password'}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="chg-confirm-password"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Confirm Password <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <input
                id="chg-confirm-password"
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value.replace(/\s+/g, ''))}
                placeholder="Re-enter new password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-3.5 pr-12 py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((s) => !s)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#0f2a52] hover:bg-[#153668] disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            {saving ? 'Updating Password...' : 'Update Password'}
          </button>

          <div className="flex items-center justify-center gap-3 pt-1">
            {!mandatory && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              >
                Cancel
              </button>
            )}
            {mandatory && onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
