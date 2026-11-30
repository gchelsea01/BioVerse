const API_BASE =
  import.meta.env.VITE_API_BASE_URL || 'https://api.ourprojects.my.id/v1';

const TOKEN_KEY = 'bioverse_b2b_access_token';
const EMAIL_KEY = 'bioverse_b2b_email';

export interface BackendEsgReportDTO {
  id: string;
  company_id: string;
  fiscal_year: number;
  fiscal_quarter: number;
  auditor_status: string;
  chapter_pdf_url?: string | null;
  raw_dataset_csv_url?: string | null;
  created_at: string;
}

export interface BackendDashboardDTO {
  company_name?: string;
  ojk_ticker?: string;
  total_fragments_planted?: number;
  annual_fragment_target?: number;
  survival_rate_pct?: number;
  pojk51_readiness_pct?: number;
  sroi_ratio?: string;
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredEmail(): string | null {
  return localStorage.getItem(EMAIL_KEY);
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EMAIL_KEY);
}

export async function loginB2B(
  email: string,
  password: string
): Promise<{ accessToken: string }> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(
      errBody?.message || errBody?.error || `Login failed (HTTP ${res.status})`
    );
  }

  const data = await res.json();
  const accessToken = data.access_token || data.token;
  if (!accessToken) {
    throw new Error('No access token returned by API');
  }
  localStorage.setItem(TOKEN_KEY, accessToken);
  localStorage.setItem(EMAIL_KEY, email);
  return { accessToken };
}

export async function fetchClientDashboard(
  token: string
): Promise<BackendDashboardDTO> {
  const res = await fetch(`${API_BASE}/b2b/dashboard`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Dashboard API returned HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchClientReports(
  token: string
): Promise<BackendEsgReportDTO[]> {
  const res = await fetch(`${API_BASE}/b2b/reports`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Reports API returned HTTP ${res.status}`);
  }
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}
