import { useRef, useState } from 'react';
import { Download, FileUp, Search, X } from 'lucide-react';
import { FY_24Q_LIST, QUARTER_META, SCHOOLS } from '../../data/schools';
import {
  delete24QPdf,
  downloadPdfDocument,
  update24QStatus,
  upload24QPdf,
} from '../../services/cloudSync';
import type { AuthSession, FinancialYear24Q, PdfMeta, QuarterId, QuarterRecord } from '../../types';
import { filterSchoolsAlphabetically } from '../../utils/tdsLogic';

interface Admin24QTabProps {
  session: AuthSession;
  activeFy: FinancialYear24Q;
  activeQuarter: QuarterId;
  onChangeFy: (fy: FinancialYear24Q) => void;
  onChangeQuarter: (q: QuarterId) => void;
  status24Q: Record<string, Record<string, Record<string, QuarterRecord>>>;
  onRecordUpdated: (tan: string, fy: string, quarter: string, rec: QuarterRecord) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function Admin24QTab({
  session,
  activeFy,
  activeQuarter,
  onChangeFy,
  onChangeQuarter,
  status24Q,
  onRecordUpdated,
  onNotify,
}: Admin24QTabProps) {
  const [search, setSearch] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadRef = useRef<{ tan: string } | null>(null);

  const filtered = filterSchoolsAlphabetically(SCHOOLS, search);

  const triggerUpload = (tan: string) => {
    pendingUploadRef.current = { tan };
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (file: File | undefined) => {
    const target = pendingUploadRef.current;
    pendingUploadRef.current = null;
    if (!file || !target) return;

    const key = `${target.tan}-upload`;
    setBusyKey(key);
    try {
      const updated = await upload24QPdf(session, target.tan, activeFy, activeQuarter, file);
      onRecordUpdated(target.tan, activeFy, activeQuarter, updated);
      onNotify(`Uploaded PDF for ${target.tan} (${activeQuarter}) and marked Filed.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'PDF upload failed.', 'error');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteFile = async (tan: string, file: PdfMeta) => {
    setBusyKey(`${tan}-${file.id}`);
    try {
      const updated = await delete24QPdf(session, tan, activeFy, activeQuarter, file.id);
      onRecordUpdated(tan, activeFy, activeQuarter, updated);
      onNotify(`Removed ${file.fileName}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not delete PDF.', 'error');
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleStatus = async (tan: string, nextFiled: boolean) => {
    setBusyKey(`${tan}-status`);
    try {
      const updated = await update24QStatus(session, tan, activeFy, activeQuarter, nextFiled);
      onRecordUpdated(tan, activeFy, activeQuarter, updated);
      onNotify(`${tan} marked ${nextFiled ? 'Filed' : 'Pending'} for ${activeQuarter}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update status.', 'error');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDownload = async (meta: PdfMeta) => {
    try {
      await downloadPdfDocument(session, meta);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Download failed.', 'error');
    }
  };

  const filedCount = SCHOOLS.filter(
    (s) => status24Q[s.tan]?.[activeFy]?.[activeQuarter]?.filed
  ).length;

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => handleFileChange(e.target.files?.[0])}
      />

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#0f2a52] dark:text-white">
            Form 24Q — Quarterly TDS Statement Tracker
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {filedCount} of {SCHOOLS.length} schools filed · {activeFy} · {activeQuarter}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5">
          <label className="sr-only" htmlFor="admin-24q-fy">
            Financial Year
          </label>
          <select
            id="admin-24q-fy"
            value={activeFy}
            onChange={(e) => onChangeFy(e.target.value as FinancialYear24Q)}
            className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-base sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
          >
            {FY_24Q_LIST.map((fy) => (
              <option key={fy} value={fy}>
                {fy}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="admin-24q-quarter">
            Quarter
          </label>
          <select
            id="admin-24q-quarter"
            value={activeQuarter}
            onChange={(e) => onChangeQuarter(e.target.value as QuarterId)}
            className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-base sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
          >
            {QUARTER_META.map((q) => (
              <option key={q.id} value={q.id}>
                {q.id} ({q.period} / {q.dueDate})
              </option>
            ))}
          </select>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search school or TAN..."
              aria-label="Search schools in 24Q tracker"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 py-2 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
            />
          </div>
        </div>
      </div>

      {/* Desktop & Tablet Scrollable Data Table */}
      <div className="hidden md:block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
        <div className="overflow-auto max-h-[540px] tds-scroll">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-3 px-3 w-12 text-center">#</th>
                <th className="py-3 px-3">School / Office Name</th>
                <th className="py-3 px-3 w-36">TAN Number</th>
                <th className="py-3 px-3 w-28">24Q Status</th>
                <th className="py-3 px-3 w-72">PDF Uploads (Max 2)</th>
                <th className="py-3 px-3 w-36 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No schools match &ldquo;{search}&rdquo;.
                  </td>
                </tr>
              ) : (
                filtered.map((school, idx) => {
                  const rec: QuarterRecord = status24Q[school.tan]?.[activeFy]?.[activeQuarter] || {
                    filed: false,
                    files: [],
                  };
                  const canUpload = rec.files.length < 2;
                  const isBusy = busyKey?.startsWith(school.tan) || false;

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
                            rec.filed
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                              : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {rec.filed ? 'Filed' : 'Pending'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-col gap-1.5">
                          {rec.files.map((file) => (
                            <div
                              key={file.id}
                              className="inline-flex items-center gap-1.5 max-w-[260px]"
                            >
                              <button
                                type="button"
                                onClick={() => handleDownload(file)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 text-xs font-medium border border-blue-200 dark:border-blue-800 truncate min-w-0"
                                title={file.fileName}
                              >
                                <Download className="w-3 h-3 shrink-0" />
                                <span className="truncate">{file.fileName}</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDeleteFile(school.tan, file)}
                                aria-label={`Delete ${file.fileName} for ${school.name}`}
                                className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 shrink-0"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          {canUpload && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => triggerUpload(school.tan)}
                              className="inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-lg border border-dashed border-[#153668]/40 dark:border-amber-500/40 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-[#153668] dark:text-amber-300 transition-colors whitespace-nowrap"
                            >
                              <FileUp className="w-3.5 h-3.5" />
                              Upload PDF ({rec.files.length}/2)
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleStatus(school.tan, !rec.filed)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            rec.filed
                              ? 'border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                              : 'bg-[#0f2a52] hover:bg-[#153668] text-white'
                          }`}
                        >
                          {rec.filed ? 'Mark Pending' : 'Mark Filed'}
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
            const rec: QuarterRecord = status24Q[school.tan]?.[activeFy]?.[activeQuarter] || {
              filed: false,
              files: [],
            };
            const canUpload = rec.files.length < 2;
            const isBusy = busyKey?.startsWith(school.tan) || false;

            return (
              <div
                key={school.tan}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      #{idx + 1} ·{' '}
                      <span className="font-semibold text-[#0f2a52] dark:text-amber-300">
                        {school.tan}
                      </span>
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 break-words">
                      {school.name}
                    </h3>
                  </div>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 ${
                      rec.filed
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {rec.filed ? 'Filed' : 'Pending'}
                  </span>
                </div>

                {rec.files.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {rec.files.map((file) => (
                      <div key={file.id} className="flex items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleDownload(file)}
                          className="flex-1 min-w-0 min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-medium border border-blue-200 dark:border-blue-800"
                          title={file.fileName}
                        >
                          <Download className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{file.fileName}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteFile(school.tan, file)}
                          aria-label={`Delete ${file.fileName} for ${school.name}`}
                          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2 pt-1">
                  {canUpload && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => triggerUpload(school.tan)}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-[#153668]/45 dark:border-amber-500/45 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-[#153668] dark:text-amber-300"
                    >
                      <FileUp className="w-4 h-4" />
                      Upload PDF ({rec.files.length}/2)
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleStatus(school.tan, !rec.filed)}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      rec.filed
                        ? 'border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                        : 'bg-[#0f2a52] text-white'
                    }`}
                  >
                    {rec.filed ? 'Mark Pending' : 'Mark Filed'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
