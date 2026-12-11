/**
 * Provider-agnostic AI contracts. The rest of the app depends on these,
 * never on a vendor SDK, so swapping OpenAI for another provider means
 * writing a new adapter and changing one binding in AiModule.
 */

export interface EmbeddingProvider {
  embedDocuments(texts: string[]): Promise<number[][]>;
  embedQuery(text: string): Promise<number[]>;
}
export const EMBEDDING_PROVIDER = Symbol('EMBEDDING_PROVIDER');

export type ChatRole = 'system' | 'user' | 'assistant';
export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ChatModel {
  /** Streams the reply as text fragments. Stops early when `signal` aborts. */
  stream(messages: ChatMessage[], signal?: AbortSignal): AsyncIterable<string>;
}
export const CHAT_MODEL = Symbol('CHAT_MODEL');

/** A failure reported by the AI provider (bad key, no plan, rate limit). Its message is safe to show users. */
export class AiProviderError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'AiProviderError';
  }
}
