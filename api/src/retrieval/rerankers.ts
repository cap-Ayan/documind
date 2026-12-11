import { Reranker, RerankQuery, RetrievedChunk } from './retrieval.types';

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return normA && normB ? dot / Math.sqrt(normA * normB) : 0;
}

/** Keeps the vector store's order and just cuts to topK. */
export class PassthroughReranker implements Reranker {
  rerank(_query: RerankQuery, candidates: RetrievedChunk[], topK: number): RetrievedChunk[] {
    return candidates.slice(0, topK);
  }
}

/**
 * Maximal Marginal Relevance: picks chunks that are relevant to the question
 * but not near-duplicates of chunks already picked, so the model sees more
 * distinct evidence. lambda = 1 is pure relevance, 0 is pure diversity.
 */
export class MmrReranker implements Reranker {
  constructor(private readonly lambda: number) {}

  rerank(_query: RerankQuery, candidates: RetrievedChunk[], topK: number): RetrievedChunk[] {
    const remaining = [...candidates];
    const selected: RetrievedChunk[] = [];

    while (selected.length < topK && remaining.length > 0) {
      let bestIndex = 0;
      let bestScore = -Infinity;
      remaining.forEach((candidate, i) => {
        const redundancy = selected.reduce(
          (max, s) => Math.max(max, cosineSimilarity(candidate.embedding, s.embedding)),
          0,
        );
        const score = this.lambda * candidate.score - (1 - this.lambda) * redundancy;
        if (score > bestScore) {
          bestScore = score;
          bestIndex = i;
        }
      });
      selected.push(...remaining.splice(bestIndex, 1));
    }
    return selected;
  }
}
