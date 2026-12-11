import { Injectable } from '@nestjs/common';
import { PDFParse } from 'pdf-parse';
import { DocumentParser } from './document-parser';

@Injectable()
export class PdfParser implements DocumentParser {
  readonly mimeTypes = ['application/pdf'];
  readonly extensions = ['.pdf'];

  async parse(buffer: Buffer): Promise<string> {
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      // Empty joiner: no "-- 1 of 3 --" page markers mixed into the chunks.
      return (await parser.getText({ pageJoiner: '' })).text;
    } finally {
      await parser.destroy();
    }
  }
}
