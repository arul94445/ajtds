import { useState, type FormEvent } from 'react';
import { Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { mutateAnnouncements } from '../../services/cloudSync';
import type { AnnouncementItem, AuthSession } from '../../types';

interface AdminAnnouncementsTabProps {
  session: AuthSession;
  announcements: AnnouncementItem[];
  onAnnouncementsUpdated: (items: AnnouncementItem[]) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminAnnouncementsTab({
  session,
  announcements,
  onAnnouncementsUpdated,
  onNotify,
}: AdminAnnouncementsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [badge, setBadge] = useState('');
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);

  const clearForm = () => {
    setEditingId(null);
    setText('');
    setBadge('');
    setLabel('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      onNotify('Announcement text is required.', 'error');
      return;
    }
    setBusy(true);
    try {
      const updated = await mutateAnnouncements(session, {
        action: 'save',
        id: editingId || undefined,
        text: text.trim(),
        badge: badge.trim() || undefined,
        label: label.trim() || undefined,
      });
      onAnnouncementsUpdated(updated);
      onNotify(editingId ? 'Announcement updated.' : 'Announcement added.');
      clearForm();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save announcement.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusy(true);
    try {
      const updated = await mutateAnnouncements(session, { action: 'delete', id });
      onAnnouncementsUpdated(updated);
      if (editingId === id) clearForm();
      onNotify('Announcement removed.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete announcement.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleResetDefaults = async () => {
    setBusy(true);
    try {
      const updated = await mutateAnnouncements(session, { action: 'reset' });
      onAnnouncementsUpdated(updated);
      clearForm();
      onNotify('Default announcements restored.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Reset failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (item: AnnouncementItem) => {
    setEditingId(item.id);
    setText(item.text);
    setBadge(item.badge || '');
    setLabel(item.label || '');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0f2a52] dark:text-white">
            Manage Live Announcements
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Changes sync immediately to the top ticker and View All modal.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={handleResetDefaults}
          className="inline-flex items-center justify-center gap-1.5 self-start sm:self-auto min-h-[44px] px-4 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-xs font-semibold text-amber-900 dark:text-amber-200 transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Defaults
        </button>
      </div>

      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6 space-y-1.5">
            <label htmlFor="ann-text" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Announcement Text <span className="text-red-600">*</span>
            </label>
            <input
              id="ann-text"
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. Available Form 16 Fy 2026-27"
              required
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
            />
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <label htmlFor="ann-badge" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Badge Tag (optional)
            </label>
            <input
              id="ann-badge"
              type="text"
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              placeholder="e.g. Form 16"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
            />
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <label htmlFor="ann-label" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Date / Label (optional)
            </label>
            <input
              id="ann-label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. July 2026"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#153668] dark:focus:ring-amber-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#0f2a52] hover:bg-[#153668] text-white text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            {editingId ? 'Save Changes' : 'Add Announcement'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={clearForm}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      {/* Desktop & Tablet Table */}
      <div className="hidden md:block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead className="bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-3 px-4 w-12 text-center">#</th>
                <th className="py-3 px-4">Announcement Text</th>
                <th className="py-3 px-4 w-32">Badge</th>
                <th className="py-3 px-4 w-36">Date / Label</th>
                <th className="py-3 px-4 w-32 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {announcements.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500 dark:text-slate-400">
                    No announcements added yet.
                  </td>
                </tr>
              ) : (
                announcements.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 text-center font-mono text-xs tabular-nums text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                      {item.text}
                    </td>
                    <td className="py-3 px-4">
                      {item.badge ? (
                        <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                          {item.badge}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                      {item.label || '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          aria-label={`Edit announcement ${item.text}`}
                          className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(item.id)}
                          aria-label={`Delete announcement ${item.text}`}
                          className="w-8 h-8 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 flex items-center justify-center text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Touch-Friendly Stacked Announcement Cards (< md) */}
      <div className="md:hidden space-y-3">
        {announcements.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No announcements added yet.
          </div>
        ) : (
          announcements.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3"
            >
              <div className="flex items-start gap-2.5">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 text-xs font-bold font-mono tabular-nums shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white break-words">
                    {item.text}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {item.badge && (
                      <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                        {item.badge}
                      </span>
                    )}
                    {item.label && (
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {item.label}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDelete(item.id)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-xs font-semibold text-red-700 dark:text-red-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
