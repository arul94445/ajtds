import type {
  Form16Record,
  QuarterRecord,
  School,
} from '../types';

export const TAN_REGEX = /^[A-Z]{4}[0-9]{5}[A-Z]$/;

const CAPTCHA_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Strips accidental leading, trailing, and internal whitespace entered on mobile keyboards.
 */
export function stripWhitespace(value: string): string {
  return value.replace(/\s+/g, '');
}

/**
 * Normalizes a TAN input (removes spaces and uppercases).
 */
export function normalizeTan(value: string): string {
  return stripWhitespace(value).toUpperCase();
}

export function isValidTanFormat(tan: string): boolean {
  return TAN_REGEX.test(normalizeTan(tan));
}

export function findSchoolByTan(schools: School[], rawTan: string): School | undefined {
  const normalized = normalizeTan(rawTan);
  if (!isValidTanFormat(normalized)) return undefined;
  return schools.find((s) => s.tan.toUpperCase() === normalized);
}

export function generateCaptchaCode(length = 6): string {
  const chars: string[] = [];
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * CAPTCHA_CHARS.length);
    chars.push(CAPTCHA_CHARS[idx]);
  }
  return chars.join('');
}

export function verifyCaptcha(expected: string, input: string): boolean {
  if (!expected || !input) return false;
  return stripWhitespace(expected).toUpperCase() === stripWhitespace(input).toUpperCase();
}

export function validateNewPassword(
  nextPassword: string,
  confirmPassword: string,
  userTan: string
): string | null {
  const cleanedNext = nextPassword.trim();
  const cleanedConfirm = confirmPassword.trim();
  const normalizedTan = normalizeTan(userTan);

  if (cleanedNext.length < 6) {
    return 'Password must be at least 6 characters long.';
  }
  if (normalizedTan && cleanedNext.toUpperCase() === normalizedTan) {
    return 'New password must be different from your default TAN password.';
  }
  if (cleanedNext !== cleanedConfirm) {
    return 'New password and confirm password do not match.';
  }
  return null;
}

export function sanitizeFileName(name: string): string {
  const trimmed = name.trim() || 'document.pdf';
  const safe = trimmed.replace(/[^a-zA-Z0-9._\-() ]/g, '_').slice(0, 120);
  return safe.toLowerCase().endsWith('.pdf') ? safe : `${safe}.pdf`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function filterSchoolsAlphabetically<T extends { name: string; tan: string }>(
  items: T[],
  query: string
): T[] {
  const sorted = [...items].sort((a, b) =>
    a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
  );
  const q = query.trim().toLowerCase();
  if (!q) return sorted;
  const compact = q.replace(/\s+/g, '');
  return sorted.filter(
    (s) =>
      s.name.toLowerCase().includes(q) ||
      s.tan.toLowerCase().includes(compact)
  );
}

export function computeAdminKpis(params: {
  totalSchools: number;
  passwordStatus: Record<string, boolean>;
  status24Q: Record<string, Record<string, Record<string, QuarterRecord>>>;
  statusForm16: Record<string, Record<string, Form16Record>>;
  activeFy24Q: string;
  activeQuarter: string;
  activeFyForm16: string;
}): {
  totalSchools: number;
  passwordsUpdated: number;
  filed24Q: number;
  issuedForm16: number;
} {
  const { totalSchools, passwordStatus, status24Q, statusForm16, activeFy24Q, activeQuarter, activeFyForm16 } =
    params;

  let passwordsUpdated = 0;
  for (const val of Object.values(passwordStatus)) {
    if (val) passwordsUpdated++;
  }

  let filed24Q = 0;
  for (const tanData of Object.values(status24Q)) {
    if (tanData?.[activeFy24Q]?.[activeQuarter]?.filed) {
      filed24Q++;
    }
  }

  let issuedForm16 = 0;
  for (const tanData of Object.values(statusForm16)) {
    if (tanData?.[activeFyForm16]?.issued) {
      issuedForm16++;
    }
  }

  return { totalSchools, passwordsUpdated, filed24Q, issuedForm16 };
}

export function isValidPdfHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  // "%PDF-" in ASCII: 37, 80, 68, 70, 45
  return (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}
