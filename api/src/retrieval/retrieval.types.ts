export interface RetrievedChunk {
  id: string;
  documentId: string;
  documentName: string;
  chunkIndex: number;
  content: string;
  /** Cosine similarity to the query, from -1 to 1. */
  score: number;
  embedding: number[];
}

/** Read-only vector search, kept apart from DocumentRepository's writes. */
export interface ChunkSearch {
  searchSimilar(embedding: number[], limit: number, documentIds?: string[]): Promise<RetrievedChunk[]>;
}
export const CHUNK_SEARCH = Symbol('CHUNK_SEARCH');

export interface RerankQuery {
  text: string;
  embedding: number[];
}

export interface Reranker {
  rerank(query: RerankQuery, candidates: RetrievedChunk[], topK: number): RetrievedChunk[];
}
export const RERANKER = Symbol('RERANKER');
