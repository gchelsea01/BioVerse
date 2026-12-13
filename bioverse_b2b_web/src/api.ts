import type {
  B2BContract,
  B2BInvoice,
  B2BPackage,
  BrandAssetsPortal,
  CompanyMember,
  CompanySettings,
  CorporateDashboard,
  EsgReport,
  ServiceRequest,
  SettingsResponse,
  VisualProof,
} from './types';

const DEFAULT_API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://api.ourprojects.my.id/v1';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export class B2BApiClient {
  baseUrl: string;
  token: string | null;

  constructor(baseUrl = DEFAULT_API_BASE, token: string | null = null) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.token = token;
  }

  private headers(extra?: Record<string, string>): Record<string, string> {
    const h: Record<string, string> = { ...extra };
    if (this.token) {
      h['Authorization'] = `Bearer ${this.token}`;
    }
    return h;
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: this.headers({
        'Content-Type': 'application/json',
        ...(init.headers as Record<string, string> | undefined),
      }),
    });
    if (!res.ok) {
      let msg = `Request failed (${res.status})`;
      try {
        const body = await res.json();
        msg = body.message || body.error || msg;
      } catch {
        // ignore parse errors
      }
      throw new ApiError(res.status, msg);
    }
    return (await res.json()) as T;
  }

  async login(email: string, password: string): Promise<{ access_token: string; user?: { full_name?: string; email?: string } }> {
    const data = await this.request<{ access_token: string; user?: { full_name?: string; email?: string } }>(
      '/app/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password, device_info: 'b2b-web' }),
      },
    );
    this.token = data.access_token;
    return data;
  }

  getDashboard(): Promise<CorporateDashboard> {
    return this.request<CorporateDashboard>('/b2b/dashboard');
  }

  getVisualProof(month?: number): Promise<VisualProof> {
    const q = month ? `?month=${month}` : '';
    return this.request<VisualProof>(`/b2b/visual-proof${q}`);
  }

  getReports(): Promise<EsgReport[]> {
    return this.request<EsgReport[]>('/b2b/reports');
  }

  generateReport(title: string, fiscal_year: number, fiscal_quarter: number): Promise<EsgReport> {
    return this.request<EsgReport>('/b2b/reports/generate', {
      method: 'POST',
      body: JSON.stringify({ title, fiscal_year, fiscal_quarter }),
    });
  }

  getBrandAssets(): Promise<BrandAssetsPortal> {
    return this.request<BrandAssetsPortal>('/b2b/brand-assets');
  }

  createServiceRequest(spider_frame_id: string, request_type: string, scheduled_date?: string): Promise<ServiceRequest> {
    return this.request<ServiceRequest>('/b2b/service-requests', {
      method: 'POST',
      body: JSON.stringify({ spider_frame_id, request_type, scheduled_date }),
    });
  }

  getSettings(): Promise<SettingsResponse> {
    return this.request<SettingsResponse>('/b2b/settings');
  }

  updateSettings(patch: Partial<CompanySettings>): Promise<CompanySettings> {
    return this.request<CompanySettings>('/b2b/settings', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  }

  getMembers(): Promise<{ items: CompanyMember[] }> {
    return this.request<{ items: CompanyMember[] }>('/b2b/members');
  }

  inviteMember(full_name: string, email: string, role: string, permission: string): Promise<CompanyMember> {
    return this.request<CompanyMember>('/b2b/members', {
      method: 'POST',
      body: JSON.stringify({ full_name, email, role, permission }),
    });
  }

  getContracts(): Promise<{ items: B2BContract[] }> {
    return this.request<{ items: B2BContract[] }>('/b2b/contracts');
  }

  getInvoices(): Promise<{ items: B2BInvoice[] }> {
    return this.request<{ items: B2BInvoice[] }>('/b2b/invoices');
  }

  getPackages(): Promise<{ items: B2BPackage[] }> {
    return this.request<{ items: B2BPackage[] }>('/b2b/packages');
  }

  updateReportAuditorStatus(reportId: string, auditor_status: string): Promise<EsgReport> {
    return this.request<EsgReport>(`/b2b/reports/${encodeURIComponent(reportId)}/auditor-status`, {
      method: 'PATCH',
      body: JSON.stringify({ auditor_status }),
    });
  }

  async downloadFile(path: string, filename: string): Promise<void> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      headers: this.headers(),
    });
    if (!res.ok) {
      throw new ApiError(res.status, `Download failed (${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
}
