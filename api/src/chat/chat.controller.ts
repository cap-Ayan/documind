import { Body, Controller, Logger, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AiProviderError } from '../ai/ai.ports';
import { ChatEvent, ChatService } from './chat.service';
import { ChatRequestDto } from './dto/chat-request.dto';

const toSse = ({ type, ...data }: ChatEvent) => `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;

@Controller('chat')
export class ChatController {
  private readonly logger = new Logger(ChatController.name);

  constructor(private readonly chat: ChatService) {}

  /** Streams Server-Sent Events: `sources`, then many `token`s, then `done` (or `error`). */
  @Post()
  async stream(@Body() body: ChatRequestDto, @Res() res: Response): Promise<void> {
    const abort = new AbortController();
    // Stop paying for tokens when the client goes away mid-answer.
    res.on('close', () => {
      if (!res.writableFinished) abort.abort();
    });

    res.status(200).set({
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders();

    try {
      for await (const event of this.chat.answer(body, abort.signal)) {
        res.write(toSse(event));
      }
    } catch (error) {
      if (!abort.signal.aborted) {
        this.logger.error('Chat stream failed', (error as Error).stack);
        const message =
          error instanceof AiProviderError
            ? error.message
            : 'Something went wrong while answering. Please try again.';
        res.write(toSse({ type: 'error', message }));
      }
    } finally {
      res.end();
    }
  }
}
