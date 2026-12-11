import { Inject, Injectable } from '@nestjs/common';
import { extname } from 'node:path';
import { UploadedDocument } from '../document.types';

/** Turns one kind of file into plain text. Add a format by adding a parser. */
export interface DocumentParser {
  readonly mimeTypes: readonly string[];
  readonly extensions: readonly string[];
  parse(buffer: Buffer): Promise<string>;
}
export const DOCUMENT_PARSERS = Symbol('DOCUMENT_PARSERS');

@Injectable()
export class ParserRegistry {
  constructor(@Inject(DOCUMENT_PARSERS) private readonly parsers: DocumentParser[]) {}

  /** Matches on MIME type first, then on extension (browsers often send no type for .md). */
  resolve(file: Pick<UploadedDocument, 'mimetype' | 'originalname'>): DocumentParser | undefined {
    const ext = extname(file.originalname).toLowerCase();
    return (
      this.parsers.find((p) => p.mimeTypes.includes(file.mimetype)) ??
      this.parsers.find((p) => p.extensions.includes(ext))
    );
  }

  get supportedExtensions(): string[] {
    return this.parsers.flatMap((p) => p.extensions);
  }
}
