import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { Env } from '../../config/env.validation';

export interface TextChunker {
  split(text: string): Promise<string[]>;
}
export const TEXT_CHUNKER = Symbol('TEXT_CHUNKER');

/** Splits on paragraphs, then sentences, then words, keeping chunks near CHUNK_SIZE characters. */
@Injectable()
export class RecursiveTextChunker implements TextChunker {
  private readonly splitter: RecursiveCharacterTextSplitter;

  constructor(config: ConfigService<Env, true>) {
    this.splitter = new RecursiveCharacterTextSplitter({
      chunkSize: config.get('CHUNK_SIZE', { infer: true }),
      chunkOverlap: config.get('CHUNK_OVERLAP', { infer: true }),
    });
  }

  split(text: string): Promise<string[]> {
    return this.splitter.splitText(text);
  }
}
