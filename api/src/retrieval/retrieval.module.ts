import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiModule } from '../ai/ai.module';
import { Env } from '../config/env.validation';
import { DocumentsModule } from '../documents/documents.module';
import { MmrReranker, PassthroughReranker } from './rerankers';
import { RERANKER, Reranker } from './retrieval.types';
import { RetrievalService } from './retrieval.service';

@Module({
  imports: [AiModule, DocumentsModule],
  providers: [
    RetrievalService,
    {
      provide: RERANKER,
      inject: [ConfigService],
      // Strategy chosen by the RERANKER env var.
      useFactory: (config: ConfigService<Env, true>): Reranker =>
        config.get('RERANKER', { infer: true }) === 'mmr'
          ? new MmrReranker(config.get('MMR_LAMBDA', { infer: true }))
          : new PassthroughReranker(),
    },
  ],
  exports: [RetrievalService],
})
export class RetrievalModule {}
