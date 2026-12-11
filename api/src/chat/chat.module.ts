import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { RetrievalModule } from '../retrieval/retrieval.module';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { PromptBuilder } from './prompt-builder';

@Module({
  imports: [AiModule, RetrievalModule],
  controllers: [ChatController],
  providers: [ChatService, PromptBuilder],
})
export class ChatModule {}
