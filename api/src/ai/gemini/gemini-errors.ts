import { AiProviderError } from '../ai.ports';

/**
 * Turns a Gemini SDK ApiError into an AiProviderError with Google's own reason.
 * The SDK puts the raw response body in the message, e.g.
 *   {"error":{"code":400,"message":"API key not valid...","status":"INVALID_ARGUMENT"}}
 * possibly pretty-printed, wrapped in an array, or prefixed ("got status: 429. {...}").
 * Non-HTTP errors (network, aborts) are returned unchanged.
 */
export function toAiProviderError(error: unknown): unknown {
  const e = error as { status?: unknown; message?: unknown };
  if (typeof e?.status !== 'number') return error;

  const raw = typeof e.message === 'string' ? e.message : '';
  return new AiProviderError(`Gemini (${e.status}): ${extractReason(raw) || 'Unknown error'}`, e.status, { cause: error });
}

/** Pulls the first "message" string out of a JSON-ish body in any of the SDK's formats. */
function extractReason(raw: string): string {
  const match = /"message"\s*:\s*("(?:[^"\\]|\\.)*")/.exec(raw);
  if (!match) return raw.trim();
  try {
    return (JSON.parse(match[1]) as string).trim();
  } catch {
    return raw.trim();
  }
}
