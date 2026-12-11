import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseFilePipe,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DocumentSummary } from './document.types';
import { DocumentsService } from './documents.service';

@Controller('documents')
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  /** multipart/form-data with one `file` field. Size limit comes from MAX_UPLOAD_MB. */
  @Post()
  @UseInterceptors(FileInterceptor('file'))
  upload(@UploadedFile(new ParseFilePipe()) file: Express.Multer.File): Promise<DocumentSummary> {
    return this.documents.ingest(file);
  }

  @Get()
  list(): Promise<DocumentSummary[]> {
    return this.documents.list();
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.documents.remove(id);
  }
}
