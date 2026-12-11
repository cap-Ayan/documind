import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { AiProviderError } from '../ai/ai.ports';

/** Reports AI provider failures as 502 Bad Gateway with the provider's message, not a bare 500. */
@Catch(AiProviderError)
export class AiProviderErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(AiProviderErrorFilter.name);

  catch(error: AiProviderError, host: ArgumentsHost): void {
    this.logger.warn(error.message);
    const res = host.switchToHttp().getResponse<Response>();
    if (res.headersSent) return;
    res.status(HttpStatus.BAD_GATEWAY).json({
      statusCode: HttpStatus.BAD_GATEWAY,
      error: 'Bad Gateway',
      message: error.message,
    });
  }
}
