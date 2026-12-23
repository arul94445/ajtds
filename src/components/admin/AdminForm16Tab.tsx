import { useRef, useState } from 'react';
import { Download, FileUp, Search, X } from 'lucide-react';
import { FY_FORM16_LIST, SCHOOLS } from '../../data/schools';
import {
  deleteForm16Pdf,
  downloadPdfDocument,
  updateForm16Status,
  uploadForm16Pdf,
} from '../../services/cloudSync';
import type {
  AuthSession,
  FinancialYearForm16,
  Form16Part,
  Form16Record,
  PdfMeta,
} from '../../types';
import { filterSchoolsAlphabetically } from '../../utils/tdsLogic';

interface AdminForm16TabProps {
  session: AuthSession;
  activeFy: FinancialYearForm16;
  onChangeFy: (fy: FinancialYearForm16) => void;
  statusForm16: Record<string, Record<string, Form16Record>>;
  onRecordUpdated: (tan: string, fy: string, rec: Form16Record) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminForm16Tab({
  session,
  activeFy,
  onChangeFy,
  statusForm16,
  onRecordUpdated,
  onNotify,
}: AdminForm16TabProps) {
  const [search, setSearch] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingRef = useRef<{ tan: string; part: Form16Part } | null>(null);

  const filtered = filterSchoolsAlphabetically(SCHOOLS, search);

  const triggerUpload = (tan: string, part: Form16Part) => {
    pendingRef.current = { tan, part };
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (file: File | undefined) => {
    const target = pendingRef.current;
    pendingRef.current = null;
    if (!file || !target) return;

    const label = target.part === 'partA' ? 'Part A' : 'Part B';
    setBusyKey(`${target.tan}-${target.part}`);
    try {
      const updated = await uploadForm16Pdf(session, target.tan, activeFy, target.part, file);
      onRecordUpdated(target.tan, activeFy, updated);
      onNotify(`Uploaded Form 16 ${label} for ${target.tan} and marked Issued.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'PDF upload failed.', 'error');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDelete = async (tan: string, part: Form16Part, meta: PdfMeta | null) => {
    const label = part === 'partA' ? 'Part A' : 'Part B';
    setBusyKey(`${tan}-${part}`);
    try {
      const updated = await deleteForm16Pdf(session, tan, activeFy, part, meta?.id);
      onRecordUpdated(tan, activeFy, updated);
      onNotify(`Removed Form 16 ${label} for ${tan}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not delete PDF.', 'error');
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleIssued = async (tan: string, nextIssued: boolean) => {
    setBusyKey(`${tan}-status`);
    try {
      const updated = await updateForm16Status(session, tan, activeFy, nextIssued);
      onRecordUpdated(tan, activeFy, updated);
      onNotify(`${tan} Form 16 ${nextIssued ? 'marked Issued' : 'revoked'} (${activeFy}).`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Status update failed.', 'error');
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

  const issuedCount = SCHOOLS.filter((s) => statusForm16[s.tan]?.[activeFy]?.issued).length;

  const renderDesktopSlot = (
    tan: string,
    schoolName: string,
    part: Form16Part,
    meta: PdfMeta | null,
    isBusy: boolean
  ) => {
    const label = part === 'partA' ? 'Part A' : 'Part B';
    return (
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 w-12 shrink-0">
          {label}
        </span>
        {meta ? (
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => handleDownload(meta)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 text-xs font-medium border border-blue-200 dark:border-blue-800 max-w-[190px] min-w-0"
              title={meta.fileName}
            >
              <Download className="w-3 h-3 shrink-0" />
              <span className="truncate">{meta.fileName}</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleDelete(tan, part, meta)}
              aria-label={`Delete Form 16 ${label} for ${schoolName}`}
              className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-50 dark:bg-red-950/60 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => triggerUpload(tan, part)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-dashed border-[#153668]/40 dark:border-amber-500/40 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-[#153668] dark:text-amber-300 transition-colors whitespace-nowrap"
          >
            <FileUp className="w-3.5 h-3.5" />
            Upload {label}
          </button>
        )}
      </div>
    );
  };

  const renderMobileSlot = (
    tan: string,
    schoolName: string,
    part: Form16Part,
    meta: PdfMeta | null,
    isBusy: boolean
  ) => {
    const label = part === 'partA' ? 'Part A' : 'Part B';
    return (
      <div className="space-y-1">
        <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-400">
          {label}
        </span>
        {meta ? (
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => handleDownload(meta)}
              className="flex-1 min-w-0 min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-medium border border-blue-200 dark:border-blue-800"
              title={meta.fileName}
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{meta.fileName}</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleDelete(tan, part, meta)}
              aria-label={`Delete Form 16 ${label} for ${schoolName}`}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => triggerUpload(tan, part)}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-[#153668]/45 dark:border-amber-500/45 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-[#153668] dark:text-amber-300"
          >
            <FileUp className="w-4 h-4" />
            Upload {label}
          </button>
        )}
      </div>
    );
  };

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
            Form 16 — Part A &amp; Part B Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {issuedCount} of {SCHOOLS.length} certificates issued · {activeFy}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5">
          <label className="sr-only" htmlFor="admin-f16-fy">
            Financial Year
          </label>
          <select
            id="admin-f16-fy"
            value={activeFy}
            onChange={(e) => onChangeFy(e.target.value as FinancialYearForm16)}
            className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-base sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
          >
            {FY_FORM16_LIST.map((fy) => (
              <option key={fy} value={fy}>
                {fy}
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
              aria-label="Search schools in Form 16 manager"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 py-2 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
            />
          </div>
        </div>
      </div>

      {/* Desktop & Tablet Scrollable Data Table */}
      <div className="hidden md:block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
        <div className="overflow-auto max-h-[540px] tds-scroll">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-3 px-3 w-12 text-center">#</th>
                <th className="py-3 px-3">School / Office Name</th>
                <th className="py-3 px-3 w-36">TAN Number</th>
                <th className="py-3 px-3 w-32">Form 16 Status</th>
                <th className="py-3 px-3 w-80">Part A &amp; Part B Uploads</th>
                <th className="py-3 px-3 w-32 text-right">Action</th>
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
                  const rec: Form16Record = statusForm16[school.tan]?.[activeFy] || {
                    issued: false,
                    partA: null,
                    partB: null,
                  };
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
                            rec.issued
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {rec.issued ? 'Issued' : 'Not Issued'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-col gap-1.5">
                          {renderDesktopSlot(school.tan, school.name, 'partA', rec.partA, isBusy)}
                          {renderDesktopSlot(school.tan, school.name, 'partB', rec.partB, isBusy)}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleIssued(school.tan, !rec.issued)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            rec.issued
                              ? 'border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50'
                              : 'bg-[#0f2a52] hover:bg-[#153668] text-white'
                          }`}
                        >
                          {rec.issued ? 'Revoke' : 'Mark Issued'}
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
            const rec: Form16Record = statusForm16[school.tan]?.[activeFy] || {
              issued: false,
              partA: null,
              partB: null,
            };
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
                      rec.issued
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {rec.issued ? 'Issued' : 'Not Issued'}
                  </span>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {renderMobileSlot(school.tan, school.name, 'partA', rec.partA, isBusy)}
                  {renderMobileSlot(school.tan, school.name, 'partB', rec.partB, isBusy)}
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleToggleIssued(school.tan, !rec.issued)}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    rec.issued
                      ? 'border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                      : 'bg-[#0f2a52] text-white'
                  }`}
                >
                  {rec.issued ? 'Revoke' : 'Mark Issued'}
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
