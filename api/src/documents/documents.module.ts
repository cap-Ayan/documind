import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { AiModule } from '../ai/ai.module';
import { Env } from '../config/env.validation';
import { CHUNK_SEARCH } from '../retrieval/retrieval.types';
import { RecursiveTextChunker, TEXT_CHUNKER } from './chunking/text-chunker';
import { DOCUMENT_REPOSITORY } from './document.types';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { DOCUMENT_PARSERS, ParserRegistry } from './parsers/document-parser';
import { PdfParser } from './parsers/pdf.parser';
import { TextParser } from './parsers/text.parser';
import { PgDocumentRepository } from './pg-document.repository';

@Module({
  imports: [
    AiModule,
    MulterModule.registerAsync({
      inject: [ConfigService],
      // No `dest`, so multer keeps uploads in memory and nothing is written to disk.
      useFactory: (config: ConfigService<Env, true>) => ({
        limits: { files: 1, fileSize: config.get('MAX_UPLOAD_MB', { infer: true }) * 1024 * 1024 },
      }),
    }),
  ],
  controllers: [DocumentsController],
  providers: [
    DocumentsService,
    PdfParser,
    TextParser,
    {
      provide: DOCUMENT_PARSERS,
      inject: [PdfParser, TextParser],
      useFactory: (...parsers: [PdfParser, TextParser]) => parsers,
    },
    ParserRegistry,
    { provide: TEXT_CHUNKER, useClass: RecursiveTextChunker },
    PgDocumentRepository,
    { provide: DOCUMENT_REPOSITORY, useExisting: PgDocumentRepository },
    { provide: CHUNK_SEARCH, useExisting: PgDocumentRepository },
  ],
  exports: [CHUNK_SEARCH],
})
export class DocumentsModule {}
