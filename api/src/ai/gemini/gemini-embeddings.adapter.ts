import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import { Env } from '../../config/env.validation';
import { EmbeddingProvider } from '../ai.ports';
import { createGeminiClient } from './gemini-client';
import { toAiProviderError } from './gemini-errors';

/** Gemini accepts at most 100 texts per embedding request. */
const MAX_BATCH = 100;

@Injectable()
export class GeminiEmbeddingsAdapter implements EmbeddingProvider {
  private readonly client: GoogleGenAI;
  private readonly model: string;
  private readonly dimensions: number;

  constructor(config: ConfigService<Env, true>) {
    this.client = createGeminiClient(config.get('OPENAI_API_KEY', { infer: true }));
    this.model = config.get('OPENAI_EMBEDDING_MODEL', { infer: true });
    this.dimensions = config.get('EMBEDDING_DIMENSIONS', { infer: true });
  }

  async embedDocuments(texts: string[]): Promise<number[][]> {
    const vectors: number[][] = [];
    // Sequential on purpose: parallel batches would trip free-tier rate limits.
    for (let i = 0; i < texts.length; i += MAX_BATCH) {
      vectors.push(...(await this.embed(texts.slice(i, i + MAX_BATCH), 'RETRIEVAL_DOCUMENT')));
    }
    return vectors;
  }

  async embedQuery(text: string): Promise<number[]> {
    return (await this.embed([text], 'RETRIEVAL_QUERY'))[0];
  }

  /** taskType lets Gemini tune vectors for stored passages vs. search questions. */
  private async embed(texts: string[], taskType: 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY'): Promise<number[][]> {
    let response;
    try {
      response = await this.client.models.embedContent({
        model: this.model,
        contents: texts,
        config: { taskType, outputDimensionality: this.dimensions },
      });
    } catch (error) {
      throw toAiProviderError(error);
    }
    const vectors = (response.embeddings ?? []).map((e) => e.values ?? []);
    if (vectors.length !== texts.length || vectors.some((v) => v.length !== this.dimensions)) {
      throw new Error(
        `Gemini returned ${vectors.length} embeddings of size ${vectors[0]?.length ?? 0} ` +
          `for ${texts.length} texts; expected size EMBEDDING_DIMENSIONS=${this.dimensions}.`,
      );
    }
    return vectors;
  }
}
