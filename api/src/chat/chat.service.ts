import { Inject, Injectable } from '@nestjs/common';
import { CHAT_MODEL, type ChatModel } from '../ai/ai.ports';
import { RetrievalService } from '../retrieval/retrieval.service';
import { ChatRequestDto } from './dto/chat-request.dto';
import { PromptBuilder } from './prompt-builder';

export interface Citation {
  index: number;
  documentId: string;
  documentName: string;
  chunkIndex: number;
  score: number;
  content: string;
}

export type ChatEvent =
  | { type: 'sources'; sources: Citation[] }
  | { type: 'token'; text: string }
  | { type: 'done' }
  | { type: 'error'; message: string };

/** Retrieval-augmented generation: find sources, then stream an answer grounded in them. */
@Injectable()
export class ChatService {
  constructor(
    private readonly retrieval: RetrievalService,
    private readonly prompts: PromptBuilder,
    @Inject(CHAT_MODEL) private readonly model: ChatModel,
  ) {}

  async *answer(request: ChatRequestDto, signal?: AbortSignal): AsyncGenerator<ChatEvent> {
    const sources = await this.retrieval.retrieve(request.question, request.documentIds);
    yield {
      type: 'sources',
      sources: sources.map((s, i) => ({
        index: i + 1,
        documentId: s.documentId,
        documentName: s.documentName,
        chunkIndex: s.chunkIndex,
        score: Math.round(s.score * 1000) / 1000,
        content: s.content,
      })),
    };

    const messages = this.prompts.build(request.question, sources, request.history);
    for await (const text of this.model.stream(messages, signal)) {
      yield { type: 'token', text };
    }
    yield { type: 'done' };
  }
}
