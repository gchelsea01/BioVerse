import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import type { AdminApiClient } from '../api/client';
import { ApiProblem, friendlyMessage } from '../api/problem';
import type { MfaSetup } from '../api/types';
import { Field, Spinner, SubmitButton } from '../components';
import { saveSession, sessionFromAuth, type AdminAuthResponse, type AdminSession } from '../session';

type Step = 'credentials' | 'totp' | 'mfa-setup';

const UNLOCK_HINT = 'If you need in sooner, ask a super admin to run "adminctl unlock --email <your email>" on the server.';

export function lockedMessage(problem: ApiProblem, now: Date = new Date()): string {
  const until = problem.body?.locked_until;
  let when = 'in about 15 minutes';
  if (typeof until === 'string' && !Number.isNaN(new Date(until).getTime())) {
    when = `after ${new Date(until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  } else {
    const approx = new Date(now.getTime() + 15 * 60 * 1000);
    when = `in about 15 minutes (around ${approx.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`;
  }
  return `This account is locked after too many failed sign-ins. Try again ${when}. ${UNLOCK_HINT}`;
}

function loginErrorMessage(err: unknown): string {
  if (err instanceof ApiProblem) {
    if (err.code === 'ACCOUNT_LOCKED') return lockedMessage(err);
    if (err.code === 'INVALID_TOTP') {
      return "That code didn't work. Use the newest code from your authenticator app and check your phone's clock is set automatically.";
    }
    if (err.status === 401) return 'The email or password is wrong.';
  }
  return friendlyMessage(err);
}

function groupSecret(secret: string): string {
  return secret.replace(/\s+/g, '').replace(/(.{4})/g, '$1 ').trim();
}

export function LoginPage({
  client,
  notice,
  onSignedIn,
}: {
  client: AdminApiClient;
  notice?: string;
  onSignedIn: (session: AdminSession) => void;
}) {
  const [step, setStep] = useState<Step>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<AdminAuthResponse | null>(null);
  const [setup, setSetup] = useState<MfaSetup | null>(null);
  const [qrSvg, setQrSvg] = useState('');
  const busyRef = useRef(false);

  useEffect(() => {
    if (!setup?.qr_code_uri) {
      setQrSvg('');
      return;
    }
    let cancelled = false;
    QRCode.toString(setup.qr_code_uri, { type: 'svg', margin: 1, width: 180, errorCorrectionLevel: 'M' })
      .then((svg) => {
        if (!cancelled) setQrSvg(svg);
      })
      .catch(() => setQrSvg(''));
    return () => {
      cancelled = true;
    };
  }, [setup]);

  const run = async (fn: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(loginErrorMessage(err));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const finish = (res: AdminAuthResponse) => {
    const session = sessionFromAuth(res, email.trim());
    if (!session) {
      setError(`This account has the role "${res.admin_role}", which the console doesn't support.`);
      return;
    }
    saveSession(session);
    setPassword('');
    setCode('');
    onSignedIn(session);
  };

  const startMfaSetup = async (res: AdminAuthResponse) => {
    try {
      const s = await client.setupMfa(res.access_token);
      setPending(res);
      setSetup(s);
      setCode('');
      setStep('mfa-setup');
    } catch (err) {
      if (err instanceof ApiProblem && err.status === 400 && /already/i.test(err.detail)) {
        setStep('totp');
        return;
      }
      throw err;
    }
  };

  const submitCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      try {
        const res = await client.login(email, password);
        // Signed in without a code: MFA isn't set up yet, so set it up now.
        await startMfaSetup(res);
      } catch (err) {
        if (err instanceof ApiProblem && err.code === 'MFA_REQUIRED') {
          setCode('');
          setStep('totp');
          return;
        }
        throw err;
      }
    });
  };

  const submitTotp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }
    void run(async () => {
      const res = await client.login(email, password, code.trim());
      finish(res);
    });
  };

  const submitSetup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }
    if (!pending) return;
    void run(async () => {
      await client.verifyMfa(pending.access_token, code.trim());
      finish(pending);
    });
  };

  const backToStart = () => {
    setStep('credentials');
    setCode('');
    setError('');
    setPending(null);
    setSetup(null);
  };

  return (
    <div className="adm-login-bg">
      <div className="card adm-login-card">
        <div className="adm-login-brand">
          <img src="/logo_mark_dark.png" alt="" />
          <div>
            <h1>BioVerse admin console</h1>
            <div className="adm-muted">For the BioVerse team. Donor and company accounts can't sign in here.</div>
          </div>
        </div>

        {notice && step === 'credentials' && <div className="banner-toast adm-mb">{notice}</div>}
        {error && (
          <div className="banner-error adm-mb" role="alert">
            {error}
          </div>
        )}

        {step === 'credentials' && (
          <form onSubmit={submitCredentials} className="adm-stack" noValidate>
            <Field label="Work email" htmlFor="admin-email">
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </Field>
            <Field label="Password" htmlFor="admin-password">
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </Field>
            <SubmitButton busy={busy} busyText="Signing in…" disabled={!email.trim() || !password}>
              Sign in
            </SubmitButton>
          </form>
        )}

        {step === 'totp' && (
          <form onSubmit={submitTotp} className="adm-stack" noValidate>
            <p className="adm-muted">Open your authenticator app and enter the 6-digit code for BioVerse ({email}).</p>
            <Field label="Authentication code" htmlFor="admin-totp">
              <input
                id="admin-totp"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                pattern="\d{6}"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                autoFocus
                className="adm-code-input"
              />
            </Field>
            <SubmitButton busy={busy} busyText="Checking…" disabled={code.length !== 6}>
              Verify and sign in
            </SubmitButton>
            <button type="button" className="adm-link-btn" onClick={backToStart}>
              Use a different account
            </button>
          </form>
        )}

        {step === 'mfa-setup' && setup && (
          <form onSubmit={submitSetup} className="adm-stack" noValidate>
            <div>
              <h2 className="section-title">Set up two-step sign-in</h2>
              <p className="adm-muted">
                Admin accounts need a code from an authenticator app (Google Authenticator, Microsoft Authenticator,
                1Password…). You only do this once.
              </p>
            </div>
            <ol className="adm-steps">
              <li>Scan this QR code with your authenticator app.</li>
              <li>Enter the 6-digit code the app shows.</li>
            </ol>
            <div className="adm-qr-row">
              {qrSvg ? (
                <img
                  className="adm-qr"
                  alt="QR code for your authenticator app"
                  src={`data:image/svg+xml;utf8,${encodeURIComponent(qrSvg)}`}
                />
              ) : (
                <div className="adm-qr adm-qr-loading">
                  <Spinner label="Drawing QR code" />
                </div>
              )}
              <div className="adm-qr-side">
                <div className="adm-muted">Can't scan? Add an account by hand with this setup key:</div>
                <code className="adm-secret" data-testid="mfa-secret">
                  {groupSecret(setup.secret)}
                </code>
                <div className="adm-hint">Account: {setup.account || email} · Type: time-based</div>
              </div>
            </div>
            <Field label="Code from your app" htmlFor="admin-setup-code">
              <input
                id="admin-setup-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="adm-code-input"
              />
            </Field>
            <SubmitButton busy={busy} busyText="Checking…" disabled={code.length !== 6}>
              Turn on and sign in
            </SubmitButton>
            <button type="button" className="adm-link-btn" onClick={backToStart} disabled={busy}>
              Cancel
            </button>
          </form>
        )}

        <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--slate-200)', textAlign: 'center', fontSize: 12, color: 'var(--slate-500)' }}>
          Corporate ESG partner?{' '}
          <a href="/" style={{ color: 'var(--navy-900)', fontWeight: 700, textDecoration: 'none' }}>
            Open B2B ESG Portal →
          </a>
        </div>
      </div>
    </div>
  );
}
