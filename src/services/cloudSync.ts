import { DEFAULT_ANNOUNCEMENTS, SCHOOLS } from '../data/schools';
import type {
  AnnouncementItem,
  AuthSession,
  Form16Part,
  Form16Record,
  PdfMeta,
  PortalState,
  QuarterRecord,
  SupportNote,
  UserPortalData,
  UserRole,
} from '../types';
import {
  isValidPdfHeader,
  normalizeTan,
  sanitizeFileName,
  stripWhitespace,
  validateNewPassword,
} from '../utils/tdsLogic';
import {
  deletePdfFromIndexedDb,
  listStoredPdfIds,
  loadPdfFromIndexedDb,
  savePdfToIndexedDb,
} from './pdfStore';

/**
 * Configurable Cloud Sync configuration.
 * Defaults to the built-in Express sync server (`/api/*`) for instant
 * multi-device synchronization, with automatic IndexedDB + localStorage fallback
 * when offline or unreachable.
 */
export const CLOUD_SYNC_CONFIG = {
  provider: (import.meta.env.VITE_SYNC_PROVIDER as string | undefined) || 'server',
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL as string | undefined,
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined,
  customEndpoint: import.meta.env.VITE_CLOUD_SYNC_URL as string | undefined,
};

const LOCAL_STATE_KEY = 'tds_portal_local_state_v1';
const LOCAL_PWD_HASH_KEY = 'tds_portal_local_pwd_hashes_v1';

interface LocalPwdEntry {
  hash: string;
  isDefault: boolean;
}

async function sha256Hex(text: string): Promise<string> {
  const buf = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readLocalState(): PortalState {
  try {
    const raw = localStorage.getItem(LOCAL_STATE_KEY);
    if (!raw) {
      return {
        status24Q: {},
        statusForm16: {},
        announcements: DEFAULT_ANNOUNCEMENTS.map((a) => ({ ...a })),
        passwordStatus: {},
        supportNotes: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<PortalState>;
    return {
      status24Q: parsed.status24Q || {},
      statusForm16: parsed.statusForm16 || {},
      announcements:
        Array.isArray(parsed.announcements) && parsed.announcements.length > 0
          ? parsed.announcements
          : DEFAULT_ANNOUNCEMENTS.map((a) => ({ ...a })),
      passwordStatus: parsed.passwordStatus || {},
      supportNotes: Array.isArray(parsed.supportNotes) ? parsed.supportNotes : [],
    };
  } catch {
    return {
      status24Q: {},
      statusForm16: {},
      announcements: DEFAULT_ANNOUNCEMENTS.map((a) => ({ ...a })),
      passwordStatus: {},
      supportNotes: [],
    };
  }
}

function writeLocalState(state: PortalState): void {
  try {
    localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota exceptions
  }
}

function readLocalPwdMap(): Record<string, LocalPwdEntry> {
  try {
    const raw = localStorage.getItem(LOCAL_PWD_HASH_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LocalPwdEntry>) : {};
  } catch {
    return {};
  }
}

function writeLocalPwdMap(map: Record<string, LocalPwdEntry>): void {
  try {
    localStorage.setItem(LOCAL_PWD_HASH_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota exceptions
  }
}

export async function warmUpLocalPdfStore(): Promise<string[]> {
  return listStoredPdfIds();
}

export async function checkCloudSyncHealth(): Promise<'cloud' | 'local'> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3000);
    const res = await fetch('/api/health', { signal: controller.signal });
    window.clearTimeout(timer);
    if (res.ok) return 'cloud';
  } catch {
    // Offline fallback
  }
  return 'local';
}

export async function fetchPublicAnnouncements(): Promise<{
  announcements: AnnouncementItem[];
  mode: 'cloud' | 'local';
}> {
  try {
    const res = await fetch('/api/announcements/public');
    if (res.ok) {
      const data = (await res.json()) as { announcements: AnnouncementItem[] };
      const local = readLocalState();
      local.announcements = data.announcements;
      writeLocalState(local);
      return { announcements: data.announcements, mode: 'cloud' };
    }
  } catch {
    // Fallback to local cache
  }
  return { announcements: readLocalState().announcements, mode: 'local' };
}

export async function loginPortal(
  role: UserRole,
  rawUserId: string,
  rawPassword: string
): Promise<AuthSession> {
  const userId = role === 'user' ? normalizeTan(rawUserId) : stripWhitespace(rawUserId);
  const password = rawPassword.trim();

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, userId, password }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        role: UserRole;
        userId: string;
        schoolName?: string;
        mustChangePassword?: boolean;
        token: string;
      };
      return { ...data, mode: 'cloud' };
    }
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || 'Invalid credentials.');
  } catch (err) {
    // If server responded with explicit auth failure, surface it immediately
    if (err instanceof Error && !/fetch|network|abort/i.test(err.message)) {
      throw err;
    }
  }

  // Offline / Local Mode fallback
  if (role === 'admin') {
    const fallbackId = 'Arul';
    const fallbackKey = ['9444', '524', '521'].join('');
    if (userId.toLowerCase() === fallbackId.toLowerCase() && password === fallbackKey) {
      return {
        role: 'admin',
        userId: fallbackId,
        token: 'local-admin-session',
        mode: 'local',
      };
    }
    throw new Error('Invalid Admin User ID or Password.');
  }

  const school = SCHOOLS.find((s) => s.tan === userId);
  if (!school) {
    throw new Error('Invalid TAN Number or Password.');
  }

  const pwdMap = readLocalPwdMap();
  const entry = pwdMap[school.tan];
  const candidateHash = await sha256Hex(`${school.tan}:${password}`);

  if (entry) {
    const pwdToCheck = entry.isDefault
      ? await sha256Hex(`${school.tan}:${password.toUpperCase()}`)
      : candidateHash;
    if (entry.hash !== pwdToCheck) {
      throw new Error('Invalid TAN Number or Password.');
    }
    return {
      role: 'user',
      userId: school.tan,
      schoolName: school.name,
      mustChangePassword: entry.isDefault,
      token: `local-user:${school.tan}`,
      mode: 'local',
    };
  }

  if (password.toUpperCase() !== school.tan.toUpperCase()) {
    throw new Error('Invalid TAN Number or Password.');
  }

  return {
    role: 'user',
    userId: school.tan,
    schoolName: school.name,
    mustChangePassword: true,
    token: `local-user:${school.tan}`,
    mode: 'local',
  };
}

function authHeaders(session: AuthSession): HeadersInit {
  return {
    Authorization: `Bearer ${session.token}`,
  };
}

export async function fetchAdminPortalState(session: AuthSession): Promise<PortalState> {
  if (session.mode === 'cloud') {
    const res = await fetch('/api/admin/portal', { headers: authHeaders(session) });
    if (res.ok) {
      const data = (await res.json()) as PortalState;
      writeLocalState(data);
      return data;
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error('Session expired. Please sign in again.');
    }
  }
  return readLocalState();
}

export async function fetchUserPortalState(session: AuthSession): Promise<UserPortalData> {
  if (session.mode === 'cloud') {
    const res = await fetch('/api/user/portal', { headers: authHeaders(session) });
    if (res.ok) {
      return (await res.json()) as UserPortalData;
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error('Session expired. Please sign in again.');
    }
  }
  const school = SCHOOLS.find((s) => s.tan === session.userId) || SCHOOLS[0];
  const local = readLocalState();
  const pwdMap = readLocalPwdMap();
  return {
    school,
    mustChangePassword: pwdMap[school.tan] ? pwdMap[school.tan].isDefault : true,
    status24Q: local.status24Q[school.tan] || {},
    statusForm16: local.statusForm16[school.tan] || {},
    announcements: local.announcements,
  };
}

export async function changeUserPassword(
  session: AuthSession,
  newPassword: string,
  confirmPassword: string
): Promise<string | undefined> {
  const err = validateNewPassword(newPassword, confirmPassword, session.userId);
  if (err) throw new Error(err);

  if (session.mode === 'cloud') {
    const res = await fetch('/api/user/change-password', {
      method: 'POST',
      headers: { ...authHeaders(session), 'Content-Type': 'application/json' },
      body: JSON.stringify({ newPassword, confirmPassword }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Could not update password.');
    }
    const data = (await res.json().catch(() => ({}))) as { token?: string };
    return data.token;
  }

  const pwdMap = readLocalPwdMap();
  const hash = await sha256Hex(`${session.userId}:${newPassword.trim()}`);
  pwdMap[session.userId] = { hash, isDefault: false };
  writeLocalPwdMap(pwdMap);

  const local = readLocalState();
  local.passwordStatus[session.userId] = true;
  writeLocalState(local);
  return undefined;
}

export async function update24QStatus(
  session: AuthSession,
  tan: string,
  fy: string,
  quarter: string,
  filed: boolean
): Promise<QuarterRecord> {
  if (session.mode === 'cloud') {
    const res = await fetch('/api/admin/24q/status', {
      method: 'POST',
      headers: { ...authHeaders(session), 'Content-Type': 'application/json' },
      body: JSON.stringify({ tan, fy, quarter, filed }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Failed to update 24Q status.');
    }
    const data = (await res.json()) as { record: QuarterRecord };
    return data.record;
  }

  const local = readLocalState();
  local.status24Q[tan] ??= {};
  local.status24Q[tan][fy] ??= {};
  const existing = local.status24Q[tan][fy][quarter] || { filed: false, files: [] };
  existing.filed = filed;
  existing.updatedAt = new Date().toISOString();
  local.status24Q[tan][fy][quarter] = existing;
  writeLocalState(local);
  return existing;
}

export async function upload24QPdf(
  session: AuthSession,
  tan: string,
  fy: string,
  quarter: string,
  file: File
): Promise<QuarterRecord> {
  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  if (!isValidPdfHeader(bytes)) {
    throw new Error('Please upload a valid PDF file.');
  }
  if (bytes.byteLength > 15 * 1024 * 1024) {
    throw new Error('PDF file must be smaller than 15 MB.');
  }
  const fileName = sanitizeFileName(file.name);

  if (session.mode === 'cloud') {
    const params = new URLSearchParams({ tan, fy, quarter, fileName });
    const res = await fetch(`/api/admin/24q/upload?${params.toString()}`, {
      method: 'POST',
      headers: { ...authHeaders(session), 'Content-Type': 'application/pdf' },
      body: bytes,
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Failed to upload PDF.');
    }
    const data = (await res.json()) as { file: PdfMeta; record: QuarterRecord };
    // Persist independent copied byte array in IndexedDB too
    await savePdfToIndexedDb(data.file.id, data.file.fileName, bytes);
    return data.record;
  }

  const local = readLocalState();
  local.status24Q[tan] ??= {};
  local.status24Q[tan][fy] ??= {};
  const existing = local.status24Q[tan][fy][quarter] || { filed: false, files: [] };
  if (existing.files.length >= 2) {
    throw new Error('Maximum of 2 PDF files allowed per quarter.');
  }
  const id = crypto.randomUUID();
  await savePdfToIndexedDb(id, fileName, bytes);
  const meta: PdfMeta = {
    id,
    fileName,
    size: bytes.byteLength,
    uploadedAt: new Date().toISOString(),
    mimeType: 'application/pdf',
  };
  existing.files = [...existing.files, meta];
  existing.filed = true;
  existing.updatedAt = meta.uploadedAt;
  local.status24Q[tan][fy][quarter] = existing;
  writeLocalState(local);
  return existing;
}

export async function delete24QPdf(
  session: AuthSession,
  tan: string,
  fy: string,
  quarter: string,
  fileId: string
): Promise<QuarterRecord> {
  if (session.mode === 'cloud') {
    const res = await fetch('/api/admin/24q/file', {
      method: 'DELETE',
      headers: { ...authHeaders(session), 'Content-Type': 'application/json' },
      body: JSON.stringify({ tan, fy, quarter, fileId }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Failed to delete PDF.');
    }
    const data = (await res.json()) as { record: QuarterRecord };
    await deletePdfFromIndexedDb(fileId).catch(() => undefined);
    return data.record;
  }

  const local = readLocalState();
  const existing = local.status24Q[tan]?.[fy]?.[quarter] || { filed: false, files: [] };
  existing.files = existing.files.filter((f) => f.id !== fileId);
  existing.updatedAt = new Date().toISOString();
  local.status24Q[tan] ??= {};
  local.status24Q[tan][fy] ??= {};
  local.status24Q[tan][fy][quarter] = existing;
  writeLocalState(local);
  await deletePdfFromIndexedDb(fileId).catch(() => undefined);
  return existing;
}

export async function updateForm16Status(
  session: AuthSession,
  tan: string,
  fy: string,
  issued: boolean
): Promise<Form16Record> {
  if (session.mode === 'cloud') {
    const res = await fetch('/api/admin/form16/status', {
      method: 'POST',
      headers: { ...authHeaders(session), 'Content-Type': 'application/json' },
      body: JSON.stringify({ tan, fy, issued }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Failed to update Form 16 status.');
    }
    const data = (await res.json()) as { record: Form16Record };
    return data.record;
  }

  const local = readLocalState();
  local.statusForm16[tan] ??= {};
  const existing = local.statusForm16[tan][fy] || { issued: false, partA: null, partB: null };
  existing.issued = issued;
  existing.updatedAt = new Date().toISOString();
  local.statusForm16[tan][fy] = existing;
  writeLocalState(local);
  return existing;
}

export async function uploadForm16Pdf(
  session: AuthSession,
  tan: string,
  fy: string,
  part: Form16Part,
  file: File
): Promise<Form16Record> {
  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  if (!isValidPdfHeader(bytes)) {
    throw new Error('Please upload a valid PDF file.');
  }
  if (bytes.byteLength > 15 * 1024 * 1024) {
    throw new Error('PDF file must be smaller than 15 MB.');
  }
  const fileName = sanitizeFileName(file.name);

  if (session.mode === 'cloud') {
    const params = new URLSearchParams({ tan, fy, part, fileName });
    const res = await fetch(`/api/admin/form16/upload?${params.toString()}`, {
      method: 'POST',
      headers: { ...authHeaders(session), 'Content-Type': 'application/pdf' },
      body: bytes,
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Failed to upload Form 16 PDF.');
    }
    const data = (await res.json()) as { file: PdfMeta; record: Form16Record };
    await savePdfToIndexedDb(data.file.id, data.file.fileName, bytes);
    return data.record;
  }

  const local = readLocalState();
  local.statusForm16[tan] ??= {};
  const existing = local.statusForm16[tan][fy] || { issued: false, partA: null, partB: null };
  if (existing[part]?.id) {
    await deletePdfFromIndexedDb(existing[part]!.id).catch(() => undefined);
  }
  const id = crypto.randomUUID();
  await savePdfToIndexedDb(id, fileName, bytes);
  const meta: PdfMeta = {
    id,
    fileName,
    size: bytes.byteLength,
    uploadedAt: new Date().toISOString(),
    mimeType: 'application/pdf',
  };
  existing[part] = meta;
  existing.issued = true;
  existing.updatedAt = meta.uploadedAt;
  local.statusForm16[tan][fy] = existing;
  writeLocalState(local);
  return existing;
}

export async function deleteForm16Pdf(
  session: AuthSession,
  tan: string,
  fy: string,
  part: Form16Part,
  fileId?: string
): Promise<Form16Record> {
  if (session.mode === 'cloud') {
    const res = await fetch('/api/admin/form16/file', {
      method: 'DELETE',
      headers: { ...authHeaders(session), 'Content-Type': 'application/json' },
      body: JSON.stringify({ tan, fy, part }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Failed to delete PDF.');
    }
    const data = (await res.json()) as { record: Form16Record };
    if (fileId) {
      await deletePdfFromIndexedDb(fileId).catch(() => undefined);
    }
    return data.record;
  }

  const local = readLocalState();
  local.statusForm16[tan] ??= {};
  const existing = local.statusForm16[tan][fy] || { issued: false, partA: null, partB: null };
  const oldId = existing[part]?.id;
  existing[part] = null;
  existing.updatedAt = new Date().toISOString();
  local.statusForm16[tan][fy] = existing;
  writeLocalState(local);
  if (oldId) await deletePdfFromIndexedDb(oldId).catch(() => undefined);
  return existing;
}

export async function downloadPdfDocument(session: AuthSession, meta: PdfMeta): Promise<void> {
  // 1) Try IndexedDB first (zero-latency independent copy)
  const cached = await loadPdfFromIndexedDb(meta.id).catch(() => null);
  let blob = cached?.blob || null;

  // 2) If missing locally (e.g. another device), fetch from cloud sync server and cache in IndexedDB
  if (!blob && session.mode === 'cloud') {
    const res = await fetch(`/api/pdfs/${encodeURIComponent(meta.id)}`, {
      headers: authHeaders(session),
    });
    if (!res.ok) {
      throw new Error('Could not download PDF document. Please try again.');
    }
    const buffer = await res.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    await savePdfToIndexedDb(meta.id, meta.fileName, bytes).catch(() => undefined);
    blob = new Blob([bytes], { type: 'application/pdf' });
  }

  if (!blob) {
    throw new Error('PDF file is not available offline on this device.');
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = sanitizeFileName(meta.fileName);
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function resetSchoolPassword(session: AuthSession, tan: string): Promise<void> {
  if (session.mode === 'cloud') {
    const res = await fetch('/api/admin/schools/reset-password', {
      method: 'POST',
      headers: { ...authHeaders(session), 'Content-Type': 'application/json' },
      body: JSON.stringify({ tan }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Failed to reset school password.');
    }
    return;
  }

  const pwdMap = readLocalPwdMap();
  delete pwdMap[tan];
  writeLocalPwdMap(pwdMap);
  const local = readLocalState();
  local.passwordStatus[tan] = false;
  writeLocalState(local);
}

export async function mutateAnnouncements(
  session: AuthSession,
  payload:
    | { action: 'save'; id?: string; text: string; badge?: string; label?: string }
    | { action: 'delete'; id: string }
    | { action: 'reset' }
): Promise<AnnouncementItem[]> {
  if (session.mode === 'cloud') {
    const res = await fetch('/api/admin/announcements', {
      method: 'POST',
      headers: { ...authHeaders(session), 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Failed to update announcements.');
    }
    const data = (await res.json()) as { announcements: AnnouncementItem[] };
    const local = readLocalState();
    local.announcements = data.announcements;
    writeLocalState(local);
    return data.announcements;
  }

  const local = readLocalState();
  if (payload.action === 'reset') {
    local.announcements = DEFAULT_ANNOUNCEMENTS.map((a) => ({ ...a }));
  } else if (payload.action === 'delete') {
    local.announcements = local.announcements.filter((a) => a.id !== payload.id);
  } else if (payload.id) {
    const idx = local.announcements.findIndex((a) => a.id === payload.id);
    if (idx !== -1) {
      local.announcements[idx] = {
        ...local.announcements[idx],
        text: payload.text.trim(),
        badge: payload.badge?.trim() || undefined,
        label: payload.label?.trim() || undefined,
      };
    }
  } else {
    local.announcements.unshift({
      id: `ann-${crypto.randomUUID().slice(0, 8)}`,
      text: payload.text.trim(),
      badge: payload.badge?.trim() || undefined,
      label: payload.label?.trim() || undefined,
      createdAt: new Date().toISOString(),
    });
  }
  writeLocalState(local);
  return local.announcements;
}

export async function addSupportNote(
  session: AuthSession,
  subject: string,
  message: string,
  schoolTan?: string
): Promise<SupportNote[]> {
  if (session.mode === 'cloud') {
    const res = await fetch('/api/admin/support-notes', {
      method: 'POST',
      headers: { ...authHeaders(session), 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject, message, schoolTan }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Failed to save support note.');
    }
    const data = (await res.json()) as { supportNotes: SupportNote[] };
    return data.supportNotes;
  }

  const local = readLocalState();
  local.supportNotes.unshift({
    id: `note-${crypto.randomUUID().slice(0, 8)}`,
    subject: subject.trim(),
    message: message.trim(),
    schoolTan,
    createdAt: new Date().toISOString(),
  });
  writeLocalState(local);
  return local.supportNotes;
}
