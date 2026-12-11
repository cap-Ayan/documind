import { plainToInstance, Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsNumber, IsString, Max, Min, validateSync } from 'class-validator';

export const RERANKER_STRATEGIES = ['mmr', 'none'] as const;
export type RerankerStrategy = (typeof RERANKER_STRATEGIES)[number];

/**
 * Every setting the API reads. Defaults apply when a variable is missing.
 * The OPENAI_* names are kept from the original setup; they now configure Google Gemini.
 */
export class Env {
  @IsString() @IsNotEmpty() OPENAI_API_KEY: string;
  @IsString() @IsNotEmpty() OPENAI_CHAT_MODEL = 'gemini-3.5-flash';
  @IsString() @IsNotEmpty() OPENAI_EMBEDDING_MODEL = 'gemini-embedding-001';
  @Type(() => Number) @IsInt() @Min(1) @Max(2000) EMBEDDING_DIMENSIONS: number = 768;

  @IsString() @IsNotEmpty() DATABASE_URL: string;

  @Type(() => Number) @IsInt() @Min(1) @Max(65535) API_PORT: number = 4000;
  @IsString() @IsNotEmpty() CORS_ORIGIN = 'http://localhost:3000';
  @Type(() => Number) @IsInt() @Min(1) @Max(200) MAX_UPLOAD_MB: number = 20;

  @Type(() => Number) @IsInt() @Min(100) CHUNK_SIZE: number = 1000;
  @Type(() => Number) @IsInt() @Min(0) CHUNK_OVERLAP: number = 200;
  @Type(() => Number) @IsInt() @Min(1) @Max(20) RETRIEVAL_TOP_K: number = 5;
  @Type(() => Number) @IsInt() @Min(1) @Max(100) RETRIEVAL_CANDIDATES: number = 20;
  @IsIn(RERANKER_STRATEGIES) RERANKER: RerankerStrategy = 'mmr';
  @Type(() => Number) @IsNumber() @Min(0) @Max(1) MMR_LAMBDA: number = 0.7;
}

export function validateEnv(raw: Record<string, unknown>): Env {
  const env = plainToInstance(Env, raw, { exposeDefaultValues: true });
  const problems = validateSync(env).map(
    (e) => `${e.property}: ${Object.values(e.constraints ?? {}).join(', ')}`,
  );
  if (env.CHUNK_OVERLAP >= env.CHUNK_SIZE) problems.push('CHUNK_OVERLAP must be smaller than CHUNK_SIZE');
  if (env.RETRIEVAL_CANDIDATES < env.RETRIEVAL_TOP_K) problems.push('RETRIEVAL_CANDIDATES must be >= RETRIEVAL_TOP_K');
  if (problems.length) throw new Error(`Invalid environment configuration:\n - ${problems.join('\n - ')}`);
  return env;
}
