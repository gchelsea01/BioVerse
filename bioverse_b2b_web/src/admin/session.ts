// Admin session lives in sessionStorage only (cleared when the tab closes).
// Never localStorage: admin tokens must not outlive the browser tab.
import { isAdminRole, type AdminRole } from './roles';

export const SESSION_KEY = 'bioverse.admin.session';

export interface AdminSession {
  accessToken: string;
  refreshToken: string;
  role: AdminRole;
  email: string;
  expiresAt: number;
}

function store(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

export function loadSession(): AdminSession | null {
  const s = store();
  if (!s) return null;
  try {
    const raw = s.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminSession>;
    if (!parsed.accessToken || !isAdminRole(parsed.role)) return null;
    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken || '',
      role: parsed.role,
      email: parsed.email || '',
      expiresAt: Number(parsed.expiresAt) || 0,
    };
  } catch {
    return null;
  }
}

export function saveSession(session: AdminSession): void {
  store()?.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  store()?.removeItem(SESSION_KEY);
}

/** Reads a claim from a JWT payload for display only (never for access decisions). */
export function decodeJwtClaim(token: string, claim: string): string | undefined {
  try {
    const part = token.split('.')[1];
    if (!part) return undefined;
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as Record<string, unknown>;
    const v = payload[claim];
    return typeof v === 'string' ? v : undefined;
  } catch {
    return undefined;
  }
}

export interface AdminAuthResponse {
  access_token: string;
  refresh_token: string;
  token_type?: string;
  expires_in: number;
  admin_role: string;
}

export function sessionFromAuth(res: AdminAuthResponse, fallbackEmail = ''): AdminSession | null {
  if (!isAdminRole(res.admin_role)) return null;
  return {
    accessToken: res.access_token,
    refreshToken: res.refresh_token || '',
    role: res.admin_role,
    email: decodeJwtClaim(res.access_token, 'email') || fallbackEmail,
    expiresAt: Date.now() + (Number(res.expires_in) || 900) * 1000,
  };
}
