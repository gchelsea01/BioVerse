import { ApiProblem } from './problem';
import type { AdminApiClient } from './client';
import type { UploadPurpose } from './types';

// Mirrors internal/upload/service.go
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export function validateImageFile(file: { type: string; size: number }): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return 'Use a JPG, PNG or WebP image.';
  if (file.size <= 0) return 'This file is empty.';
  if (file.size > MAX_UPLOAD_BYTES) return 'The image is larger than 10 MB. Use a smaller one.';
  return null;
}

export interface UploadedImage {
  publicUrl: string;
  objectKey: string;
}

/**
 * 1. Ask the API for a presigned URL (purpose content_asset or field_evidence)
 * 2. PUT the file straight to storage with the returned headers (no API token)
 * 3. Return public_url, which is what gets saved as image_url / media_url
 */
export async function uploadImage(client: AdminApiClient, file: File, purpose: UploadPurpose): Promise<UploadedImage> {
  const invalid = validateImageFile(file);
  if (invalid) throw new ApiProblem({ status: 400, code: 'INVALID_FILE', detail: invalid });

  const presign = await client.presignUpload({
    file_name: file.name || 'image',
    content_type: file.type,
    size_bytes: file.size,
    purpose,
  });
  if (!presign?.upload_url) {
    throw new ApiProblem({ status: 502, code: 'UPLOAD_FAILED', detail: "The API didn't return an upload address." });
  }

  const headers: Record<string, string> = { 'Content-Type': file.type, ...(presign.headers || {}) };
  let res: Response;
  try {
    res = await client.fetcher(presign.upload_url, {
      method: presign.method || 'PUT',
      headers,
      body: file,
    });
  } catch {
    throw new ApiProblem({
      status: 0,
      code: 'UPLOAD_FAILED',
      detail:
        "Couldn't send the image to storage. Check your connection. If it keeps failing, the storage bucket may need CORS for this site.",
    });
  }
  if (!res.ok) {
    throw new ApiProblem({
      status: res.status,
      code: 'UPLOAD_FAILED',
      detail: `Storage refused the image (status ${res.status}). Try again; if the link expired, pick the file again.`,
    });
  }
  if (!presign.public_url) {
    throw new ApiProblem({
      status: 502,
      code: 'UPLOAD_FAILED',
      detail: "The image was stored but the API didn't return a public URL for it.",
    });
  }
  return { publicUrl: presign.public_url, objectKey: presign.object_key };
}
