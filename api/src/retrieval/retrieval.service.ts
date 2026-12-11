import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EMBEDDING_PROVIDER, type EmbeddingProvider } from '../ai/ai.ports';
import { Env } from '../config/env.validation';
import { CHUNK_SEARCH, type ChunkSearch, RERANKER, type Reranker, type RetrievedChunk } from './retrieval.types';

/** Fetches a wide set of candidates by vector similarity, then re-ranks down to the best few. */
@Injectable()
export class RetrievalService {
  private readonly topK: number;
  private readonly candidates: number;

  constructor(
    @Inject(EMBEDDING_PROVIDER) private readonly embeddings: EmbeddingProvider,
    @Inject(CHUNK_SEARCH) private readonly search: ChunkSearch,
    @Inject(RERANKER) private readonly reranker: Reranker,
    config: ConfigService<Env, true>,
  ) {
    this.topK = config.get('RETRIEVAL_TOP_K', { infer: true });
    this.candidates = config.get('RETRIEVAL_CANDIDATES', { infer: true });
  }

  async retrieve(question: string, documentIds?: string[]): Promise<RetrievedChunk[]> {
    const embedding = await this.embeddings.embedQuery(question);
    const candidates = await this.search.searchSimilar(embedding, this.candidates, documentIds);
    return this.reranker.rerank({ text: question, embedding }, candidates, this.topK);
  }
}
