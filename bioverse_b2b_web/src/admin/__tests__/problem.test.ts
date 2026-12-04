import { ApiProblem, FORBIDDEN_MESSAGE, friendlyMessage, networkProblem, parseProblem, problemFromText } from '../api/problem';

function problemResponse(status: number, body: unknown, contentType = 'application/problem+json') {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': contentType },
  });
}

describe('problem+json parsing', () => {
  it('reads title, status, detail, code and field errors', async () => {
    const p = await parseProblem(
      problemResponse(400, {
        type: 'about:blank',
        title: 'Bad Request',
        status: 400,
        detail: 'Validation failed',
        code: 'VALIDATION_FAILED',
        instance: '/v1/admin/conservation/projects',
        errors: { title: 'title is required', price_per_unit_money: 'must be positive' },
      }),
    );
    expect(p).toBeInstanceOf(ApiProblem);
    expect(p.status).toBe(400);
    expect(p.code).toBe('VALIDATION_FAILED');
    expect(p.title).toBe('Bad Request');
    expect(p.detail).toBe('Validation failed');
    expect(p.fieldErrors).toEqual({ title: 'title is required', price_per_unit_money: 'must be positive' });
  });

  it('keeps backend auth codes such as MFA_REQUIRED and ACCOUNT_LOCKED', async () => {
    const mfa = await parseProblem(
      problemResponse(401, { title: 'Unauthorized', status: 401, code: 'MFA_REQUIRED', detail: 'TOTP code is required.' }),
    );
    expect(mfa.code).toBe('MFA_REQUIRED');
    const locked = problemFromText(401, JSON.stringify({ status: 401, code: 'ACCOUNT_LOCKED', detail: 'locked' }));
    expect(locked.code).toBe('ACCOUNT_LOCKED');
  });

  it('accepts errors as a list of {field, message}', () => {
    const p = problemFromText(422, JSON.stringify({ status: 422, errors: [{ field: 'name', message: 'required' }] }));
    expect(p.fieldErrors).toEqual({ name: 'required' });
    expect(p.code).toBe('UNPROCESSABLE_ENTITY');
  });

  it('falls back for non-JSON bodies and legacy {message} bodies', async () => {
    const html = await parseProblem(problemResponse(502, '<html>Bad gateway</html>', 'text/html'));
    expect(html.status).toBe(502);
    expect(html.detail).toBe('Request failed (502)');
    expect(html.code).toBe('INTERNAL_ERROR');

    const legacy = problemFromText(404, JSON.stringify({ message: '404 page not found' }));
    expect(legacy.detail).toBe('404 page not found');
    expect(legacy.code).toBe('NOT_FOUND');

    const empty = problemFromText(405, '');
    expect(empty.code).toBe('METHOD_NOT_ALLOWED');
  });

  it('gives plain messages for 403, 429, 5xx and network errors', () => {
    expect(friendlyMessage(new ApiProblem({ status: 403, detail: 'Insufficient admin privileges' }))).toBe(FORBIDDEN_MESSAGE);
    expect(friendlyMessage(new ApiProblem({ status: 429 }))).toMatch(/wait a minute/i);
    expect(friendlyMessage(new ApiProblem({ status: 500, detail: 'An unexpected error occurred.' }))).toMatch(/nothing was saved/);
    expect(friendlyMessage(networkProblem(new TypeError('Failed to fetch')))).toMatch(/can't reach/i);
    expect(friendlyMessage(new ApiProblem({ status: 400, detail: 'title and zone_id are required' }))).toBe(
      'title and zone_id are required',
    );
  });
});
