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

export interface BackendSROIDTO {
  total_investment_usd: string;
  estimated_ecosystem_value_usd: string;
  estimated_social_value_usd: string;
  total_impact_value_usd: string;
  sroi_ratio: number;
  target_sroi_ratio: number;
  target_attainment_pct: number;
  estimated_co2_offset_kg: number;
  local_jobs_supported: number;
  total_units_tracked: number;
  active_frames_count: number;
  survival_rate_pct: number;
}

export interface BackendDashboardDTO {
  company_id?: string;
  legal_name?: string;
  company_name?: string;
  ojk_ticker?: string;
  annual_fragment_target?: number;
  total_sponsored_quota?: number;
  used_sponsored_quota?: number;
  remaining_quota?: number;
  total_fragments_planted?: number;
  survival_rate_pct?: number;
  pojk51_readiness_pct?: number;
  sroi_ratio?: string;
  sroi?: BackendSROIDTO | null;
}

export interface BackendESGMetricDTO {
  id: string;
  fiscal_year: number;
  fiscal_quarter: number;
  indicator_name: string;
  unit: string;
  baseline_value: string | number;
  current_value: string | number;
  target_value: string | number;
  variance_percentage: string | number;
  status: string;
}

export interface BackendContractDTO {
  id: string;
  company_id: string;
  package_id: string;
  package_name?: string;
  status: string;
  currency_code: string;
  contract_value: string | number;
  start_date: string;
  end_date: string;
  auto_renew: boolean;
  created_at: string;
}

export interface BackendInvoiceDTO {
  id: string;
  invoice_number: string;
  company_id: string;
  contract_id: string;
  sponsored_frames_count: number;
  sponsored_fragments_count: number;
  currency_code: string;
  total_amount: string | number;
  settlement_currency_code: string;
  settlement_amount: string | number;
  payment_method: string;
  payment_provider: string;
  status: string;
  due_date: string;
  paid_at?: string | null;
  created_at: string;
}

export interface BackendMemberDTO {
  id: string;
  company_id: string;
  full_name: string;
  invited_email: string;
  role: string;
  permission: string;
  is_accepted: boolean;
}

export interface BackendCompanySettingsDTO {
  id: string;
  legal_name: string;
  idx_ojk_ticker?: string | null;
  vector_logo_url?: string | null;
  pic_name?: string;
  work_email?: string;
  contact_phone?: string;
  mandatory_framework?: string;
  biodiversity_standard?: string;
  reporting_frequency?: string;
  export_format?: string;
  external_auditor_direct_access?: boolean;
  annual_fragment_target?: number;
  target_sroi_ratio?: string | number;
  default_plaque_inscription_text?: string | null;
  public_transparency_feed_enabled?: boolean;
  send_monthly_cleaning_cert?: boolean;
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

async function parseError(res: Response, fallback: string): Promise<string> {
  const errBody = await res.json().catch(() => ({}));
  return (
    errBody?.detail ||
    errBody?.message ||
    errBody?.error ||
    `${fallback} (HTTP ${res.status})`
  );
}

export async function loginB2B(
  email: string,
  password: string
): Promise<{ accessToken: string }> {
  const res = await fetch(`${API_BASE}/app/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    throw new Error(await parseError(res, 'Login failed'));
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
    throw new Error(await parseError(res, 'Dashboard API failed'));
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
    throw new Error(await parseError(res, 'Reports API failed'));
  }
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export async function generateClientReport(
  token: string,
  payload: { title?: string; fiscal_year: number; fiscal_quarter: number }
): Promise<{
  report: BackendEsgReportDTO;
  download_urls: { pdf: string; csv: string; zip: string };
}> {
  const res = await fetch(`${API_BASE}/b2b/reports/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Generate ESG report failed'));
  }
  return res.json();
}

async function triggerAuthenticatedDownload(
  url: string,
  token: string,
  fallbackFilename: string
): Promise<void> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Download failed'));
  }
  const blob = await res.blob();
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objUrl;
  a.download = fallbackFilename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objUrl);
}

export async function downloadClientReportFile(
  token: string,
  reportId: string,
  format: 'pdf' | 'csv' | 'zip' = 'pdf'
): Promise<void> {
  await triggerAuthenticatedDownload(
    `${API_BASE}/b2b/reports/${encodeURIComponent(reportId)}/download?format=${format}`,
    token,
    `bioverse-esg-report-${reportId.slice(0, 8)}.${format}`
  );
}

export async function fetchClientMetrics(
  token: string,
  fiscalYear?: number
): Promise<{ sroi?: BackendSROIDTO; items: BackendESGMetricDTO[] }> {
  const q = fiscalYear ? `?fiscal_year=${fiscalYear}` : '';
  const res = await fetch(`${API_BASE}/b2b/metrics${q}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Metrics API failed'));
  }
  return res.json();
}

export async function downloadClientMetricsCSV(token: string): Promise<void> {
  await triggerAuthenticatedDownload(
    `${API_BASE}/b2b/metrics/export`,
    token,
    'bioverse-esg-metrics.csv'
  );
}

export async function downloadClientMediaArchive(token: string): Promise<void> {
  await triggerAuthenticatedDownload(
    `${API_BASE}/b2b/media-archive.zip`,
    token,
    'bioverse-media-archive.zip'
  );
}

export async function downloadClientPRKit(token: string): Promise<void> {
  await triggerAuthenticatedDownload(
    `${API_BASE}/b2b/pr-kit`,
    token,
    'bioverse-pr-kit.zip'
  );
}

export async function fetchClientSettings(
  token: string
): Promise<BackendCompanySettingsDTO> {
  const res = await fetch(`${API_BASE}/b2b/settings`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Settings API failed'));
  }
  return res.json();
}

export async function updateClientSettings(
  token: string,
  payload: Record<string, unknown>
): Promise<BackendCompanySettingsDTO> {
  const res = await fetch(`${API_BASE}/b2b/settings`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Update settings failed'));
  }
  return res.json();
}

export async function fetchClientMembers(
  token: string
): Promise<BackendMemberDTO[]> {
  const res = await fetch(`${API_BASE}/b2b/members`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Members API failed'));
  }
  const data = await res.json();
  return Array.isArray(data) ? data : data?.items || [];
}

export async function inviteClientMember(
  token: string,
  payload: {
    full_name: string;
    email: string;
    role: 'corporate_admin' | 'esg_manager' | 'finance' | 'external_auditor' | 'viewer';
    permission?: 'view_only' | 'edit' | 'sign_off' | 'admin';
  }
): Promise<BackendMemberDTO> {
  const res = await fetch(`${API_BASE}/b2b/members`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Invite member failed'));
  }
  return res.json();
}

export async function fetchClientContracts(
  token: string
): Promise<BackendContractDTO[]> {
  const res = await fetch(`${API_BASE}/b2b/contracts`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Contracts API failed'));
  }
  const data = await res.json();
  return Array.isArray(data) ? data : data?.items || [];
}

export async function fetchClientInvoices(
  token: string
): Promise<BackendInvoiceDTO[]> {
  const res = await fetch(`${API_BASE}/b2b/invoices`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Invoices API failed'));
  }
  const data = await res.json();
  return Array.isArray(data) ? data : data?.items || [];
}

export interface BackendAdminSubmissionDTO {
  id: string;
  mission_id: string;
  mission_title?: string;
  user_name?: string;
  user_email?: string;
  photo_url?: string;
  status: 'needs_review' | 'pending' | 'verified' | 'rejected';
  submitted_at: string;
  rejection_reason?: string | null;
}

export async function fetchAdminSubmissions(
  token: string,
  status = 'needs_review'
): Promise<BackendAdminSubmissionDTO[]> {
  const res = await fetch(
    `${API_BASE}/admin/gamification/submissions?status=${encodeURIComponent(status)}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) {
    throw new Error(await parseError(res, 'Admin submissions API failed'));
  }
  const data = await res.json();
  return Array.isArray(data) ? data : data?.items || [];
}

export async function reviewAdminSubmission(
  token: string,
  submissionId: string,
  decision: 'approve' | 'reject',
  rejectionReason?: string
): Promise<void> {
  const res = await fetch(
    `${API_BASE}/admin/gamification/submissions/${encodeURIComponent(submissionId)}/review`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        decision,
        ...(rejectionReason ? { rejection_reason: rejectionReason } : {}),
      }),
    }
  );
  if (!res.ok) {
    throw new Error(await parseError(res, 'Review failed'));
  }
}
