import { BookOpen, HelpCircle, KeyRound, Megaphone, PhoneCall } from 'lucide-react';
import { ADMIN_DISPLAY_NAME, HELPLINE_NUMBER } from '../data/schools';
import type { AnnouncementItem } from '../types';
import { Modal } from './Modal';

export type InfoModalType = 'contact' | 'help' | 'manual' | 'forgot' | 'announcements' | null;

interface InfoModalsProps {
  activeModal: InfoModalType;
  onClose: () => void;
  announcements: AnnouncementItem[];
}

export function InfoModals({ activeModal, onClose, announcements }: InfoModalsProps) {
  return (
    <>
      <Modal open={activeModal === 'contact'} onClose={onClose} title="Contact Support Desk">
        <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60">
            <PhoneCall className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#0f2a52] dark:text-amber-100">
                Toll-Free TDS Helpline
              </p>
              <p className="text-lg font-bold font-mono tabular-nums text-amber-700 dark:text-amber-300 mt-1">
                {HELPLINE_NUMBER}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Support Desk Administrator: {ADMIN_DISPLAY_NAME}
              </p>
            </div>
          </div>
          <div className="space-y-2 leading-relaxed">
            <p>
              Contact the helpline for TAN login verification, Form 24Q quarterly filing queries,
              Form 16 (Part A &amp; Part B) certificate corrections, or password reset requests.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Office Hours: Monday to Saturday, 9:30 AM – 6:00 PM IST.
            </p>
          </div>
        </div>
      </Modal>

      <Modal open={activeModal === 'help'} onClose={onClose} title="Help & Support Guide">
        <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
          <div className="flex items-start gap-3">
            <HelpCircle className="w-5 h-5 text-[#153668] dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">Signing In</h3>
              <p className="mt-1">
                Choose <strong>User</strong> for school or educational office accounts and enter
                your 10-character TAN Number (case-insensitive). Administrators should select{' '}
                <strong>Admin</strong>.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <KeyRound className="w-5 h-5 text-[#153668] dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                First-Time Password Setup
              </h3>
              <p className="mt-1">
                First-time school users are prompted to create a new password (minimum 6 characters)
                before accessing Form 24Q and Form 16 records.
              </p>
            </div>
          </div>
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            Need immediate help? Call{' '}
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              {HELPLINE_NUMBER}
            </span>
            .
          </div>
        </div>
      </Modal>

      <Modal
        open={activeModal === 'manual'}
        onClose={onClose}
        title="User Manual — TDS Portal"
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
          <div className="flex items-center gap-2 text-[#0f2a52] dark:text-amber-300 font-semibold">
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Quick Reference Workflow</span>
          </div>
          <ol className="list-decimal list-inside space-y-2.5 leading-relaxed">
            <li>
              <strong>Select User Type</strong>: Pick <em>User</em> for schools/offices or{' '}
              <em>Admin</em> for central TDS management.
            </li>
            <li>
              <strong>Enter Credentials &amp; CAPTCHA</strong>: Spaces accidentally inserted by
              mobile keyboards are automatically trimmed. Complete the 6-character image check.
            </li>
            <li>
              <strong>Change Default Password</strong>: School accounts using the initial password
              must set a personal password before opening the dashboard.
            </li>
            <li>
              <strong>View Form 24Q Status (Q1–Q4)</strong>: Check quarterly filing deadlines and
              download attached PDF statements under the <strong>Q4</strong> tab.
            </li>
            <li>
              <strong>Download Form 16 (Part A &amp; Part B)</strong>: Open the{' '}
              <strong>Form 16</strong> tab to download issued certificates for FY 2024–25, FY
              2025–26, and FY 2026–27.
            </li>
          </ol>
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Covers 77 Tamil Nadu schools &amp; offices</span>
            <span className="font-mono font-semibold text-[#0f2a52] dark:text-amber-300">
              {HELPLINE_NUMBER}
            </span>
          </div>
        </div>
      </Modal>

      <Modal open={activeModal === 'forgot'} onClose={onClose} title="Forgot Password?">
        <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
          <p className="leading-relaxed">
            School and office passwords can be reset back to the default TAN Number password by the
            portal administrator. Please keep your 10-character <strong>TAN Number</strong> ready
            when calling the support desk.
          </p>
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-amber-900 dark:text-amber-200">
                Support Desk ({ADMIN_DISPLAY_NAME})
              </p>
              <p className="text-lg font-bold font-mono tabular-nums text-[#0f2a52] dark:text-white mt-0.5">
                {HELPLINE_NUMBER}
              </p>
            </div>
            <PhoneCall className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0" />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Once reset, you will be asked to create a new password the next time you sign in.
          </p>
        </div>
      </Modal>

      <Modal
        open={activeModal === 'announcements'}
        onClose={onClose}
        title={`All Announcements (${announcements.length})`}
        maxWidthClass="max-w-xl"
      >
        {announcements.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 italic py-4 text-center">
            No announcements are currently published.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {announcements.map((item, idx) => (
              <li key={item.id} className="py-3.5 flex items-start gap-3">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 text-xs font-bold font-mono tabular-nums shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                      {item.text}
                    </span>
                    {item.badge && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200">
                        <Megaphone className="w-3 h-3" />
                        {item.badge}
                      </span>
                    )}
                  </div>
                  {item.label && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {item.label}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </>
  );
}
