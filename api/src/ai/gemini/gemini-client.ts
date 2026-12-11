import { GoogleGenAI } from '@google/genai';

/** One SDK client per adapter, with retries for rate limits (429) and server errors (5xx). */
export const createGeminiClient = (apiKey: string) =>
  new GoogleGenAI({ apiKey, httpOptions: { retryOptions: { attempts: 5, initialDelay: 2, maxDelay: 30 } } });
