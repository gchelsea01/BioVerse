// RFC 7807 problem+json parsing for the admin console.
// The backend answers errors as {type, title, status, detail, code, errors?}.

export interface ProblemBody {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  code?: string;
  instance?: string;
  errors?: unknown;
  [key: string]: unknown;
}

export class ApiProblem extends Error {
  status: number;
  code: string;
  title: string;
  detail: string;
  fieldErrors: Record<string, string>;
  body?: ProblemBody;

  constructor(init: {
    status: number;
    code?: string;
    title?: string;
    detail?: string;
    fieldErrors?: Record<string, string>;
    body?: ProblemBody;
  }) {
    const detail = init.detail || init.title || `Request failed (${init.status})`;
    super(detail);
    this.name = 'ApiProblem';
    this.status = init.status;
    this.code = init.code || codeForStatus(init.status);
    this.title = init.title || '';
    this.detail = detail;
    this.fieldErrors = init.fieldErrors || {};
    this.body = init.body;
  }
}

function codeForStatus(status: number): string {
  switch (status) {
    case 0:
      return 'NETWORK_ERROR';
    case 400:
      return 'BAD_REQUEST';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 405:
      return 'METHOD_NOT_ALLOWED';
    case 409:
      return 'CONFLICT';
    case 422:
      return 'UNPROCESSABLE_ENTITY';
    case 429:
      return 'RATE_LIMIT_EXCEEDED';
    default:
      return status >= 500 ? 'INTERNAL_ERROR' : 'HTTP_ERROR';
  }
}

/** Normalizes `errors` into {field: message}. Accepts a map or a list of {field, message}. */
export function normalizeFieldErrors(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw) return out;
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        const field = rec.field ?? rec.name ?? rec.path;
        const msg = rec.message ?? rec.detail ?? rec.error;
        if (typeof field === 'string' && msg != null) out[field] = String(msg);
      }
    }
    return out;
  }
  if (typeof raw === 'object') {
    for (const [field, msg] of Object.entries(raw as Record<string, unknown>)) {
      if (msg == null) continue;
      out[field] = Array.isArray(msg) ? msg.map(String).join(' ') : String(msg);
    }
  }
  return out;
}

/** Builds an ApiProblem from a status and an already-read response text. */
export function problemFromText(status: number, text: string): ApiProblem {
  let body: ProblemBody | undefined;
  if (text) {
    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as ProblemBody;
    } catch {
      body = undefined;
    }
  }
  if (!body) {
    return new ApiProblem({ status, detail: `Request failed (${status})` });
  }
  const legacyMessage =
    typeof body.message === 'string' ? body.message : typeof body.error === 'string' ? body.error : undefined;
  return new ApiProblem({
    status: typeof body.status === 'number' && body.status > 0 ? body.status : status,
    code: typeof body.code === 'string' && body.code ? body.code : undefined,
    title: typeof body.title === 'string' ? body.title : undefined,
    detail: typeof body.detail === 'string' && body.detail ? body.detail : legacyMessage,
    fieldErrors: normalizeFieldErrors(body.errors),
    body,
  });
}

/** Reads a failed fetch Response into an ApiProblem. */
export async function parseProblem(res: Response): Promise<ApiProblem> {
  let text = '';
  try {
    text = await res.text();
  } catch {
    text = '';
  }
  return problemFromText(res.status, text);
}

export function networkProblem(err?: unknown): ApiProblem {
  const reason = err instanceof Error ? err.message : '';
  return new ApiProblem({
    status: 0,
    code: 'NETWORK_ERROR',
    detail: reason ? `Network error: ${reason}` : 'Network error',
  });
}

export const FORBIDDEN_MESSAGE = "Your role can't do this.";

/** Plain-language message for showing an error to an admin. */
export function friendlyMessage(err: unknown): string {
  if (!(err instanceof ApiProblem)) {
    return err instanceof Error && err.message ? err.message : 'Something went wrong. Try again.';
  }
  switch (err.code) {
    case 'NETWORK_ERROR':
      return "Can't reach the BioVerse API. Check your connection and the API address, then try again.";
    case 'SESSION_EXPIRED':
      return 'Your session expired. Sign in again.';
    case 'RATE_LIMIT_EXCEEDED':
      return 'Too many requests in a short time. Wait a minute and try again.';
    default:
      break;
  }
  if (err.status === 403) return FORBIDDEN_MESSAGE;
  if (err.status === 401) return 'Your session expired. Sign in again.';
  if (err.status === 429) return 'Too many requests in a short time. Wait a minute and try again.';
  if (err.status >= 500) {
    return 'The server ran into a problem and nothing was saved. Try again, and tell the tech team if it keeps happening.';
  }
  return err.detail || `Request failed (${err.status})`;
}
