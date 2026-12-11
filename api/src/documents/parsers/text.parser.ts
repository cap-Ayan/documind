import { Injectable } from '@nestjs/common';
import { DocumentParser } from './document-parser';

@Injectable()
export class TextParser implements DocumentParser {
  readonly mimeTypes = ['text/plain', 'text/markdown', 'text/x-markdown'];
  readonly extensions = ['.txt', '.md', '.markdown'];

  async parse(buffer: Buffer): Promise<string> {
    return buffer.toString('utf8');
  }
}
