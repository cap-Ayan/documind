import { ApiError } from '@google/genai';
import { AiProviderError } from '../ai.ports';
import { toAiProviderError } from './gemini-errors';

describe('toAiProviderError', () => {
  it("extracts Google's reason from the JSON error body", () => {
    const sdkError = new ApiError({
      status: 400,
      message: '{"error":{"code":400,"message":"API key not valid. Please pass a valid API key.","status":"INVALID_ARGUMENT"}}',
    });
    const result = toAiProviderError(sdkError) as AiProviderError;
    expect(result).toBeInstanceOf(AiProviderError);
    expect(result.status).toBe(400);
    expect(result.message).toBe('Gemini (400): API key not valid. Please pass a valid API key.');
    expect(result.cause).toBe(sdkError);
  });

  it('handles mid-stream errors and non-JSON bodies', () => {
    const streamed = new ApiError({
      status: 429,
      message: 'got status: RESOURCE_EXHAUSTED. {"error":{"code":429,"message":"Quota exceeded","status":"RESOURCE_EXHAUSTED"}}',
    });
    expect((toAiProviderError(streamed) as Error).message).toBe('Gemini (429): Quota exceeded');
    expect((toAiProviderError(new ApiError({ status: 503, message: 'Service down' })) as Error).message).toBe(
      'Gemini (503): Service down',
    );
  });

  it('handles pretty-printed and array-wrapped bodies (streaming endpoint)', () => {
    const body = `[{
  "error": {
    "code": 404,
    "message": "models/x is not found for API version v1, or is not supported for \\"generateContent\\".",
    "status": "NOT_FOUND"
  }
}]`;
    expect((toAiProviderError(new ApiError({ status: 404, message: body })) as Error).message).toBe(
      'Gemini (404): models/x is not found for API version v1, or is not supported for "generateContent".',
    );
  });

  it('leaves non-HTTP errors alone', () => {
    const abort = new DOMException('aborted', 'AbortError');
    expect(toAiProviderError(abort)).toBe(abort);
  });
});
