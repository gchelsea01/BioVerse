import { fireEvent, render, screen } from '@testing-library/react';
import { AdminApp } from '../AdminApp';
import { AdminApiClient } from '../api/client';
import { SESSION_KEY, saveSession } from '../session';

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json' },
  });
}

function token(claims: Record<string, unknown>) {
  const b64 = btoa(JSON.stringify(claims)).replace(/=+$/, '');
  return `h.${b64}.s`;
}

const authOk = {
  access_token: token({ email: 'ops@bioverse.local', role: 'operations' }),
  refresh_token: 'r',
  token_type: 'Bearer',
  expires_in: 900,
  admin_role: 'operations',
};

function makeClient(handler: (path: string, init?: RequestInit) => Response) {
  const fetchMock = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) =>
    handler(String(url).replace('http://api/v1', ''), init),
  );
  let session: ReturnType<typeof JSON.parse> = null;
  const client = new AdminApiClient({
    baseUrl: 'http://api/v1',
    fetchImpl: fetchMock as unknown as typeof fetch,
    getSession: () => {
      const raw = sessionStorage.getItem(SESSION_KEY);
      session = raw ? JSON.parse(raw) : null;
      return session;
    },
  });
  return { client, fetchMock };
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  window.history.replaceState(null, '', '/admin');
});

describe('admin login', () => {
  it('asks for a code when MFA is on and keeps the token in sessionStorage only', async () => {
    const { client, fetchMock } = makeClient((path, init) => {
      if (path === '/admin/auth/login') {
        const body = JSON.parse(String(init?.body));
        if (!body.totp_code) return json(401, { status: 401, code: 'MFA_REQUIRED', detail: 'TOTP required' });
        if (body.totp_code === '111111') return json(401, { status: 401, code: 'INVALID_TOTP', detail: 'bad' });
        return json(200, authOk);
      }
      if (path.startsWith('/admin/conservation/projects')) return json(200, { items: [], next_cursor: null });
      return json(404, {});
    });
    render(<AdminApp client={client} />);

    fireEvent.change(screen.getByLabelText('Work email'), { target: { value: 'ops@bioverse.local' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'test-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    const code = await screen.findByLabelText('Authentication code');
    fireEvent.change(code, { target: { value: '111111' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify and sign in' }));
    expect(await screen.findByText(/That code didn't work/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Authentication code'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify and sign in' }));

    expect(await screen.findByRole('heading', { name: 'Donation projects' })).toBeInTheDocument();
    const stored = JSON.parse(sessionStorage.getItem(SESSION_KEY) || '{}');
    expect(stored.role).toBe('operations');
    expect(stored.email).toBe('ops@bioverse.local');
    expect(localStorage.length).toBe(0);
    expect(fetchMock.mock.calls.filter((c) => String(c[0]).endsWith('/admin/auth/login'))).toHaveLength(3);
  });

  it('walks through MFA setup when the account has no MFA yet', async () => {
    const { client } = makeClient((path, init) => {
      if (path === '/admin/auth/login') return json(200, authOk);
      if (path === '/admin/auth/mfa/setup') {
        expect((init?.headers as Record<string, string>).Authorization).toBe(`Bearer ${authOk.access_token}`);
        return json(200, { secret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP', qr_code_uri: 'otpauth://totp/BioVerse:ops?secret=JBSW', account: 'ops@bioverse.local' });
      }
      if (path === '/admin/auth/mfa/verify') return json(200, { success: true });
      if (path.startsWith('/admin/conservation/projects')) return json(200, { items: [], next_cursor: null });
      return json(404, {});
    });
    render(<AdminApp client={client} />);
    fireEvent.change(screen.getByLabelText('Work email'), { target: { value: 'ops@bioverse.local' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'test-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Set up two-step sign-in')).toBeInTheDocument();
    expect(screen.getByTestId('mfa-secret').textContent).toBe('JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP');
    // Nothing is stored until the code is verified.
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();

    fireEvent.change(screen.getByLabelText('Code from your app'), { target: { value: '654321' } });
    fireEvent.click(screen.getByRole('button', { name: 'Turn on and sign in' }));
    expect(await screen.findByRole('heading', { name: 'Donation projects' })).toBeInTheDocument();
    expect(sessionStorage.getItem(SESSION_KEY)).not.toBeNull();
  });

  it('explains a locked account and how to unlock it', async () => {
    const { client } = makeClient(() =>
      json(401, { status: 401, code: 'ACCOUNT_LOCKED', detail: 'Admin account is temporarily locked' }),
    );
    render(<AdminApp client={client} />);
    fireEvent.change(screen.getByLabelText('Work email'), { target: { value: 'ops@bioverse.local' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(/locked after too many failed sign-ins/)).toHaveTextContent('adminctl unlock');
  });

  it('says the password is wrong on a plain 401', async () => {
    const { client } = makeClient(() => json(401, { status: 401, code: 'UNAUTHORIZED', detail: 'Invalid admin credentials.' }));
    render(<AdminApp client={client} />);
    fireEvent.change(screen.getByLabelText('Work email'), { target: { value: 'ops@bioverse.local' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('The email or password is wrong.')).toBeInTheDocument();
  });
});

describe('role based navigation', () => {
  it('shows only news to a content admin and guards other routes', async () => {
    saveSession({ accessToken: 't', refreshToken: 'r', role: 'content', email: 'c@bioverse.local', expiresAt: Date.now() + 60000 });
    window.history.replaceState(null, '', '/admin/projects');
    const { client } = makeClient((path) => {
      if (path.startsWith('/app/news')) return json(200, { items: [], next_cursor: null });
      return json(403, { status: 403, code: 'FORBIDDEN' });
    });
    render(<AdminApp client={client} />);
    expect(screen.getByText("Your role can't open this page")).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Admin navigation' });
    expect(nav).toHaveTextContent('News');
    expect(nav).not.toHaveTextContent('Projects');

    fireEvent.click(screen.getByRole('button', { name: 'Go to my pages' }));
    expect(await screen.findByText('No articles yet')).toBeInTheDocument();
  });

  it('sends an expired session back to the login page', async () => {
    saveSession({ accessToken: 't', refreshToken: '', role: 'operations', email: 'o@bioverse.local', expiresAt: 0 });
    window.history.replaceState(null, '', '/admin/zones');
    // No injected client: the app builds its own, so the expiry callback is the real one.
    vi.stubGlobal('fetch', vi.fn(async () => json(401, { status: 401, code: 'UNAUTHORIZED' })));
    try {
      render(<AdminApp />);
      expect(await screen.findByLabelText('Work email')).toBeInTheDocument();
      expect(screen.getByText('Your session expired. Sign in again.')).toBeInTheDocument();
      expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
      expect(window.location.pathname).toBe('/admin/login');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('renders incidents and audit logs routes for super_admin', async () => {
    saveSession({
      accessToken: 't',
      refreshToken: 'r',
      role: 'super_admin',
      email: 'root@bioverse.local',
      expiresAt: Date.now() + 60000,
    });
    window.history.replaceState(null, '', '/admin/incidents');
    const { client } = makeClient((path) => {
      if (path.startsWith('/admin/conservation/incidents')) {
        return json(200, {
          items: [
            {
              id: 'inc-1',
              project_id: 'proj-1',
              incident_status: 'bleaching',
              title: 'Thermal stress spike',
              description: 'Localized 29.4C spike on SL-04A',
              affected_units_count: 12,
              occurred_at: '2026-12-10T08:00:00Z',
              resolved_at: null,
              created_at: '2026-12-10T08:00:00Z',
            },
          ],
        });
      }
      if (path.startsWith('/admin/conservation/projects')) return json(200, { items: [], next_cursor: null });
      if (path.startsWith('/admin/audit-logs')) {
        return json(200, {
          items: [
            {
              id: 'aud-1',
              action: 'resolve_incident',
              entity_type: 'project_incident',
              entity_id: 'inc-1',
              ip_address: '10.0.0.1',
              created_at: '2026-12-11T09:00:00Z',
            },
          ],
        });
      }
      return json(404, {});
    });

    render(<AdminApp client={client} />);
    expect(await screen.findByText('Thermal stress spike')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: /Audit logs/i }));
    expect(await screen.findByText('resolve_incident')).toBeInTheDocument();
  });
});
