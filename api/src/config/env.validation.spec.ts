import { validateEnv } from './env.validation';

const required = { OPENAI_API_KEY: 'sk-test', DATABASE_URL: 'postgres://localhost/db' };

describe('validateEnv', () => {
  it('applies defaults and converts numbers from strings', () => {
    const env = validateEnv({ ...required, CHUNK_SIZE: '800' });
    expect(env.CHUNK_SIZE).toBe(800);
    expect(env.RETRIEVAL_TOP_K).toBe(5);
    expect(env.RERANKER).toBe('mmr');
  });

  it('fails fast when a required value is missing or empty', () => {
    expect(() => validateEnv({ DATABASE_URL: 'x' })).toThrow(/OPENAI_API_KEY/);
    expect(() => validateEnv({ ...required, OPENAI_API_KEY: '' })).toThrow(/OPENAI_API_KEY/);
  });

  it('rejects settings that contradict each other', () => {
    expect(() => validateEnv({ ...required, CHUNK_SIZE: '500', CHUNK_OVERLAP: '500' })).toThrow(/CHUNK_OVERLAP/);
    expect(() => validateEnv({ ...required, RETRIEVAL_TOP_K: '10', RETRIEVAL_CANDIDATES: '5' })).toThrow(
      /RETRIEVAL_CANDIDATES/,
    );
    expect(() => validateEnv({ ...required, RERANKER: 'magic' })).toThrow(/RERANKER/);
  });
});
