export const BOOTSTRAP_ADMIN_EMAIL = 'samebrewing.coffehouse@gmail.com';
export const BOOTSTRAP_ADMIN_NAME = 'Gintar Tubagus';
export const BOOTSTRAP_ADMIN_NIP = '199008252025211133';
export const PRIMARY_WORKSPACE_ID = 'primary';
export const UNASSIGNED_WORKSPACE_ID = 'unassigned';

export function isSuperAdminEmail(email?: string | null): boolean {
  return (email || '').trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
}

export function normalizeWorkspaceId(raw?: unknown): string {
  if (typeof raw !== 'string') return PRIMARY_WORKSPACE_ID;
  const trimmed = raw.trim();
  if (!trimmed || !/^[a-zA-Z0-9_\-]{1,128}$/.test(trimmed)) {
    return PRIMARY_WORKSPACE_ID;
  }
  return trimmed;
}

export function generateWorkspaceId(): string {
  return `ws-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const AUTO_LOGOUT_HOUR_OPTIONS = [1, 2, 3, 4, 6, 8] as const;
export type AutoLogoutHours = (typeof AUTO_LOGOUT_HOUR_OPTIONS)[number];
export const DEFAULT_AUTO_LOGOUT_HOURS: AutoLogoutHours = 2;
export const INACTIVITY_WARNING_MS = 2 * 60 * 1000; // 2 menit sebelum otomatis logout

const STORAGE_KEY_TIMEOUT_HOURS = 'bosp_auto_logout_hours';
const STORAGE_KEY_LAST_ACTIVITY = 'bosp_last_activity_at';
export const STORAGE_KEY_LOGOUT_SIGNAL = 'bosp_logout_signal';

export function normalizeNip(raw: string): string {
  return (raw || '').replace(/\D+/g, '').trim();
}

export function sanitizeNipForStorage(raw: string): string {
  return (raw || '')
    .replace(/[^0-9 -]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
}

export function normalizePersonName(raw: string): string {
  return (raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function formatNipDisplay(raw?: string): string {
  const clean = sanitizeNipForStorage(raw || '');
  return clean || '-';
}

export function isValidAutoLogoutHours(value: number): value is AutoLogoutHours {
  return (AUTO_LOGOUT_HOUR_OPTIONS as readonly number[]).includes(value);
}

export function getStoredAutoLogoutHours(): AutoLogoutHours {
  if (typeof window === 'undefined') return DEFAULT_AUTO_LOGOUT_HOURS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_TIMEOUT_HOURS);
    const parsed = Number(raw);
    if (isValidAutoLogoutHours(parsed)) {
      return parsed;
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_AUTO_LOGOUT_HOURS;
}

export function setStoredAutoLogoutHours(hours: AutoLogoutHours): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_TIMEOUT_HOURS, String(hours));
  } catch {
    // Ignore storage access errors
  }
}

export function readLastActivityAt(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_LAST_ACTIVITY);
    if (!raw) return null;
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0 && parsed <= Date.now() + 60_000) {
      return parsed;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

export function writeLastActivityAt(timestamp = Date.now()): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_LAST_ACTIVITY, String(timestamp));
  } catch {
    // Ignore storage access errors
  }
}

export function clearLastActivityAt(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY_LAST_ACTIVITY);
  } catch {
    // Ignore storage access errors
  }
}

export function broadcastLogoutSignal(timestamp = Date.now()): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_LOGOUT_SIGNAL, String(timestamp));
  } catch {
    // Ignore storage access errors
  }
}

export function formatCountdownMmSs(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export { STORAGE_KEY_LAST_ACTIVITY, STORAGE_KEY_TIMEOUT_HOURS };
