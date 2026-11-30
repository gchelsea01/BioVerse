import { useState, type FormEvent } from 'react';
import { Lock, X } from 'lucide-react';

interface ApiLoginModalProps {
  open: boolean;
  onClose: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
}

export function ApiLoginModal({ open, onClose, onLogin }: ApiLoginModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await onLogin(email.trim(), password);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#02364A]/50 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-md rounded-2xl border border-[#DCECE9] bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D9F5F0] text-[#02364A]">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-heading text-base font-bold text-[#02364A]">
                Connect to BioVerse Live API
              </h2>
              <p className="text-xs text-[#5C838C]">
                https://api.ourprojects.my.id/v1
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#5C838C] hover:bg-[#EAF8F6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 rounded-xl bg-[#F4FAF9] p-3 text-xs leading-relaxed text-[#35636E]">
          Sign in with a registered BioVerse corporate member account to load
          live <code className="font-semibold">/v1/b2b/dashboard</code> and{' '}
          <code className="font-semibold">/v1/b2b/reports</code> data. You can
          continue using Demo Mode anytime.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-[11px] font-bold tracking-wide text-[#024D60] uppercase">
              Corporate Work Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="esg.compliance@company.co.id"
              className="w-full rounded-xl border border-[#CBE8E3] bg-[#F7FCFB] px-3.5 py-2.5 text-sm text-[#02364A] outline-none focus:border-[#2CACAD] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold tracking-wide text-[#024D60] uppercase">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#CBE8E3] bg-[#F7FCFB] px-3.5 py-2.5 text-sm text-[#02364A] outline-none focus:border-[#2CACAD] focus:bg-white"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#DCECE9] px-4 py-2 text-xs font-semibold text-[#024D60] hover:bg-[#F4FAF9]"
            >
              Stay in Demo Mode
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-[#02364A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#024D60] disabled:opacity-60"
            >
              {loading ? 'Connecting...' : 'Sign In & Sync'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
