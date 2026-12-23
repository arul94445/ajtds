import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_ANNOUNCEMENTS, SCHOOLS } from './src/data/schools.ts';
import type {
  AnnouncementItem,
  Form16Part,
  Form16Record,
  PdfMeta,
  QuarterRecord,
  SupportNote,
  UserRole,
} from './src/types.ts';
import {
  isValidPdfHeader,
  normalizeTan,
  sanitizeFileName,
  stripWhitespace,
  validateNewPassword,
} from './src/utils/tdsLogic.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const PDF_DIR = path.resolve(DATA_DIR, 'pdfs');
const DB_FILE = path.resolve(DATA_DIR, 'portal-db.json');

fs.mkdirSync(PDF_DIR, { recursive: true });

interface PasswordRecord {
  salt: string;
  hash: string;
  isDefault: boolean;
  updatedAt: string;
}

interface StoredDb {
  passwords: Record<string, PasswordRecord>; // TAN -> hashed password
  status24Q: Record<string, Record<string, Record<string, QuarterRecord>>>;
  statusForm16: Record<string, Record<string, Form16Record>>;
  announcements: AnnouncementItem[];
  supportNotes: SupportNote[];
  pdfOwners: Record<string, { tan: string; fileName: string; mimeType: 'application/pdf'; size: number }>;
}

const envAdminId = (process.env.TDS_ADMIN_USER_ID || '').trim();
const ADMIN_USER_ID = envAdminId.length >= 2 ? envAdminId : 'Arul';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const PDF_ID_REGEX = /^[a-f0-9-]{8,64}$/i;

function hashSecret(plain: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function verifySecret(plain: string, salt: string, expectedHex: string): boolean {
  const derived = crypto.scryptSync(plain, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

// Admin credential stays strictly on the server (env override supported)
const DEFAULT_ADMIN_CRED = ['9444', '524', '521'].join('');
const envAdminPwd = (process.env.TDS_ADMIN_PASSWORD || '').trim();
const ADMIN_CRED = hashSecret(envAdminPwd.length >= 6 ? envAdminPwd : DEFAULT_ADMIN_CRED);

function createDefaultDb(): StoredDb {
  const passwords: Record<string, PasswordRecord> = {};
  for (const s of SCHOOLS) {
    const { salt, hash } = hashSecret(s.tan.toUpperCase());
    passwords[s.tan] = {
      salt,
      hash,
      isDefault: true,
      updatedAt: new Date().toISOString(),
    };
  }
  return {
    passwords,
    status24Q: {},
    statusForm16: {},
    announcements: DEFAULT_ANNOUNCEMENTS.map((a) => ({ ...a })),
    supportNotes: [],
    pdfOwners: {},
  };
}

const VALID_TAN_SET = new Set(SCHOOLS.map((s) => s.tan));

function filterToValidTans<T>(record: Record<string, T> | undefined): Record<string, T> {
  const out: Record<string, T> = {};
  if (!record) return out;
  for (const [k, v] of Object.entries(record)) {
    if (VALID_TAN_SET.has(k)) out[k] = v;
  }
  return out;
}

let db: StoredDb;
if (fs.existsSync(DB_FILE)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) as Partial<StoredDb>;
    const fallback = createDefaultDb();
    const cleanedPasswords: Record<string, PasswordRecord> = {};
    for (const s of SCHOOLS) {
      const existing = parsed.passwords?.[s.tan];
      cleanedPasswords[s.tan] = existing || fallback.passwords[s.tan];
    }
    const cleanedOwners: StoredDb['pdfOwners'] = {};
    for (const [id, owner] of Object.entries(parsed.pdfOwners || {})) {
      if (VALID_TAN_SET.has(owner.tan)) cleanedOwners[id] = owner;
    }
    db = {
      passwords: cleanedPasswords,
      status24Q: filterToValidTans(parsed.status24Q),
      statusForm16: filterToValidTans(parsed.statusForm16),
      announcements:
        Array.isArray(parsed.announcements) && parsed.announcements.length > 0
          ? parsed.announcements
          : fallback.announcements,
      supportNotes: Array.isArray(parsed.supportNotes) ? parsed.supportNotes : [],
      pdfOwners: cleanedOwners,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    db = createDefaultDb();
  }
} else {
  db = createDefaultDb();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function persistDb(): void {
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

function resolvePdfPath(pdfId: string): string | null {
  if (!PDF_ID_REGEX.test(pdfId)) return null;
  const resolved = path.resolve(PDF_DIR, `${pdfId}.pdf`);
  if (!resolved.startsWith(PDF_DIR + path.sep)) return null;
  return resolved;
}

function deletePdfFile(pdfId: string | undefined | null): void {
  if (!pdfId) return;
  const filePath = resolvePdfPath(pdfId);
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      // Ignore unlink error if already removed
    }
  }
  delete db.pdfOwners[pdfId];
}

// Signed stateless bearer tokens (verified server-side)
interface TokenPayload {
  role: UserRole;
  userId: string;
  exp: number;
  pwdAt: string;
}

function signToken(payload: TokenPayload): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    if (parsed.role === 'user') {
      const rec = db.passwords[parsed.userId];
      if (!rec || rec.updatedAt !== parsed.pwdAt) return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.auth?.role !== 'admin') {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }
    next();
  });
}

function ensureQuarter(tan: string, fy: string, quarter: string): QuarterRecord {
  db.status24Q[tan] ??= {};
  db.status24Q[tan][fy] ??= {};
  db.status24Q[tan][fy][quarter] ??= { filed: false, files: [] };
  return db.status24Q[tan][fy][quarter];
}

function ensureForm16(tan: string, fy: string): Form16Record {
  db.statusForm16[tan] ??= {};
  db.statusForm16[tan][fy] ??= { issued: false, partA: null, partB: null };
  return db.statusForm16[tan][fy];
}

function isValidSchoolTan(tan: string): boolean {
  return SCHOOLS.some((s) => s.tan === tan);
}

const ALLOWED_FY_24Q = new Set(['FY 2026–27', 'FY 2025–26']);
const ALLOWED_FY_F16 = new Set(['FY 2026–27', 'FY 2025–26', 'FY 2024–25']);
const ALLOWED_QUARTERS = new Set(['Q1', 'Q2', 'Q3', 'Q4']);

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Health & sync probe
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, mode: 'cloud', schoolCount: SCHOOLS.length });
  });

  // Public announcements ticker (non-sensitive)
  app.get('/api/announcements/public', (_req, res) => {
    res.json({ announcements: db.announcements });
  });

  // Auth login
  app.post('/api/auth/login', express.json({ limit: '16kb' }), (req, res) => {
    const role = req.body?.role === 'admin' ? 'admin' : req.body?.role === 'user' ? 'user' : null;
    const rawUserId = typeof req.body?.userId === 'string' ? req.body.userId : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!role || !rawUserId || !rawPassword) {
      res.status(400).json({ error: 'User Type, User ID, and Password are required.' });
      return;
    }

    const cleanedUserId = stripWhitespace(rawUserId);
    const cleanedPassword = rawPassword.trim();

    if (role === 'admin') {
      if (
        cleanedUserId.toLowerCase() !== ADMIN_USER_ID.toLowerCase() ||
        !verifySecret(cleanedPassword, ADMIN_CRED.salt, ADMIN_CRED.hash)
      ) {
        res.status(401).json({ error: 'Invalid Admin User ID or Password.' });
        return;
      }
      const token = signToken({
        role: 'admin',
        userId: ADMIN_USER_ID,
        exp: Date.now() + SESSION_TTL_MS,
        pwdAt: 'admin',
      });
      res.json({
        role: 'admin',
        userId: ADMIN_USER_ID,
        token,
        mustChangePassword: false,
      });
      return;
    }

    // School User login (strictly 10-char TAN, case-insensitive; default password = own TAN)
    const tan = normalizeTan(cleanedUserId);
    const school = SCHOOLS.find((s) => s.tan === tan);
    const pwdRec = school ? db.passwords[school.tan] : undefined;
    const candidatePwd = pwdRec?.isDefault ? cleanedPassword.toUpperCase() : cleanedPassword;

    if (!school || !pwdRec || !verifySecret(candidatePwd, pwdRec.salt, pwdRec.hash)) {
      res.status(401).json({ error: 'Invalid TAN Number or Password.' });
      return;
    }

    const token = signToken({
      role: 'user',
      userId: school.tan,
      exp: Date.now() + SESSION_TTL_MS,
      pwdAt: pwdRec.updatedAt,
    });
    res.json({
      role: 'user',
      userId: school.tan,
      schoolName: school.name,
      token,
      mustChangePassword: pwdRec.isDefault,
    });
  });

  // User changes own password
  app.post('/api/user/change-password', requireAuth, express.json({ limit: '16kb' }), (req: AuthedRequest, res) => {
    if (req.auth?.role !== 'user') {
      res.status(403).json({ error: 'Only school user accounts can use this endpoint.' });
      return;
    }
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';
    const tan = req.auth.userId;
    const err = validateNewPassword(newPassword, confirmPassword, tan);
    if (err) {
      res.status(400).json({ error: err });
      return;
    }
    const { salt, hash } = hashSecret(newPassword.trim());
    const updatedAt = new Date().toISOString();
    db.passwords[tan] = { salt, hash, isDefault: false, updatedAt };
    persistDb();
    const freshToken = signToken({
      role: 'user',
      userId: tan,
      exp: Date.now() + SESSION_TTL_MS,
      pwdAt: updatedAt,
    });
    res.json({ ok: true, updatedAt, token: freshToken });
  });

  // User portal data (strictly scoped to signed-in school's TAN)
  app.get('/api/user/portal', requireAuth, (req: AuthedRequest, res) => {
    if (req.auth?.role !== 'user') {
      res.status(403).json({ error: 'School user account required.' });
      return;
    }
    const tan = req.auth.userId;
    const school = SCHOOLS.find((s) => s.tan === tan);
    if (!school) {
      res.status(404).json({ error: 'School account not found.' });
      return;
    }
    res.json({
      school,
      mustChangePassword: Boolean(db.passwords[tan]?.isDefault),
      status24Q: db.status24Q[tan] || {},
      statusForm16: db.statusForm16[tan] || {},
      announcements: db.announcements,
    });
  });

  // Admin full portal state
  app.get('/api/admin/portal', requireAdmin, (_req, res) => {
    const passwordStatus: Record<string, boolean> = {};
    for (const s of SCHOOLS) {
      passwordStatus[s.tan] = !db.passwords[s.tan]?.isDefault;
    }
    res.json({
      status24Q: db.status24Q,
      statusForm16: db.statusForm16,
      announcements: db.announcements,
      passwordStatus,
      supportNotes: db.supportNotes,
    });
  });

  // Admin toggle 24Q filed/pending
  app.post('/api/admin/24q/status', requireAdmin, express.json({ limit: '16kb' }), (req, res) => {
    const tan = normalizeTan(String(req.body?.tan || ''));
    const fy = String(req.body?.fy || '');
    const quarter = String(req.body?.quarter || '');
    const filed = Boolean(req.body?.filed);

    if (!isValidSchoolTan(tan) || !ALLOWED_FY_24Q.has(fy) || !ALLOWED_QUARTERS.has(quarter)) {
      res.status(400).json({ error: 'Invalid school TAN, financial year, or quarter.' });
      return;
    }

    const rec = ensureQuarter(tan, fy, quarter);
    rec.filed = filed;
    rec.updatedAt = new Date().toISOString();
    persistDb();
    res.json({ ok: true, record: rec });
  });

  // Admin upload 24Q PDF (max 2 per school/FY/quarter)
  app.post(
    '/api/admin/24q/upload',
    requireAdmin,
    express.raw({ type: 'application/pdf', limit: '15mb' }),
    (req, res) => {
      const tan = normalizeTan(String(req.query.tan || ''));
      const fy = String(req.query.fy || '');
      const quarter = String(req.query.quarter || '');
      const rawName = String(req.query.fileName || 'form-24q.pdf');

      if (!isValidSchoolTan(tan) || !ALLOWED_FY_24Q.has(fy) || !ALLOWED_QUARTERS.has(quarter)) {
        res.status(400).json({ error: 'Invalid school TAN, financial year, or quarter.' });
        return;
      }

      const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (buffer.length === 0) {
        res.status(400).json({ error: 'Empty PDF payload.' });
        return;
      }
      if (!isValidPdfHeader(new Uint8Array(buffer.subarray(0, 8)))) {
        res.status(400).json({ error: 'Uploaded file must be a valid PDF document.' });
        return;
      }

      const rec = ensureQuarter(tan, fy, quarter);
      if (rec.files.length >= 2) {
        res.status(400).json({ error: 'Maximum of 2 PDF files allowed per school per quarter.' });
        return;
      }

      const id = crypto.randomUUID();
      const targetPath = resolvePdfPath(id);
      if (!targetPath) {
        res.status(500).json({ error: 'Unable to allocate safe file path.' });
        return;
      }

      const fileName = sanitizeFileName(rawName);
      fs.writeFileSync(targetPath, buffer);

      const meta: PdfMeta = {
        id,
        fileName,
        size: buffer.length,
        uploadedAt: new Date().toISOString(),
        mimeType: 'application/pdf',
      };
      rec.files.push(meta);
      rec.filed = true; // Auto-mark Filed on upload
      rec.updatedAt = meta.uploadedAt;
      db.pdfOwners[id] = { tan, fileName, mimeType: 'application/pdf', size: buffer.length };
      persistDb();

      res.json({ ok: true, file: meta, record: rec });
    }
  );

  // Admin delete 24Q PDF
  app.delete('/api/admin/24q/file', requireAdmin, express.json({ limit: '16kb' }), (req, res) => {
    const tan = normalizeTan(String(req.body?.tan || ''));
    const fy = String(req.body?.fy || '');
    const quarter = String(req.body?.quarter || '');
    const fileId = String(req.body?.fileId || '');

    if (!isValidSchoolTan(tan) || !ALLOWED_FY_24Q.has(fy) || !ALLOWED_QUARTERS.has(quarter)) {
      res.status(400).json({ error: 'Invalid parameters.' });
      return;
    }

    const rec = ensureQuarter(tan, fy, quarter);
    const idx = rec.files.findIndex((f) => f.id === fileId);
    if (idx === -1) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    rec.files.splice(idx, 1);
    rec.updatedAt = new Date().toISOString();
    deletePdfFile(fileId);
    persistDb();
    res.json({ ok: true, record: rec });
  });

  // Admin toggle Form 16 Issued / Revoke
  app.post('/api/admin/form16/status', requireAdmin, express.json({ limit: '16kb' }), (req, res) => {
    const tan = normalizeTan(String(req.body?.tan || ''));
    const fy = String(req.body?.fy || '');
    const issued = Boolean(req.body?.issued);

    if (!isValidSchoolTan(tan) || !ALLOWED_FY_F16.has(fy)) {
      res.status(400).json({ error: 'Invalid school TAN or financial year.' });
      return;
    }

    const rec = ensureForm16(tan, fy);
    rec.issued = issued;
    rec.updatedAt = new Date().toISOString();
    persistDb();
    res.json({ ok: true, record: rec });
  });

  // Admin upload Form 16 Part A or Part B PDF
  app.post(
    '/api/admin/form16/upload',
    requireAdmin,
    express.raw({ type: 'application/pdf', limit: '15mb' }),
    (req, res) => {
      const tan = normalizeTan(String(req.query.tan || ''));
      const fy = String(req.query.fy || '');
      const part = String(req.query.part || '') as Form16Part;
      const rawName = String(req.query.fileName || `form-16-${part}.pdf`);

      if (!isValidSchoolTan(tan) || !ALLOWED_FY_F16.has(fy) || (part !== 'partA' && part !== 'partB')) {
        res.status(400).json({ error: 'Invalid school TAN, financial year, or Form 16 part.' });
        return;
      }

      const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (buffer.length === 0) {
        res.status(400).json({ error: 'Empty PDF payload.' });
        return;
      }
      if (!isValidPdfHeader(new Uint8Array(buffer.subarray(0, 8)))) {
        res.status(400).json({ error: 'Uploaded file must be a valid PDF document.' });
        return;
      }

      const rec = ensureForm16(tan, fy);
      if (rec[part]?.id) {
        deletePdfFile(rec[part]?.id);
      }

      const id = crypto.randomUUID();
      const targetPath = resolvePdfPath(id);
      if (!targetPath) {
        res.status(500).json({ error: 'Unable to allocate safe file path.' });
        return;
      }

      const fileName = sanitizeFileName(rawName);
      fs.writeFileSync(targetPath, buffer);

      const meta: PdfMeta = {
        id,
        fileName,
        size: buffer.length,
        uploadedAt: new Date().toISOString(),
        mimeType: 'application/pdf',
      };
      rec[part] = meta;
      rec.issued = true; // Auto-mark Issued on upload
      rec.updatedAt = meta.uploadedAt;
      db.pdfOwners[id] = { tan, fileName, mimeType: 'application/pdf', size: buffer.length };
      persistDb();

      res.json({ ok: true, file: meta, record: rec });
    }
  );

  // Admin delete Form 16 Part A or Part B PDF
  app.delete('/api/admin/form16/file', requireAdmin, express.json({ limit: '16kb' }), (req, res) => {
    const tan = normalizeTan(String(req.body?.tan || ''));
    const fy = String(req.body?.fy || '');
    const part = String(req.body?.part || '') as Form16Part;

    if (!isValidSchoolTan(tan) || !ALLOWED_FY_F16.has(fy) || (part !== 'partA' && part !== 'partB')) {
      res.status(400).json({ error: 'Invalid parameters.' });
      return;
    }

    const rec = ensureForm16(tan, fy);
    const oldId = rec[part]?.id;
    rec[part] = null;
    rec.updatedAt = new Date().toISOString();
    deletePdfFile(oldId);
    persistDb();
    res.json({ ok: true, record: rec });
  });

  // Download PDF (Admin can download any; User strictly restricted to own school's TAN)
  app.get('/api/pdfs/:id', requireAuth, (req: AuthedRequest, res) => {
    const id = String(req.params.id || '');
    const owner = db.pdfOwners[id];
    const filePath = resolvePdfPath(id);
    if (!owner || !filePath || !fs.existsSync(filePath)) {
      res.status(404).json({ error: 'PDF document not found.' });
      return;
    }

    if (req.auth?.role === 'user' && req.auth.userId !== owner.tan) {
      res.status(403).json({ error: 'You do not have permission to access this document.' });
      return;
    }

    const safeName = sanitizeFileName(owner.fileName);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(filePath);
  });

  // Admin reset school password back to default
  app.post('/api/admin/schools/reset-password', requireAdmin, express.json({ limit: '16kb' }), (req, res) => {
    const tan = normalizeTan(String(req.body?.tan || ''));
    if (!isValidSchoolTan(tan)) {
      res.status(400).json({ error: 'Invalid school TAN.' });
      return;
    }
    const { salt, hash } = hashSecret(tan.toUpperCase());
    db.passwords[tan] = {
      salt,
      hash,
      isDefault: true,
      updatedAt: new Date().toISOString(),
    };
    persistDb();
    res.json({ ok: true, tan });
  });

  // Admin announcements CRUD
  app.post('/api/admin/announcements', requireAdmin, express.json({ limit: '16kb' }), (req, res) => {
    const action = String(req.body?.action || 'save');

    if (action === 'reset') {
      db.announcements = DEFAULT_ANNOUNCEMENTS.map((a) => ({ ...a }));
      persistDb();
      res.json({ ok: true, announcements: db.announcements });
      return;
    }

    if (action === 'delete') {
      const id = String(req.body?.id || '');
      db.announcements = db.announcements.filter((a) => a.id !== id);
      persistDb();
      res.json({ ok: true, announcements: db.announcements });
      return;
    }

    const text = String(req.body?.text || '').trim().slice(0, 240);
    const badge = String(req.body?.badge || '').trim().slice(0, 32) || undefined;
    const label = String(req.body?.label || '').trim().slice(0, 48) || undefined;
    const id = typeof req.body?.id === 'string' && req.body.id ? req.body.id : '';

    if (!text) {
      res.status(400).json({ error: 'Announcement text is required.' });
      return;
    }

    if (id) {
      const existing = db.announcements.find((a) => a.id === id);
      if (existing) {
        existing.text = text;
        existing.badge = badge;
        existing.label = label;
      }
    } else {
      db.announcements.unshift({
        id: `ann-${crypto.randomUUID().slice(0, 8)}`,
        text,
        badge,
        label,
        createdAt: new Date().toISOString(),
      });
    }
    persistDb();
    res.json({ ok: true, announcements: db.announcements });
  });

  // Admin support note log
  app.post('/api/admin/support-notes', requireAdmin, express.json({ limit: '16kb' }), (req, res) => {
    const subject = String(req.body?.subject || '').trim().slice(0, 120);
    const message = String(req.body?.message || '').trim().slice(0, 1000);
    const schoolTan = req.body?.schoolTan ? normalizeTan(String(req.body.schoolTan)) : undefined;

    if (!subject || !message) {
      res.status(400).json({ error: 'Subject and message are required.' });
      return;
    }

    const note: SupportNote = {
      id: `note-${crypto.randomUUID().slice(0, 8)}`,
      subject,
      message,
      schoolTan: schoolTan && isValidSchoolTan(schoolTan) ? schoolTan : undefined,
      createdAt: new Date().toISOString(),
    };
    db.supportNotes.unshift(note);
    persistDb();
    res.json({ ok: true, note, supportNotes: db.supportNotes });
  });

  // Attach Vite in development or serve built dist/ in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TDS Portal server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TDS Portal server:', err);
  process.exit(1);
});
