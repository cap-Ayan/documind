import { cosineSimilarity, MmrReranker, PassthroughReranker } from './rerankers';
import { RetrievedChunk } from './retrieval.types';

const chunk = (id: string, score: number, embedding: number[]): RetrievedChunk => ({
  id,
  documentId: 'doc',
  documentName: 'doc.pdf',
  chunkIndex: 0,
  content: id,
  score,
  embedding,
});
const query = { text: 'q', embedding: [1, 0] };

describe('cosineSimilarity', () => {
  it('is 1 for parallel, 0 for orthogonal, and 0 for a zero vector', () => {
    expect(cosineSimilarity([1, 2], [2, 4])).toBeCloseTo(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBe(0);
    expect(cosineSimilarity([0, 0], [1, 1])).toBe(0);
  });
});

describe('MmrReranker', () => {
  // a and aCopy are near-identical; b is a little less relevant but says something different.
  const a = chunk('a', 0.9, [1, 0]);
  const aCopy = chunk('aCopy', 0.89, [1, 0.01]);
  const b = chunk('b', 0.8, [0, 1]);

  it('prefers a diverse chunk over a near-duplicate', () => {
    const result = new MmrReranker(0.5).rerank(query, [a, aCopy, b], 2);
    expect(result.map((c) => c.id)).toEqual(['a', 'b']);
  });

  it('with lambda = 1 ranks by relevance only', () => {
    const result = new MmrReranker(1).rerank(query, [b, aCopy, a], 2);
    expect(result.map((c) => c.id)).toEqual(['a', 'aCopy']);
  });

  it('returns everything when there are fewer candidates than topK', () => {
    expect(new MmrReranker(0.7).rerank(query, [a], 5)).toEqual([a]);
    expect(new MmrReranker(0.7).rerank(query, [], 5)).toEqual([]);
  });
});

describe('PassthroughReranker', () => {
  it('keeps order and cuts to topK', () => {
    const list = [chunk('1', 0.9, [1]), chunk('2', 0.8, [1]), chunk('3', 0.7, [1])];
    expect(new PassthroughReranker().rerank(query, list, 2).map((c) => c.id)).toEqual(['1', '2']);
  });
});
