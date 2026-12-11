import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { EMBEDDING_PROVIDER, type EmbeddingProvider } from '../ai/ai.ports';
import { TEXT_CHUNKER, type TextChunker } from './chunking/text-chunker';
import { DOCUMENT_REPOSITORY, type DocumentRepository, type DocumentSummary, type UploadedDocument } from './document.types';
import { DocumentParser, ParserRegistry } from './parsers/document-parser';

/** Ingestion pipeline: parse -> chunk -> embed -> store. */
@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);

  constructor(
    private readonly parsers: ParserRegistry,
    @Inject(TEXT_CHUNKER) private readonly chunker: TextChunker,
    @Inject(EMBEDDING_PROVIDER) private readonly embeddings: EmbeddingProvider,
    @Inject(DOCUMENT_REPOSITORY) private readonly repository: DocumentRepository,
  ) {}

  async ingest(file: UploadedDocument): Promise<DocumentSummary> {
    const parser = this.parsers.resolve(file);
    if (!parser) {
      throw new UnsupportedMediaTypeException(
        `Unsupported file type. Upload one of: ${this.parsers.supportedExtensions.join(', ')}`,
      );
    }

    const text = await this.extractText(parser, file);
    const contents = await this.chunker.split(text);
    const embeddings = await this.embeddings.embedDocuments(contents);

    const saved = await this.repository.create(
      { name: file.originalname, mimeType: parser.mimeTypes[0], sizeBytes: file.size },
      contents.map((content, index) => ({ index, content, embedding: embeddings[index] })),
    );
    this.logger.log(`Ingested "${saved.name}" as ${saved.chunkCount} chunks`);
    return saved;
  }

  list(): Promise<DocumentSummary[]> {
    return this.repository.list();
  }

  async remove(id: string): Promise<void> {
    if (!(await this.repository.delete(id))) throw new NotFoundException('Document not found');
  }

  private async extractText(parser: DocumentParser, file: UploadedDocument): Promise<string> {
    let text: string;
    try {
      text = await parser.parse(file.buffer);
    } catch (error) {
      this.logger.warn(`Could not parse "${file.originalname}": ${(error as Error).message}`);
      throw new UnprocessableEntityException('The file could not be read. Is it corrupted or password-protected?');
    }
    // Postgres rejects NUL bytes in text, and other control characters only add noise.
    const cleaned = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
    if (!cleaned) {
      throw new UnprocessableEntityException('No text found in the file. Scanned PDFs need OCR first.');
    }
    return cleaned;
  }
}
