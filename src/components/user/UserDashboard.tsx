import { useState } from 'react';
import {
  Download,
  Folder,
  HelpCircle,
  KeyRound,
  LogOut,
  PhoneCall,
} from 'lucide-react';
import {
  FY_24Q_LIST,
  FY_FORM16_USER_CARDS,
  HELPLINE_NUMBER,
  QUARTER_META,
} from '../../data/schools';
import { downloadPdfDocument } from '../../services/cloudSync';
import type {
  AuthSession,
  FinancialYear24Q,
  PdfMeta,
  UserPortalData,
} from '../../types';

type UserTab = 'home' | 'q4' | 'form16' | 'help';

const USER_TABS: Array<{ key: UserTab; label: string }> = [
  { key: 'home', label: 'Home' },
  { key: 'q4', label: 'Q4' },
  { key: 'form16', label: 'Form 16' },
  { key: 'help', label: 'Help' },
];

interface UserDashboardProps {
  session: AuthSession;
  data: UserPortalData;
  onRequestChangePassword: () => void;
  onSignOut: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function UserDashboard({
  session,
  data,
  onRequestChangePassword,
  onSignOut,
  onNotify,
}: UserDashboardProps) {
  const [activeTab, setActiveTab] = useState<UserTab>('home');
  const [activeFy24Q, setActiveFy24Q] = useState<FinancialYear24Q>('FY 2026–27');

  const handleDownload = async (meta: PdfMeta) => {
    try {
      await downloadPdfDocument(session, meta);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to download PDF.', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0f2a52] to-[#153668] text-white p-5 sm:p-6 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-[#0f2a52] text-[11px] font-extrabold tracking-wider">
                USER
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-white text-[11px] font-semibold">
                TDS Portal
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Welcome, {data.school.name}
            </h1>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onRequestChangePassword}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0f2a52] text-sm font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <KeyRound className="w-4 h-4" />
              Change Password
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* 4 Tabs: Home, Q4, Form 16, Help */}
      <div className="border-b border-slate-200 dark:border-slate-800 overflow-x-auto tds-tabs-scroll snap-x scroll-smooth">
        <div role="tablist" aria-label="User dashboard tabs" className="flex items-center gap-1 min-w-max">
          {USER_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={`relative min-h-[44px] px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 snap-start transition-colors ${
                  active
                    ? 'text-[#0f2a52] dark:text-amber-300'
                    : 'text-slate-600 dark:text-slate-400 hover:text-[#0f2a52] dark:hover:text-white'
                }`}
              >
                {tab.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-2 right-2 h-[3px] rounded-t bg-[#d97706]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Strictly Read-Only Tab Content (no upload or delete controls) */}
      <div>
        {activeTab === 'home' && (
          <div className="space-y-5">
            {/* 3 Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Account Role
                </p>
                <p className="text-2xl font-bold text-[#0f2a52] dark:text-white mt-2">
                  User
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Read-only certificate access
                </p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  TAN / User ID
                </p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#153668] dark:text-amber-300 mt-2">
                  {data.school.tan}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Registered School / Office
                </p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Session Status
                </p>
                <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-2">
                  Active
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Signed in securely
                </p>
              </div>
            </div>

            {/* Warm Amber Helpline Bar */}
            <div className="rounded-2xl bg-[#fffbeb] dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0f2a52] dark:text-amber-100">
                    TDS Portal Helpline
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Call for TAN login assistance, Form 24Q queries, or Form 16 downloads.
                  </p>
                </div>
              </div>
              <span className="text-xl font-bold font-mono tabular-nums text-[#0f2a52] dark:text-amber-300 whitespace-nowrap">
                {HELPLINE_NUMBER}
              </span>
            </div>
          </div>
        )}

        {activeTab === 'q4' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#0f2a52] dark:text-white">
                  Quarterly TDS Return Status (Q1 – Q4)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Download filed quarterly 24Q documents for your school or office.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="user-q4-fy" className="text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                  Financial Year
                </label>
                <select
                  id="user-q4-fy"
                  value={activeFy24Q}
                  onChange={(e) => setActiveFy24Q(e.target.value as FinancialYear24Q)}
                  className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-base sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
                >
                  {FY_24Q_LIST.map((fy) => (
                    <option key={fy} value={fy}>
                      {fy}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 4 Quarter Cards matching Form 16 Card Style: 1 col mobile / 2 col tablet / 4 col desktop */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-5">
              {QUARTER_META.map((q) => {
                const rec = data.status24Q[activeFy24Q]?.[q.id] || {
                  filed: false,
                  files: [],
                };
                const file1 = rec.files?.[0] || null;
                const file2 = rec.files?.[1] || null;
                const isFiled = Boolean(rec.filed);

                return (
                  <div
                    key={q.id}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 lg:p-5 shadow-sm flex flex-col gap-4 min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center shrink-0">
                          <Folder className="w-5 h-5 text-amber-600 dark:text-amber-400 fill-amber-400/40" />
                        </div>
                        <h3 className="text-[15px] font-bold text-[#0f2a52] dark:text-white leading-tight truncate">
                          {q.id} — {q.period}
                        </h3>
                      </div>

                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 ${
                          isFiled
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {isFiled ? 'Filed' : 'Pending'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        Last Date:{' '}
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {q.dueDate}
                        </span>
                      </span>
                      <span>
                        TAN:{' '}
                        <span className="font-mono font-semibold text-[#0f2a52] dark:text-amber-300">
                          {data.school.tan}
                        </span>
                      </span>
                    </div>

                    {/* Clean Vertical Tree View for File 1 & File 2 */}
                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          aria-hidden="true"
                          className="font-mono text-slate-400 dark:text-slate-500 shrink-0 select-none"
                        >
                          ├─
                        </span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                          File 1:
                        </span>
                        {file1 ? (
                          <button
                            type="button"
                            onClick={() => handleDownload(file1)}
                            className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-[30px] px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-medium border border-blue-200 dark:border-blue-800 min-w-0 max-w-full overflow-hidden"
                            title={`Download ${file1.fileName}`}
                          >
                            <Download className="w-3 h-3 shrink-0" />
                            <span className="truncate">{file1.fileName}</span>
                          </button>
                        ) : (
                          <span className="italic text-slate-500 dark:text-slate-400">
                            Not Uploaded
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          aria-hidden="true"
                          className="font-mono text-slate-400 dark:text-slate-500 shrink-0 select-none"
                        >
                          └─
                        </span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                          File 2:
                        </span>
                        {file2 ? (
                          <button
                            type="button"
                            onClick={() => handleDownload(file2)}
                            className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-[30px] px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-medium border border-blue-200 dark:border-blue-800 min-w-0 max-w-full overflow-hidden"
                            title={`Download ${file2.fileName}`}
                          >
                            <Download className="w-3 h-3 shrink-0" />
                            <span className="truncate">{file2.fileName}</span>
                          </button>
                        ) : (
                          <span className="italic text-slate-500 dark:text-slate-400">
                            Not Uploaded
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'form16' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#0f2a52] dark:text-white">
                Form 16 — Part A &amp; Part B
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Download issued TDS certificates for your school or office.
              </p>
            </div>

            {/* Financial Year Cards: 1 col mobile / 2 col tablet / 3 col desktop */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
              {FY_FORM16_USER_CARDS.map((fy) => {
                const rec = data.statusForm16[fy] || {
                  issued: false,
                  partA: null,
                  partB: null,
                };
                const isAvailable = Boolean(rec.issued);

                return (
                  <div
                    key={fy}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-sm flex flex-col gap-4 min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center shrink-0">
                          <Folder className="w-5 h-5 text-amber-600 dark:text-amber-400 fill-amber-400/40" />
                        </div>
                        <h3 className="text-base font-bold text-[#0f2a52] dark:text-white truncate">
                          {fy}
                        </h3>
                      </div>

                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 ${
                          isAvailable
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {isAvailable ? 'Available' : 'Pending'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      TAN:{' '}
                      <span className="font-mono font-semibold text-[#0f2a52] dark:text-amber-300">
                        {data.school.tan}
                      </span>
                    </div>

                    {/* Clean Vertical Tree View for Part A & Part B */}
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          aria-hidden="true"
                          className="font-mono text-slate-400 dark:text-slate-500 shrink-0 select-none"
                        >
                          ├─
                        </span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                          Part A:
                        </span>
                        {rec.partA ? (
                          <button
                            type="button"
                            onClick={() => handleDownload(rec.partA!)}
                            className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-[30px] px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-medium border border-blue-200 dark:border-blue-800 min-w-0 max-w-full overflow-hidden"
                            title={`Download ${rec.partA.fileName}`}
                          >
                            <Download className="w-3 h-3 shrink-0" />
                            <span className="truncate">{rec.partA.fileName}</span>
                          </button>
                        ) : (
                          <span className="italic text-slate-500 dark:text-slate-400">
                            Not Uploaded
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          aria-hidden="true"
                          className="font-mono text-slate-400 dark:text-slate-500 shrink-0 select-none"
                        >
                          └─
                        </span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                          Part B:
                        </span>
                        {rec.partB ? (
                          <button
                            type="button"
                            onClick={() => handleDownload(rec.partB!)}
                            className="inline-flex items-center gap-1.5 min-h-[38px] sm:min-h-[30px] px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-medium border border-blue-200 dark:border-blue-800 min-w-0 max-w-full overflow-hidden"
                            title={`Download ${rec.partB.fileName}`}
                          >
                            <Download className="w-3 h-3 shrink-0" />
                            <span className="truncate">{rec.partB.fileName}</span>
                          </button>
                        ) : (
                          <span className="italic text-slate-500 dark:text-slate-400">
                            Not Uploaded
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'help' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2.5 text-[#0f2a52] dark:text-amber-300">
                <HelpCircle className="w-5 h-5" />
                <h2 className="text-base font-bold">TAN Login &amp; Password Help</h2>
              </div>
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside leading-relaxed">
                <li>Use your 10-character TAN Number as your User ID (case-insensitive).</li>
                <li>Click the amber <strong>Change Password</strong> button anytime to update your password.</li>
                <li>Form 24Q and Form 16 PDFs are read-only for school accounts.</li>
              </ul>
            </div>

            <div className="rounded-2xl bg-[#fffbeb] dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2.5 text-[#0f2a52] dark:text-amber-200">
                <PhoneCall className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                <h2 className="text-base font-bold">TDS Support Helpline</h2>
              </div>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0f2a52] dark:text-white">
                {HELPLINE_NUMBER}
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                Contact the administrator for password resets or if an issued PDF document needs correction.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
