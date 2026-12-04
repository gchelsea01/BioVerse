import { AdminApiClient } from '../api/client';
import { ApiProblem } from '../api/problem';
import { uploadImage } from '../api/upload';
import type { AdminSession } from '../session';

const session: AdminSession = {
  accessToken: 'admin-token',
  refreshToken: 'refresh',
  role: 'operations',
  email: 'ops@bioverse.local',
  expiresAt: Date.now() + 60_000,
};

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const presign = {
  upload_url: 'http://127.0.0.1:9000/bioverse-media/content_assets/abc.png?X-Amz-Signature=sig',
  object_key: 'content_assets/abc.png',
  expires_in_seconds: 900,
  method: 'PUT',
  headers: { 'Content-Type': 'image/png' },
  max_size_bytes: 10485760,
  public_url: 'http://127.0.0.1:9000/bioverse-media/content_assets/abc.png',
};

function setup(putStatus = 200, presignBody: unknown = presign) {
  const fetchMock = vi.fn(async (url: RequestInfo | URL, _init?: RequestInit) => {
    const u = String(url);
    if (u.endsWith('/admin/uploads/presign')) return json(200, presignBody);
    return new Response('', { status: putStatus });
  });
  const client = new AdminApiClient({
    baseUrl: 'http://localhost:8090/v1',
    fetchImpl: fetchMock as unknown as typeof fetch,
    getSession: () => session,
  });
  return { fetchMock, client };
}

const png = () => new File([new Uint8Array([137, 80, 78, 71, 1, 2, 3])], 'reef.png', { type: 'image/png' });

describe('image upload flow', () => {
  it('presigns, PUTs the file to storage and returns public_url', async () => {
    const { fetchMock, client } = setup();
    const file = png();
    const res = await uploadImage(client, file, 'content_asset');

    expect(res.publicUrl).toBe(presign.public_url);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const [presignUrl, presignInit] = fetchMock.mock.calls[0];
    expect(String(presignUrl)).toBe('http://localhost:8090/v1/admin/uploads/presign');
    expect(presignInit?.method).toBe('POST');
    expect((presignInit?.headers as Record<string, string>).Authorization).toBe('Bearer admin-token');
    expect(JSON.parse(String(presignInit?.body))).toEqual({
      file_name: 'reef.png',
      content_type: 'image/png',
      size_bytes: file.size,
      purpose: 'content_asset',
    });

    const [putUrl, putInit] = fetchMock.mock.calls[1];
    expect(String(putUrl)).toBe(presign.upload_url);
    expect(putInit?.method).toBe('PUT');
    expect(putInit?.body).toBe(file);
    const putHeaders = putInit?.headers as Record<string, string>;
    expect(putHeaders['Content-Type']).toBe('image/png');
    expect(putHeaders.Authorization).toBeUndefined();
  });

  it('sends field_evidence as the purpose for growth photos', async () => {
    const { fetchMock, client } = setup();
    await uploadImage(client, png(), 'field_evidence');
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body)).purpose).toBe('field_evidence');
  });

  it('rejects unsupported or oversized files before any request', async () => {
    const { fetchMock, client } = setup();
    const gif = new File(['x'], 'a.gif', { type: 'image/gif' });
    await expect(uploadImage(client, gif, 'content_asset')).rejects.toThrow(/JPG, PNG or WebP/);
    const big = new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'big.jpg', { type: 'image/jpeg' });
    await expect(uploadImage(client, big, 'content_asset')).rejects.toThrow(/10 MB/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fails clearly when storage refuses the PUT', async () => {
    const { client } = setup(403);
    const err = await uploadImage(client, png(), 'content_asset').catch((e) => e);
    expect(err).toBeInstanceOf(ApiProblem);
    expect(err.code).toBe('UPLOAD_FAILED');
    expect(err.message).toMatch(/status 403/);
  });

  it('surfaces presign problems (e.g. a 403 for the wrong role)', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ status: 403, code: 'FORBIDDEN', detail: 'Insufficient admin privileges for this operation.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/problem+json' },
      }),
    );
    const client = new AdminApiClient({ baseUrl: 'http://api/v1', fetchImpl: fetchMock as unknown as typeof fetch, getSession: () => session });
    const err = await uploadImage(client, png(), 'content_asset').catch((e) => e);
    expect(err).toBeInstanceOf(ApiProblem);
    expect(err.status).toBe(403);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('errors when the API returns no public_url', async () => {
    const { client } = setup(200, { ...presign, public_url: undefined });
    await expect(uploadImage(client, png(), 'content_asset')).rejects.toThrow(/public URL/);
  });
});
