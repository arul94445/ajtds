export type UserRole = 'admin' | 'user';

export type QuarterId = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export type FinancialYear24Q = 'FY 2026–27' | 'FY 2025–26';
export type FinancialYearForm16 = 'FY 2026–27' | 'FY 2025–26' | 'FY 2024–25';

export type Form16Part = 'partA' | 'partB';

export interface School {
  id: string;
  name: string;
  tan: string;
}

export interface PdfMeta {
  id: string;
  fileName: string;
  size: number;
  uploadedAt: string;
  mimeType: 'application/pdf';
}

export interface QuarterRecord {
  filed: boolean;
  files: PdfMeta[]; // Max 2 PDFs per school/FY/quarter
  updatedAt?: string;
}

export interface Form16Record {
  issued: boolean;
  partA: PdfMeta | null;
  partB: PdfMeta | null;
  updatedAt?: string;
}

export interface AnnouncementItem {
  id: string;
  text: string;
  badge?: string;
  label?: string;
  createdAt: string;
}

export interface SupportNote {
  id: string;
  subject: string;
  message: string;
  schoolTan?: string;
  createdAt: string;
}

export interface AuthSession {
  role: UserRole;
  userId: string; // 'Arul' for admin, TAN for user
  schoolName?: string;
  mustChangePassword?: boolean;
  token: string;
  mode: 'cloud' | 'local';
}

export interface SchoolDirectoryRow {
  name: string;
  tan: string;
  district: string;
  passwordUpdated: boolean;
}

export interface PortalState {
  status24Q: Record<string, Record<string, Record<string, QuarterRecord>>>; // tan -> fy -> quarter -> record
  statusForm16: Record<string, Record<string, Form16Record>>; // tan -> fy -> record
  announcements: AnnouncementItem[];
  passwordStatus: Record<string, boolean>; // tan -> true if changed from default
  supportNotes: SupportNote[];
}

export interface UserPortalData {
  school: School;
  mustChangePassword: boolean;
  status24Q: Record<string, Record<string, QuarterRecord>>; // fy -> quarter -> record
  statusForm16: Record<string, Form16Record>; // fy -> record
  announcements: AnnouncementItem[];
}

export interface AccessibilitySettings {
  fontScale: number; // 0.85 to 1.35
  letterSpacing: number; // 0 to 0.12 em
  lineHeight: number; // 1.4 to 2.0
  darkMode: boolean;
  invertColors: boolean;
  highlightLinks: boolean;
  ttsEnabled: boolean;
  largeCursor: boolean;
  dimGraphics: boolean;
  saturation: 'normal' | 'low' | 'grayscale' | 'high';
}
