import { readSse } from './sse';
import type { ChatEvent, ChatRequest, DocumentSummary } from './types';

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Turns Nest's error body ({ message: string | string[] }) into one readable line. */
async function toApiError(res: Response): Promise<ApiError> {
  let message = res.statusText || 'Request failed';
  try {
    const body = (await res.json()) as { message?: string | string[] };
    if (body.message) message = Array.isArray(body.message) ? body.message.join('. ') : body.message;
  } catch {
    // Body was not JSON; keep the status text.
  }
  return new ApiError(message, res.status);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new ApiError(`Can't reach the API at ${API_URL}. Is it running?`, 0);
  }
  if (!res.ok) throw await toApiError(res);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export const documentsApi = {
  list: () => request<DocumentSummary[]>('/documents'),

  upload: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<DocumentSummary>('/documents', { method: 'POST', body: form });
  },

  remove: (id: string) => request<void>(`/documents/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export async function* streamChat(body: ChatRequest, signal: AbortSignal): AsyncGenerator<ChatEvent> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new ApiError(`Can't reach the API at ${API_URL}. Is it running?`, 0);
  }
  if (!res.ok || !res.body) throw await toApiError(res);

  for await (const { event, data } of readSse(res.body)) {
    yield { type: event, ...JSON.parse(data) } as ChatEvent;
  }
}
