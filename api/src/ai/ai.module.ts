import { Module } from '@nestjs/common';
import { CHAT_MODEL, EMBEDDING_PROVIDER } from './ai.ports';
import { GeminiChatAdapter } from './gemini/gemini-chat.adapter';
import { GeminiEmbeddingsAdapter } from './gemini/gemini-embeddings.adapter';

/** The only place that knows which AI vendor is in use. */
@Module({
  providers: [
    { provide: EMBEDDING_PROVIDER, useClass: GeminiEmbeddingsAdapter },
    { provide: CHAT_MODEL, useClass: GeminiChatAdapter },
  ],
  exports: [EMBEDDING_PROVIDER, CHAT_MODEL],
})
export class AiModule {}
