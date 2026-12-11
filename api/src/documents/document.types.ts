export interface DocumentSummary {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  chunkCount: number;
  createdAt: Date;
}

export interface NewDocument {
  name: string;
  mimeType: string;
  sizeBytes: number;
}

export interface NewChunk {
  index: number;
  content: string;
  embedding: number[];
}

/** The part of an uploaded file ingestion needs (a subset of Express.Multer.File). */
export interface UploadedDocument {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface DocumentRepository {
  /** Saves the document and all its chunks atomically. */
  create(document: NewDocument, chunks: NewChunk[]): Promise<DocumentSummary>;
  list(): Promise<DocumentSummary[]>;
  /** @returns false when no document has this id. */
  delete(id: string): Promise<boolean>;
}
export const DOCUMENT_REPOSITORY = Symbol('DOCUMENT_REPOSITORY');
