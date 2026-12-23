import { useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { SCHOOLS } from '../../data/schools';
import { resetSchoolPassword } from '../../services/cloudSync';
import type { AuthSession } from '../../types';
import { filterSchoolsAlphabetically } from '../../utils/tdsLogic';

interface AdminSchoolsTabProps {
  session: AuthSession;
  passwordStatus: Record<string, boolean>;
  onPasswordReset: (tan: string) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminSchoolsTab({
  session,
  passwordStatus,
  onPasswordReset,
  onNotify,
}: AdminSchoolsTabProps) {
  const [search, setSearch] = useState('');
  const [busyTan, setBusyTan] = useState<string | null>(null);

  const filtered = filterSchoolsAlphabetically(SCHOOLS, search);

  const handleReset = async (tan: string, name: string) => {
    setBusyTan(tan);
    try {
      await resetSchoolPassword(session, tan);
      onPasswordReset(tan);
      onNotify(`Password reset to default TAN (${tan}) for ${name}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Password reset failed.', 'error');
    } finally {
      setBusyTan(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#0f2a52] dark:text-white">
            Schools &amp; Offices Directory ({SCHOOLS.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Sorted alphabetically A–Z · Resetting restores default password (school&apos;s own TAN Number)
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search school or TAN..."
            aria-label="Search schools directory"
            className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 py-2 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
          />
        </div>
      </div>

      {/* Desktop & Tablet Table */}
      <div className="hidden md:block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
        <div className="overflow-auto max-h-[540px] tds-scroll">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-3 px-3 w-12 text-center">#</th>
                <th className="py-3 px-3">School / Office Name</th>
                <th className="py-3 px-3 w-40">TAN / User ID</th>
                <th className="py-3 px-3 w-36">Password Status</th>
                <th className="py-3 px-3 w-32 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No schools match &ldquo;{search}&rdquo;.
                  </td>
                </tr>
              ) : (
                filtered.map((school, idx) => {
                  const isUpdated = Boolean(passwordStatus[school.tan]);
                  return (
                    <tr
                      key={school.tan}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-2.5 px-3 text-center font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-slate-100">
                        {school.name}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs font-semibold text-[#0f2a52] dark:text-amber-300 tabular-nums">
                        {school.tan}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                            isUpdated
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                              : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {isUpdated ? 'Updated' : 'Default (TAN)'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          disabled={busyTan === school.tan}
                          onClick={() => handleReset(school.tan, school.name)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Reset
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Touch-Friendly Stacked School Cards (< md) */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No schools match &ldquo;{search}&rdquo;.
          </div>
        ) : (
          filtered.map((school, idx) => {
            const isUpdated = Boolean(passwordStatus[school.tan]);
            return (
              <div
                key={school.tan}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    #{idx + 1} ·{' '}
                    <span className="font-semibold text-[#0f2a52] dark:text-amber-300">
                      {school.tan}
                    </span>
                  </p>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white break-words">
                    {school.name}
                  </h3>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                      isUpdated
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {isUpdated ? 'Updated' : 'Default (TAN)'}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={busyTan === school.tan}
                  onClick={() => handleReset(school.tan, school.name)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 shrink-0 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
