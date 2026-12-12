// Upload of a licensed song excerpt from /ops (PUT /api/admin/media/songs/:name).
// The body is the file itself, which the JSON client of @/lib does not send, so this one request
// is made here. The file goes to the server's DATA_DIR and never into the repository.
import type { SongUploadResponse } from '@shared/contracts';
import { ClientError } from '@/lib';

export const SONG_MAX_BYTES = 2 * 1024 * 1024;

const TYPE_BY_EXTENSION = { mp3: 'audio/mpeg', m4a: 'audio/mp4', mp4: 'audio/mp4' } as const;
type Extension = keyof typeof TYPE_BY_EXTENSION;

/** The name the server accepts for a file: 1 to 40 of a-z, 0-9 and the hyphen, plus the extension. Null for another kind of file. */
export function songTarget(fileName: string): { name: string; type: (typeof TYPE_BY_EXTENSION)[Extension] } | null {
  const dot = fileName.lastIndexOf('.');
  const extension = (dot >= 0 ? fileName.slice(dot + 1) : '').toLowerCase();
  if (!(extension in TYPE_BY_EXTENSION)) return null;
  const base = (dot >= 0 ? fileName.slice(0, dot) : fileName)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
  return { name: `${base || 'song'}.${extension}`, type: TYPE_BY_EXTENSION[extension as Extension] };
}

export async function uploadSong(file: File, token: string): Promise<SongUploadResponse> {
  const target = songTarget(file.name);
  if (!target) throw new ClientError(0, 'wrong_type', 'Choose an mp3 or m4a file.');
  if (file.size > SONG_MAX_BYTES) throw new ClientError(0, 'too_large', 'The file is over 2 MB.');
  let res: Response;
  try {
    res = await fetch(`/api/admin/media/songs/${target.name}`, {
      method: 'PUT',
      headers: { 'content-type': target.type, accept: 'application/json', ...(token ? { 'x-admin-token': token } : {}) },
      body: file,
    });
  } catch (cause) {
    throw new ClientError(0, 'network', 'The server could not be reached.', cause);
  }
  const payload = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | SongUploadResponse | null;
  if (!res.ok || payload === null || 'error' in payload) {
    const error = payload && 'error' in payload ? payload.error : undefined;
    throw new ClientError(res.status, error?.code ?? 'http_error', error?.message ?? `Upload failed (${res.status}).`);
  }
  return payload as SongUploadResponse;
}
