import { reportPollFailed, reportPollOk } from './connection';

/** The error every hook reports. Read from the wire envelope `ApiError` of the contracts. */
export class ClientError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  /** Sent as x-admin-token. */
  token?: string;
  /** A polled request: its outcome feeds useConnection(). */
  poll?: boolean;
  signal?: AbortSignal;
}

/** The one place in the web app that calls fetch. Same origin, JSON in and out. */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token, poll = false, signal } = options;
  const headers: Record<string, string> = { accept: 'application/json' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (token) headers['x-admin-token'] = token;

  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (cause) {
    if (signal?.aborted) throw new ClientError(0, 'aborted', 'The request was cancelled.');
    if (poll) reportPollFailed();
    throw new ClientError(0, 'network', 'The server could not be reached.', cause);
  }

  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    // A 5xx or an answer that is not ours (a proxy page) counts as a failed poll; a 4xx means the server is up.
    if (poll) {
      if (res.status >= 500) reportPollFailed();
      else reportPollOk();
    }
    const envelope = (payload as { error?: { code?: unknown; message?: unknown; details?: unknown } } | null)?.error;
    throw new ClientError(
      res.status,
      typeof envelope?.code === 'string' ? envelope.code : 'http_error',
      typeof envelope?.message === 'string' ? envelope.message : `Request failed (${res.status}).`,
      envelope?.details,
    );
  }

  if (payload === null) {
    if (poll) reportPollFailed();
    throw new ClientError(res.status, 'invalid_response', 'The server answer could not be read.');
  }
  if (poll) reportPollOk();
  return payload as T;
}
