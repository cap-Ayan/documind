// Mirrors the API's response shapes (api/src). Keep in sync when the API changes.

export interface DocumentSummary {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  chunkCount: number;
  createdAt: string;
}

export interface Citation {
  index: number;
  documentId: string;
  documentName: string;
  chunkIndex: number;
  score: number;
  content: string;
}

export type ChatEvent =
  | { type: 'sources'; sources: Citation[] }
  | { type: 'token'; text: string }
  | { type: 'done' }
  | { type: 'error'; message: string };

export interface ChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  question: string;
  documentIds?: string[];
  history?: ChatHistoryMessage[];
}
