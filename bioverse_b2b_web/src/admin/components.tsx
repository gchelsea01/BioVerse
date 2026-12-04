import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ImagePlus, X } from 'lucide-react';
import type { AdminApiClient } from './api/client';
import { friendlyMessage } from './api/problem';
import type { UploadPurpose } from './api/types';
import { uploadImage, validateImageFile, ALLOWED_IMAGE_TYPES } from './api/upload';
import type { Navigate } from './router';

// ---------- Toasts ----------
type ToastKind = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}
interface ToastApi {
  success: (msg: string) => void;
  error: (msg: string) => void;
  info: (msg: string) => void;
}
const ToastContext = createContext<ToastApi>({ success: () => {}, error: () => {}, info: () => {} });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const push = useCallback((kind: ToastKind, message: string) => {
    const id = nextId.current++;
    setItems((prev) => [...prev.slice(-3), { id, kind, message }]);
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), kind === 'error' ? 7000 : 4500);
  }, []);
  const api = useMemo<ToastApi>(
    () => ({
      success: (m) => push('success', m),
      error: (m) => push('error', m),
      info: (m) => push('info', m),
    }),
    [push],
  );
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="adm-toasts" aria-live="polite" role="status">
        {items.map((t) => (
          <div key={t.id} className={`adm-toast adm-toast-${t.kind}`}>
            <span>{t.message}</span>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => setItems((prev) => prev.filter((x) => x.id !== t.id))}
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  return useContext(ToastContext);
}

// ---------- Small building blocks ----------
export function Spinner({ label }: { label?: string }) {
  return <span className="adm-spinner" role="progressbar" aria-label={label || 'Loading'} />;
}

export function SubmitButton({
  busy,
  children,
  busyText,
  disabled,
  className = 'btn-navy',
  type = 'submit',
  onClick,
}: {
  busy: boolean;
  children: ReactNode;
  busyText?: string;
  disabled?: boolean;
  className?: string;
  type?: 'submit' | 'button';
  onClick?: () => void;
}) {
  return (
    <button type={type} className={className} disabled={busy || disabled} aria-busy={busy} onClick={onClick}>
      {busy && <Spinner label={busyText || 'Saving'} />}
      <span>{busy ? busyText || 'Saving…' : children}</span>
    </button>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  optional,
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  optional?: boolean;
}) {
  return (
    <div className={`adm-field${error ? ' has-error' : ''}`}>
      <label htmlFor={htmlFor}>
        {label}
        {optional && <span className="adm-optional"> (optional)</span>}
      </label>
      {children}
      {hint && !error && <div className="adm-hint">{hint}</div>}
      {error && (
        <div className="adm-error" id={`${htmlFor}-error`} role="alert">
          {error}
        </div>
      )}
    </div>
  );
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="adm-state">
      <Spinner label={label} /> <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="adm-state adm-empty">
      <strong>{title}</strong>
      {children && <div>{children}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="banner-error adm-error-state" role="alert">
      <span>{friendlyMessage(error)}</span>
      {onRetry && (
        <button type="button" className="btn-outline" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Link({ to, navigate, children, className }: { to: string; navigate: Navigate; children: ReactNode; className?: string }) {
  return (
    <a
      href={to}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </a>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const titleId = useId();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className={`modal-card adm-modal${wide ? ' adm-modal-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="adm-modal-head">
          <h2 id={titleId} className="section-title">
            {title}
          </h2>
          <button type="button" className="adm-icon-btn" aria-label="Close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  body,
  confirmLabel,
  busy,
  onConfirm,
  onCancel,
}: {
  title: string;
  body: ReactNode;
  confirmLabel: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal title={title} onClose={busy ? () => {} : onCancel}>
      <div className="adm-confirm-body">{body}</div>
      <div className="adm-actions">
        <button type="button" className="btn-outline" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <SubmitButton type="button" className="btn-navy adm-danger" busy={busy} busyText="Deleting…" onClick={onConfirm}>
          {confirmLabel}
        </SubmitButton>
      </div>
    </Modal>
  );
}

export function StatusBadge({ tone, children }: { tone: 'green' | 'grey' | 'amber' | 'red' | 'blue'; children: ReactNode }) {
  return <span className={`adm-badge adm-badge-${tone}`}>{children}</span>;
}

// ---------- Image upload ----------
export function ImageUploadField({
  id,
  label,
  client,
  purpose,
  value,
  onChange,
  onBusyChange,
  error,
  hint,
  optional,
}: {
  id: string;
  label: string;
  client: AdminApiClient;
  purpose: UploadPurpose;
  value: string;
  onChange: (url: string) => void;
  onBusyChange?: (busy: boolean) => void;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const pick = async (file: File | undefined) => {
    if (!file || busy) return;
    setLocalError('');
    const invalid = validateImageFile(file);
    if (invalid) {
      setLocalError(invalid);
      return;
    }
    setBusy(true);
    onBusyChange?.(true);
    try {
      const { publicUrl } = await uploadImage(client, file, purpose);
      onChange(publicUrl);
    } catch (err) {
      setLocalError(friendlyMessage(err));
    } finally {
      setBusy(false);
      onBusyChange?.(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <Field label={label} htmlFor={id} hint={hint} error={localError || error} optional={optional}>
      <div className="adm-upload">
        {value ? (
          <img src={value} alt="Uploaded preview" className="adm-upload-preview" />
        ) : (
          <div className="adm-upload-placeholder">
            <ImagePlus size={22} />
          </div>
        )}
        <div className="adm-upload-side">
          <input
            ref={inputRef}
            id={id}
            type="file"
            accept={ALLOWED_IMAGE_TYPES.join(',')}
            disabled={busy}
            onChange={(e) => void pick(e.target.files?.[0])}
          />
          {busy && (
            <div className="adm-hint">
              <Spinner label="Uploading" /> Uploading image…
            </div>
          )}
          {value && !busy && (
            <div className="adm-hint adm-url" title={value}>
              Saved as {value}
            </div>
          )}
          <div className="adm-hint">JPG, PNG or WebP, up to 10 MB.</div>
        </div>
      </div>
    </Field>
  );
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatMoney(amount: string | number, currency: string): string {
  const n = Number(amount);
  if (Number.isNaN(n)) return `${amount} ${currency}`;
  try {
    return new Intl.NumberFormat(currency === 'IDR' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: currency || 'USD',
      maximumFractionDigits: currency === 'IDR' ? 0 : 2,
    }).format(n);
  } catch {
    return `${n} ${currency}`;
  }
}
