import { AdminApiClient, normalizeUnits } from '../api/client';
import { ApiProblem } from '../api/problem';
import type { AdminSession } from '../session';

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const base: AdminSession = {
  accessToken: 'old',
  refreshToken: 'r1',
  role: 'super_admin',
  email: 'a@b.c',
  expiresAt: 0,
};

describe('admin API client', () => {
  it('refreshes once on 401 and retries with the new token', async () => {
    let session = { ...base };
    const fetchMock = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      const u = String(url);
      if (u.endsWith('/admin/auth/refresh')) {
        expect(JSON.parse(String(init?.body))).toEqual({ refresh_token: 'r1' });
        return json(200, { access_token: 'new', refresh_token: 'r2', expires_in: 900, admin_role: 'super_admin' });
      }
      const auth = (init?.headers as Record<string, string>).Authorization;
      return auth === 'Bearer new' ? json(200, []) : json(401, { status: 401, code: 'UNAUTHORIZED' });
    });
    const refreshed = vi.fn((s: AdminSession) => {
      session = s;
    });
    const client = new AdminApiClient({
      baseUrl: 'http://api/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
      getSession: () => session,
      onSessionRefreshed: refreshed,
    });
    await expect(client.listZones()).resolves.toEqual([]);
    expect(refreshed).toHaveBeenCalledTimes(1);
    expect(session.refreshToken).toBe('r2');
  });

  it('expires the session when refresh fails', async () => {
    const fetchMock = vi.fn(async () => json(401, { status: 401, code: 'UNAUTHORIZED', detail: 'expired' }));
    const expired = vi.fn();
    const client = new AdminApiClient({
      baseUrl: 'http://api/v1',
      fetchImpl: fetchMock as unknown as typeof fetch,
      getSession: () => base,
      onSessionExpired: expired,
    });
    const err = await client.listZones().catch((e) => e);
    expect(err).toBeInstanceOf(ApiProblem);
    expect(err.code).toBe('SESSION_EXPIRED');
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it('does not treat a wrong MFA code as an expired session', async () => {
    const fetchMock = vi.fn(async () => json(401, { status: 401, code: 'INVALID_TOTP', detail: 'Invalid TOTP verification code.' }));
    const expired = vi.fn();
    const client = new AdminApiClient({ baseUrl: 'http://api/v1', fetchImpl: fetchMock as unknown as typeof fetch, onSessionExpired: expired });
    const err = await client.verifyMfa('tok', '123456').catch((e) => e);
    expect(err.code).toBe('INVALID_TOTP');
    expect(expired).not.toHaveBeenCalled();
  });

  it('follows next_cursor for the admin project list', async () => {
    const fetchMock = vi.fn(async (url: RequestInfo | URL) => {
      const u = String(url);
      if (u.includes('cursor=p2')) return json(200, { items: [{ id: 'p3' }], next_cursor: null });
      return json(200, { items: [{ id: 'p1' }, { id: 'p2' }], next_cursor: 'p2' });
    });
    const client = new AdminApiClient({ baseUrl: 'http://api/v1', fetchImpl: fetchMock as unknown as typeof fetch, getSession: () => base });
    const list = await client.listAdminProjects();
    expect(list.map((p) => p.id)).toEqual(['p1', 'p2', 'p3']);
    expect(String(fetchMock.mock.calls[0][0])).toBe('http://api/v1/admin/conservation/projects?limit=50');
  });

  it('normalizes the adopted unit list (backend contract and older shapes)', () => {
    expect(
      normalizeUnits({
        items: [
          {
            id: 'f1',
            kind: 'coral_fragment',
            label: 'Nemo',
            unit_code: 'CF-SLM-04A-0001',
            category: 'coral',
            ecosystem: 'marine_coral',
            status: 'planted',
            quantity: 1,
            planted_at: '2026-09-01T00:00:00Z',
            owner_display_name: 'Rina',
            owner_email_masked: 'r***@mail.com',
            milestone_months_with_media: [3, 1],
          },
          { id: 'd1', kind: 'donation', unit_code: 'MNG-1a2b3c4d', category: 'mangrove', status: 'paid', quantity: 5, milestone_months_with_media: [] },
          { id: 'f2', fragment_code: 'CF-OLD', lifecycle_status: 'adopted', completed_months: [{ milestone_month: 6 }] },
          { nope: true },
        ],
        total: 3,
        limit: 50,
        offset: 0,
      }),
    ).toEqual([
      { id: 'f1', kind: 'coral_fragment', label: 'Nemo', quantity: 1, owner: 'Rina', ecosystem: 'marine_coral', status: 'planted', plantedAt: '2026-09-01T00:00:00Z', completedMonths: [1, 3] },
      { id: 'd1', kind: 'donation', label: 'MNG-1a2b3c4d', quantity: 5, owner: '', ecosystem: 'mangrove', status: 'paid', plantedAt: null, completedMonths: [] },
      { id: 'f2', kind: 'coral_fragment', label: 'CF-OLD', quantity: 1, owner: '', ecosystem: '', status: 'adopted', plantedAt: null, completedMonths: [6] },
    ]);
    expect(normalizeUnits(null)).toEqual([]);
  });

  it('pages through the unit list with limit and offset', async () => {
    const fetchMock = vi.fn(async (url: RequestInfo | URL) => {
      const offset = Number(new URL(String(url)).searchParams.get('offset'));
      const count = offset === 0 ? 50 : 7;
      return json(200, {
        items: Array.from({ length: count }, (_, i) => ({ id: `u${offset + i}`, kind: 'coral_fragment' })),
        total: 57,
        limit: 50,
        offset,
      });
    });
    const client = new AdminApiClient({ baseUrl: 'http://api/v1', fetchImpl: fetchMock as unknown as typeof fetch, getSession: () => base });
    const units = await client.listProjectUnits('p1');
    expect(units).toHaveLength(57);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0][0])).toBe('http://api/v1/admin/conservation/projects/p1/fragments?limit=50&offset=0');
  });

  it('reports a missing fragments route as a 404 problem', async () => {
    const fetchMock = vi.fn(async () => new Response('404 page not found\n', { status: 404 }));
    const client = new AdminApiClient({ baseUrl: 'http://api/v1', fetchImpl: fetchMock as unknown as typeof fetch, getSession: () => base });
    const err = await client.listProjectUnits('p1').catch((e) => e);
    expect(err).toBeInstanceOf(ApiProblem);
    expect(err.status).toBe(404);
    // No problem body: the page treats this as "unit list not available yet".
    expect(err.body).toBeUndefined();
  });

  it('keeps the problem body for an unknown project 404', async () => {
    const fetchMock = vi.fn(async () => json(404, { status: 404, code: 'NOT_FOUND', detail: 'Conservation project not found.' }));
    const client = new AdminApiClient({ baseUrl: 'http://api/v1', fetchImpl: fetchMock as unknown as typeof fetch, getSession: () => base });
    const err = await client.listProjectUnits('p1').catch((e) => e);
    expect(err.body).toBeDefined();
    expect(err.detail).toBe('Conservation project not found.');
  });
});
