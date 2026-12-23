import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Building2,
  Cloud,
  FileCheck2,
  FileSpreadsheet,
  HardDrive,
  HelpCircle,
  KeyRound,
  LogOut,
  PhoneCall,
} from 'lucide-react';
import {
  ADMIN_DISPLAY_NAME,
  HELPLINE_NUMBER,
  SCHOOLS,
} from '../../data/schools';
import { addSupportNote } from '../../services/cloudSync';
import type {
  AnnouncementItem,
  AuthSession,
  FinancialYear24Q,
  FinancialYearForm16,
  Form16Record,
  PortalState,
  QuarterId,
  QuarterRecord,
  SupportNote,
} from '../../types';
import { computeAdminKpis } from '../../utils/tdsLogic';
import { Admin24QTab } from './Admin24QTab';
import { AdminAnnouncementsTab } from './AdminAnnouncementsTab';
import { AdminForm16Tab } from './AdminForm16Tab';
import { AdminSchoolsTab } from './AdminSchoolsTab';

type AdminTab = 'home' | '24q' | 'form16' | 'schools' | 'announcements' | 'help' | 'contact';

const TABS: Array<{ key: AdminTab; label: string }> = [
  { key: 'home', label: 'Home' },
  { key: '24q', label: '24Q' },
  { key: 'form16', label: 'Form 16' },
  { key: 'schools', label: 'Schools' },
  { key: 'announcements', label: 'Announcements' },
  { key: 'help', label: 'Help' },
  { key: 'contact', label: 'Contact Us' },
];

interface AdminDashboardProps {
  session: AuthSession;
  portalState: PortalState;
  onUpdateState: (updater: (prev: PortalState) => PortalState) => void;
  onAnnouncementsUpdated: (items: AnnouncementItem[]) => void;
  onSignOut: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminDashboard({
  session,
  portalState,
  onUpdateState,
  onAnnouncementsUpdated,
  onSignOut,
  onNotify,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('home');
  const [activeFy24Q, setActiveFy24Q] = useState<FinancialYear24Q>('FY 2026–27');
  const [activeQuarter, setActiveQuarter] = useState<QuarterId>('Q1');
  const [activeFyForm16, setActiveFyForm16] = useState<FinancialYearForm16>('FY 2025–26');

  // Support note form
  const [noteSubject, setNoteSubject] = useState('');
  const [noteTan, setNoteTan] = useState('');
  const [noteMessage, setNoteMessage] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const kpis = computeAdminKpis({
    totalSchools: SCHOOLS.length,
    passwordStatus: portalState.passwordStatus,
    status24Q: portalState.status24Q,
    statusForm16: portalState.statusForm16,
    activeFy24Q,
    activeQuarter,
    activeFyForm16,
  });

  const handle24QUpdated = (tan: string, fy: string, quarter: string, rec: QuarterRecord) => {
    onUpdateState((prev) => ({
      ...prev,
      status24Q: {
        ...prev.status24Q,
        [tan]: {
          ...(prev.status24Q[tan] || {}),
          [fy]: {
            ...(prev.status24Q[tan]?.[fy] || {}),
            [quarter]: rec,
          },
        },
      },
    }));
  };

  const handleForm16Updated = (tan: string, fy: string, rec: Form16Record) => {
    onUpdateState((prev) => ({
      ...prev,
      statusForm16: {
        ...prev.statusForm16,
        [tan]: {
          ...(prev.statusForm16[tan] || {}),
          [fy]: rec,
        },
      },
    }));
  };

  const handlePasswordReset = (tan: string) => {
    onUpdateState((prev) => ({
      ...prev,
      passwordStatus: { ...prev.passwordStatus, [tan]: false },
    }));
  };

  const handleNoteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!noteSubject.trim() || !noteMessage.trim()) {
      onNotify('Please enter both subject and message.', 'error');
      return;
    }
    setSavingNote(true);
    try {
      const updatedNotes: SupportNote[] = await addSupportNote(
        session,
        noteSubject.trim(),
        noteMessage.trim(),
        noteTan.trim() || undefined
      );
      onUpdateState((prev) => ({ ...prev, supportNotes: updatedNotes }));
      setNoteSubject('');
      setNoteTan('');
      setNoteMessage('');
      onNotify('Support note logged.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to log note.', 'error');
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0f2a52] to-[#153668] text-white p-5 sm:p-6 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-[#0f2a52] text-[11px] font-extrabold tracking-wider">
                ADMIN
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-white text-[11px] font-semibold">
                TDS Portal
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                  session.mode === 'cloud'
                    ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                    : 'bg-amber-500/20 border border-amber-400/50 text-amber-200'
                }`}
              >
                {session.mode === 'cloud' ? (
                  <Cloud className="w-3 h-3" />
                ) : (
                  <HardDrive className="w-3 h-3" />
                )}
                {session.mode === 'cloud' ? 'Cloud Sync Active' : 'Local Mode'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Welcome, {ADMIN_DISPLAY_NAME}
            </h1>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center justify-center gap-2 self-start sm:self-center min-h-[44px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* 7 Navigation Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800 overflow-x-auto tds-tabs-scroll snap-x scroll-smooth">
        <div role="tablist" aria-label="Admin dashboard tabs" className="flex items-center gap-1 min-w-max">
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={`relative min-h-[44px] px-3.5 sm:px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 snap-start transition-colors ${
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

      {/* Active Tab Content */}
      <div>
        {activeTab === 'home' && (
          <div className="space-y-6">
            {/* 4 KPI Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Total Schools
                </p>
                <p className="text-3xl font-bold font-mono tabular-nums text-[#0f2a52] dark:text-white mt-2">
                  {kpis.totalSchools}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Registered Tamil Nadu offices
                </p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Passwords Updated
                </p>
                <p className="text-3xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-2">
                  {kpis.passwordsUpdated}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  Out of {kpis.totalSchools} accounts
                </p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  24Q Filed (Active Qtr)
                </p>
                <p className="text-3xl font-bold font-mono tabular-nums text-[#153668] dark:text-blue-400 mt-2">
                  {kpis.filed24Q}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {activeFy24Q} · {activeQuarter}
                </p>
              </div>

              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Form 16 Issued
                </p>
                <p className="text-3xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-2">
                  {kpis.issuedForm16}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {activeFyForm16}
                </p>
              </div>
            </div>

            {/* 3 Quick-Jump Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => setActiveTab('24q')}
                className="group text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500 p-5 shadow-sm transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#153668] dark:text-blue-300 flex items-center justify-center">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#0f2a52] dark:text-white">
                    Manage 24Q Returns
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Track Q1–Q4 filings and upload up to 2 PDF statements per school.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-400 group-hover:translate-x-0.5 transition-transform">
                  Open 24Q Tracker <ArrowRight className="w-4 h-4" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('form16')}
                className="group text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500 p-5 shadow-sm transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center">
                    <FileCheck2 className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#0f2a52] dark:text-white">
                    Form 16 Certificates
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Upload Part A &amp; Part B PDFs and manage Issued status by financial year.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-400 group-hover:translate-x-0.5 transition-transform">
                  Open Form 16 Manager <ArrowRight className="w-4 h-4" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('schools')}
                className="group text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500 p-5 shadow-sm transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#0f2a52] dark:text-white">
                    Schools Directory
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Search all 77 offices sorted A–Z and reset default passwords.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-400 group-hover:translate-x-0.5 transition-transform">
                  Open Directory <ArrowRight className="w-4 h-4" />
                </span>
              </button>
            </div>
          </div>
        )}

        {activeTab === '24q' && (
          <Admin24QTab
            session={session}
            activeFy={activeFy24Q}
            activeQuarter={activeQuarter}
            onChangeFy={setActiveFy24Q}
            onChangeQuarter={setActiveQuarter}
            status24Q={portalState.status24Q}
            onRecordUpdated={handle24QUpdated}
            onNotify={onNotify}
          />
        )}

        {activeTab === 'form16' && (
          <AdminForm16Tab
            session={session}
            activeFy={activeFyForm16}
            onChangeFy={setActiveFyForm16}
            statusForm16={portalState.statusForm16}
            onRecordUpdated={handleForm16Updated}
            onNotify={onNotify}
          />
        )}

        {activeTab === 'schools' && (
          <AdminSchoolsTab
            session={session}
            passwordStatus={portalState.passwordStatus}
            onPasswordReset={handlePasswordReset}
            onNotify={onNotify}
          />
        )}

        {activeTab === 'announcements' && (
          <AdminAnnouncementsTab
            session={session}
            announcements={portalState.announcements}
            onAnnouncementsUpdated={(items) => {
              onUpdateState((prev) => ({ ...prev, announcements: items }));
              onAnnouncementsUpdated(items);
            }}
            onNotify={onNotify}
          />
        )}

        {activeTab === 'help' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2.5 text-[#0f2a52] dark:text-amber-300">
                <HelpCircle className="w-5 h-5" />
                <h2 className="text-base font-bold">24Q &amp; Form 16 Tracking</h2>
              </div>
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside leading-relaxed">
                <li>Select the Financial Year and Quarter before updating statuses or files.</li>
                <li>Uploading a 24Q PDF automatically marks the school as <strong>Filed</strong>.</li>
                <li>Uploading Form 16 Part A or Part B automatically marks the certificate as <strong>Issued</strong>.</li>
                <li>Click the red <strong>×</strong> next to any PDF pill to delete and replace it.</li>
              </ul>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2.5 text-[#0f2a52] dark:text-amber-300">
                <KeyRound className="w-5 h-5" />
                <h2 className="text-base font-bold">School Password Management</h2>
              </div>
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside leading-relaxed">
                <li>Schools sign in using their 10-character TAN Number (case-insensitive).</li>
                <li>Accounts with status <strong>Default (TAN)</strong> use their own TAN as initial password and must change it on next login.</li>
                <li>Use the <strong>Reset</strong> button in the Schools tab if an office forgets its password.</li>
                <li>All PDFs are stored as independent byte copies for reliable cross-session access.</li>
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'contact' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 text-[#0f2a52] dark:text-amber-300">
                <PhoneCall className="w-5 h-5" />
                <h2 className="text-base font-bold">Support Desk</h2>
              </div>
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 p-4 space-y-1">
                <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                  Toll-Free Helpline
                </p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#0f2a52] dark:text-white">
                  {HELPLINE_NUMBER}
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  Admin: <span className="font-semibold">{ADMIN_DISPLAY_NAME}</span>
                </p>
              </div>

              {portalState.supportNotes.length > 0 && (
                <div className="space-y-2 pt-2">
                  <h3 className="text-xs font-bold text-slate-600 dark:text-slate-400">
                    Recent Logged Notes ({portalState.supportNotes.length})
                  </h3>
                  <ul className="space-y-2 max-h-48 overflow-y-auto tds-scroll">
                    {portalState.supportNotes.slice(0, 6).map((note) => (
                      <li
                        key={note.id}
                        className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 font-semibold text-slate-900 dark:text-white">
                          <span>{note.subject}</span>
                          {note.schoolTan && (
                            <span className="font-mono text-[#153668] dark:text-amber-300">
                              {note.schoolTan}
                            </span>
                          )}
                        </div>
                        <p className="text-slate-600 dark:text-slate-300 mt-1 break-words">{note.message}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <form
              onSubmit={handleNoteSubmit}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4"
            >
              <h2 className="text-base font-bold text-[#0f2a52] dark:text-white">
                Log a Support Note
              </h2>
              <div className="space-y-1.5">
                <label htmlFor="note-subject" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Subject <span className="text-red-600">*</span>
                </label>
                <input
                  id="note-subject"
                  type="text"
                  value={noteSubject}
                  onChange={(e) => setNoteSubject(e.target.value)}
                  placeholder="e.g. Password reset requested"
                  required
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="note-tan" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  School TAN (optional)
                </label>
                <input
                  id="note-tan"
                  type="text"
                  value={noteTan}
                  onChange={(e) => setNoteTan(e.target.value)}
                  placeholder="e.g. CHEC02016R"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-base sm:text-sm font-mono uppercase text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="note-message" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Message <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="note-message"
                  rows={4}
                  value={noteMessage}
                  onChange={(e) => setNoteMessage(e.target.value)}
                  placeholder="Record follow-up details or school request..."
                  required
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
                />
              </div>

              <button
                type="submit"
                disabled={savingNote}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0f2a52] hover:bg-[#153668] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {savingNote ? 'Saving Note...' : 'Save Support Note'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
