import { ApiProblem, networkProblem, parseProblem } from './problem';
import type {
  AdoptedUnit,
  AuditLogEntry,
  CreateProjectInput,
  MediaEvidenceInput,
  MfaSetup,
  MissionSubmission,
  NewsArticle,
  NewsInput,
  PresignRequest,
  PresignResult,
  Project,
  ProjectIncident,
  ProjectPage,
  ReportIncidentInput,
  ReviewResult,
  SpiderFrame,
  StoredProject,
  SubmissionStatus,
  UpdateProjectInput,
  Zone,
  ZoneInput,
} from './types';
import { sessionFromAuth, type AdminAuthResponse, type AdminSession } from '../session';

export const DEFAULT_ADMIN_API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://api.ourprojects.my.id/v1';

export interface AdminClientOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  getSession?: () => AdminSession | null;
  onSessionRefreshed?: (session: AdminSession) => void;
  onSessionExpired?: () => void;
}

interface RequestOptions {
  auth?: boolean;
  token?: string;
  retryOn401?: boolean;
}

export class AdminApiClient {
  readonly baseUrl: string;
  private fetchImpl: typeof fetch;
  private getSession: () => AdminSession | null;
  private onSessionRefreshed?: (session: AdminSession) => void;
  private onSessionExpired?: () => void;
  private refreshing: Promise<AdminSession | null> | null = null;

  constructor(opts: AdminClientOptions = {}) {
    this.baseUrl = (opts.baseUrl || DEFAULT_ADMIN_API_BASE).replace(/\/+$/, '');
    this.fetchImpl = opts.fetchImpl || ((input, init) => fetch(input, init));
    this.getSession = opts.getSession || (() => null);
    this.onSessionRefreshed = opts.onSessionRefreshed;
    this.onSessionExpired = opts.onSessionExpired;
  }

  /** Raw fetch used by uploads (presigned PUT goes to storage, not the API). */
  get fetcher(): typeof fetch {
    return this.fetchImpl;
  }

  async request<T>(method: string, path: string, body?: unknown, opts: RequestOptions = {}): Promise<T> {
    const auth = opts.auth !== false;
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const token = opts.token ?? (auth ? this.getSession()?.accessToken : undefined);
    if (auth && token) headers.Authorization = `Bearer ${token}`;

    let res: Response;
    try {
      res = await this.fetchImpl(`${this.baseUrl}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (err) {
      throw networkProblem(err);
    }

    if (res.status === 401 && auth && !opts.token && opts.retryOn401 !== false) {
      const refreshed = await this.refreshSession();
      if (refreshed) {
        return this.request<T>(method, path, body, { ...opts, retryOn401: false });
      }
      this.onSessionExpired?.();
      throw new ApiProblem({ status: 401, code: 'SESSION_EXPIRED', detail: 'Your session expired. Sign in again.' });
    }
    if (res.status === 401 && auth && !opts.token) {
      this.onSessionExpired?.();
      throw new ApiProblem({ status: 401, code: 'SESSION_EXPIRED', detail: 'Your session expired. Sign in again.' });
    }

    if (!res.ok) throw await parseProblem(res);
    if (res.status === 204) return undefined as T;
    const text = await res.text();
    if (!text) return undefined as T;
    try {
      return JSON.parse(text) as T;
    } catch {
      return text as unknown as T;
    }
  }

  /** Rotates the refresh token once; concurrent 401s share a single refresh call. */
  private refreshSession(): Promise<AdminSession | null> {
    const current = this.getSession();
    if (!current?.refreshToken) return Promise.resolve(null);
    if (!this.refreshing) {
      this.refreshing = (async () => {
        try {
          const res = await this.request<AdminAuthResponse>(
            'POST',
            '/admin/auth/refresh',
            { refresh_token: current.refreshToken },
            { auth: false },
          );
          const next = sessionFromAuth(res, current.email);
          if (next) this.onSessionRefreshed?.(next);
          return next;
        } catch {
          return null;
        } finally {
          setTimeout(() => {
            this.refreshing = null;
          }, 0);
        }
      })();
    }
    return this.refreshing;
  }

  // ---- Auth ----
  login(email: string, password: string, totpCode?: string): Promise<AdminAuthResponse> {
    const body: Record<string, string> = { email: email.trim(), password };
    if (totpCode) body.totp_code = totpCode.trim();
    return this.request('POST', '/admin/auth/login', body, { auth: false });
  }

  /** Called with the fresh token before the session is saved (MFA not set up yet). */
  setupMfa(token: string): Promise<MfaSetup> {
    return this.request('POST', '/admin/auth/mfa/setup', {}, { token });
  }

  verifyMfa(token: string, code: string): Promise<{ success: boolean; message?: string }> {
    return this.request('POST', '/admin/auth/mfa/verify', { totp_code: code.trim() }, { token });
  }

  async logout(): Promise<void> {
    const s = this.getSession();
    if (!s) return;
    try {
      await this.request('POST', '/admin/auth/logout', { refresh_token: s.refreshToken }, { retryOn401: false });
    } catch {
      // Signing out locally is enough if the API call fails.
    }
  }

  // ---- Projects ----
  /** Every status (draft, closed...). Follows next_cursor until done. Roles: super_admin, operations. */
  async listAdminProjects(): Promise<Project[]> {
    return this.collectPages('/admin/conservation/projects');
  }

  /** Public list: only projects open for donation. */
  async listPublicProjects(): Promise<Project[]> {
    return this.collectPages('/app/conservation/projects', false);
  }

  private async collectPages(path: string, auth = true): Promise<Project[]> {
    const all: Project[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < 40; page++) {
      const q = `?limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
      const res: ProjectPage = await this.request<ProjectPage>('GET', `${path}${q}`, undefined, { auth });
      all.push(...(res?.items || []));
      cursor = res?.next_cursor || null;
      if (!cursor) break;
    }
    return all;
  }

  getProject(id: string): Promise<Project> {
    return this.request('GET', `/app/conservation/projects/${encodeURIComponent(id)}`, undefined, { auth: false });
  }

  createProject(input: CreateProjectInput): Promise<StoredProject> {
    return this.request('POST', '/admin/conservation/projects', input);
  }

  updateProject(id: string, input: UpdateProjectInput): Promise<StoredProject> {
    return this.request('PUT', `/admin/conservation/projects/${encodeURIComponent(id)}`, input);
  }

  async listFrames(zoneId: string): Promise<SpiderFrame[]> {
    const res = await this.request<SpiderFrame[] | null>(
      'GET',
      `/admin/conservation/frames?zone_id=${encodeURIComponent(zoneId)}`,
    );
    return res || [];
  }

  /**
   * Adopted units of a project (coral fragments and mangrove/tree donations), all pages.
   * Throws ApiProblem 404 for an unknown project, or 404/405 without a problem body when the route is missing.
   */
  async listProjectUnits(projectId: string): Promise<AdoptedUnit[]> {
    const all: AdoptedUnit[] = [];
    const limit = 50;
    for (let offset = 0, page = 0; page < 40; page++, offset += limit) {
      const res = await this.request<unknown>(
        'GET',
        `/admin/conservation/projects/${encodeURIComponent(projectId)}/fragments?limit=${limit}&offset=${offset}`,
      );
      const items = normalizeUnits(res);
      all.push(...items);
      const total = res && typeof res === 'object' ? Number((res as { total?: unknown }).total) : NaN;
      const rawCount = Array.isArray(res)
        ? res.length
        : res && typeof res === 'object' && Array.isArray((res as { items?: unknown }).items)
          ? (res as { items: unknown[] }).items.length
          : 0;
      if (Array.isArray(res) || rawCount < limit || (Number.isFinite(total) && offset + rawCount >= total)) break;
    }
    return all;
  }

  // ---- Zones ----
  async listZones(): Promise<Zone[]> {
    const res = await this.request<Zone[] | { items: Zone[] } | null>('GET', '/admin/conservation/zones');
    if (Array.isArray(res)) return res;
    return res?.items || [];
  }

  createZone(input: ZoneInput): Promise<Zone> {
    return this.request('POST', '/admin/conservation/zones', zoneBody(input));
  }

  updateZone(id: string, input: ZoneInput): Promise<Zone> {
    return this.request('PUT', `/admin/conservation/zones/${encodeURIComponent(id)}`, zoneBody(input));
  }

  // ---- News ----
  async listNews(limit = 50): Promise<NewsArticle[]> {
    const res = await this.request<{ items: NewsArticle[] }>('GET', `/app/news?limit=${limit}`, undefined, {
      auth: false,
    });
    return res?.items || [];
  }

  createNews(input: NewsInput): Promise<NewsArticle> {
    return this.request('POST', '/admin/content/news', input);
  }

  updateNews(id: string, input: NewsInput): Promise<NewsArticle> {
    return this.request('PUT', `/admin/content/news/${encodeURIComponent(id)}`, input);
  }

  deleteNews(id: string): Promise<void> {
    return this.request('DELETE', `/admin/content/news/${encodeURIComponent(id)}`);
  }

  // ---- Uploads & field evidence ----
  presignUpload(input: PresignRequest): Promise<PresignResult> {
    return this.request('POST', '/admin/uploads/presign', input);
  }

  recordMedia(input: MediaEvidenceInput): Promise<Record<string, unknown>> {
    return this.request('POST', '/admin/fieldops/media', input);
  }

  // ---- Mission reviews ----
  async listSubmissions(status: SubmissionStatus, limit = 50, offset = 0): Promise<MissionSubmission[]> {
    const res = await this.request<MissionSubmission[] | { items: MissionSubmission[] } | null>(
      'GET',
      `/admin/gamification/submissions?status=${status}&limit=${limit}&offset=${offset}`,
    );
    if (Array.isArray(res)) return res;
    return res?.items || [];
  }

  reviewSubmission(id: string, decision: 'approve' | 'reject', rejectionReason?: string): Promise<ReviewResult> {
    return this.request('POST', `/admin/gamification/submissions/${encodeURIComponent(id)}/review`, {
      decision,
      rejection_reason: rejectionReason || '',
    });
  }

  // ---- Project incidents ----
  async listIncidents(projectId?: string): Promise<ProjectIncident[]> {
    const q = projectId ? `?project_id=${encodeURIComponent(projectId)}` : '';
    const res = await this.request<ProjectIncident[] | { items: ProjectIncident[] } | null>(
      'GET',
      `/admin/conservation/incidents${q}`,
    );
    if (Array.isArray(res)) return res;
    return res?.items || [];
  }

  reportIncident(input: ReportIncidentInput): Promise<ProjectIncident> {
    return this.request('POST', '/admin/conservation/incidents', input);
  }

  resolveIncident(id: string): Promise<ProjectIncident> {
    return this.request('PATCH', `/admin/conservation/incidents/${encodeURIComponent(id)}/resolve`, {});
  }

  // ---- Security & admin audit logs ----
  async listAuditLogs(params: { entity_type?: string; action?: string; limit?: number; offset?: number } = {}): Promise<AuditLogEntry[]> {
    const search = new URLSearchParams();
    if (params.entity_type?.trim()) search.set('entity_type', params.entity_type.trim());
    if (params.action?.trim()) search.set('action', params.action.trim());
    search.set('limit', String(params.limit ?? 50));
    search.set('offset', String(params.offset ?? 0));
    const res = await this.request<AuditLogEntry[] | { items: AuditLogEntry[] } | null>(
      'GET',
      `/admin/audit-logs?${search.toString()}`,
    );
    if (Array.isArray(res)) return res;
    return res?.items || [];
  }
}

function zoneBody(input: ZoneInput): Record<string, unknown> {
  const body: Record<string, unknown> = {
    name: input.name.trim(),
    region: input.region.trim(),
    province: input.province.trim(),
    ecosystem_type: input.ecosystem_type,
    allocation_type: input.allocation_type,
    latitude: input.latitude.trim(),
    longitude: input.longitude.trim(),
  };
  if (input.min_depth_meters?.trim()) body.min_depth_meters = input.min_depth_meters.trim();
  if (input.max_depth_meters?.trim()) body.max_depth_meters = input.max_depth_meters.trim();
  return body;
}

function str(v: unknown): string {
  return typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
}

/** Accepts an array or {items:[...]} and tolerates a few field names for each value. */
export function normalizeUnits(raw: unknown): AdoptedUnit[] {
  const list: unknown[] = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { items?: unknown }).items)
      ? ((raw as { items: unknown[] }).items)
      : [];
  return list
    .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object')
    .map((u) => {
      const monthsRaw =
        u.milestone_months_with_media ??
        u.completed_milestone_months ??
        u.completed_months ??
        u.milestones_completed ??
        u.completed_milestones ??
        [];
      let months: number[] = [];
      if (Array.isArray(monthsRaw)) {
        months = monthsRaw
          .map((m) => (typeof m === 'object' && m ? Number((m as { milestone_month?: unknown }).milestone_month) : Number(m)))
          .filter((m) => m === 1 || m === 3 || m === 6);
      }
      const id = str(u.id ?? u.coral_fragment_id ?? u.fragment_id);
      const category = str(u.category);
      const kind: AdoptedUnit['kind'] =
        u.kind === 'donation' || u.kind === 'coral_fragment'
          ? u.kind
          : category && category !== 'coral'
            ? 'donation'
            : 'coral_fragment';
      return {
        id,
        kind,
        label: str(u.label ?? u.unit_code ?? u.fragment_code ?? u.code ?? u.nickname) || id.slice(0, 8),
        quantity: Number(u.quantity) > 0 ? Number(u.quantity) : 1,
        owner: str(u.owner_display_name ?? u.owner_email_masked),
        ecosystem: str(u.ecosystem ?? u.category ?? u.ecosystem_type),
        status: str(u.status ?? u.lifecycle_status),
        plantedAt: str(u.planted_at) || null,
        completedMonths: Array.from(new Set(months)).sort((a, b) => a - b),
      };
    })
    .filter((u) => u.id);
}
