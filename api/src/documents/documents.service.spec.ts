import { NotFoundException, UnprocessableEntityException, UnsupportedMediaTypeException } from '@nestjs/common';
import { EmbeddingProvider } from '../ai/ai.ports';
import { TextChunker } from './chunking/text-chunker';
import { DocumentRepository, NewChunk, NewDocument } from './document.types';
import { DocumentsService } from './documents.service';
import { DocumentParser, ParserRegistry } from './parsers/document-parser';
import { TextParser } from './parsers/text.parser';

class FakeRepository implements DocumentRepository {
  saved: { document: NewDocument; chunks: NewChunk[] }[] = [];
  async create(document: NewDocument, chunks: NewChunk[]) {
    this.saved.push({ document, chunks });
    return { id: 'id-1', ...document, chunkCount: chunks.length, createdAt: new Date(0) };
  }
  async list() {
    return [];
  }
  async delete(id: string) {
    return id === 'exists';
  }
}

const chunker: TextChunker = { split: async (text) => text.split('\n\n') };
const embeddings: EmbeddingProvider = {
  embedDocuments: async (texts) => texts.map((t) => [t.length, 1]),
  embedQuery: async () => [0, 0],
};
const brokenParser: DocumentParser = {
  mimeTypes: ['application/x-broken'],
  extensions: ['.broken'],
  parse: async () => {
    throw new Error('bad xref table');
  },
};

const file = (originalname: string, content: string, mimetype = '') => {
  const buffer = Buffer.from(content);
  return { originalname, mimetype, size: buffer.length, buffer };
};

describe('DocumentsService', () => {
  let repository: FakeRepository;
  let service: DocumentsService;

  beforeEach(() => {
    repository = new FakeRepository();
    service = new DocumentsService(new ParserRegistry([new TextParser(), brokenParser]), chunker, embeddings, repository);
  });

  it('parses, chunks, embeds and stores a document, matching the parser by extension', async () => {
    const result = await service.ingest(file('notes.md', 'first part\n\nsecond\u0000 part'));

    expect(result.chunkCount).toBe(2);
    expect(repository.saved[0].document).toEqual({ name: 'notes.md', mimeType: 'text/plain', sizeBytes: 24 });
    expect(repository.saved[0].chunks).toEqual([
      { index: 0, content: 'first part', embedding: [10, 1] },
      { index: 1, content: 'second part', embedding: [11, 1] },
    ]);
  });

  it('rejects unsupported file types and names the supported ones', async () => {
    await expect(service.ingest(file('photo.png', 'x', 'image/png'))).rejects.toThrow(UnsupportedMediaTypeException);
    await expect(service.ingest(file('photo.png', 'x', 'image/png'))).rejects.toThrow(/\.txt, \.md/);
  });

  it('turns parser failures and empty text into 422s, and stores nothing', async () => {
    await expect(service.ingest(file('a.broken', 'x'))).rejects.toThrow(UnprocessableEntityException);
    await expect(service.ingest(file('blank.txt', '  \n ', 'text/plain'))).rejects.toThrow(/No text found/);
    expect(repository.saved).toHaveLength(0);
  });

  it('throws 404 when deleting a missing document', async () => {
    await expect(service.remove('exists')).resolves.toBeUndefined();
    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);
  });
});
