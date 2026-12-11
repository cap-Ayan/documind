import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import { Env } from '../../config/env.validation';
import { ChatMessage, ChatModel } from '../ai.ports';
import { createGeminiClient } from './gemini-client';
import { toAiProviderError } from './gemini-errors';

@Injectable()
export class GeminiChatAdapter implements ChatModel {
  private readonly client: GoogleGenAI;
  private readonly model: string;

  constructor(config: ConfigService<Env, true>) {
    this.client = createGeminiClient(config.get('OPENAI_API_KEY', { infer: true }));
    this.model = config.get('OPENAI_CHAT_MODEL', { infer: true });
  }

  async *stream(messages: ChatMessage[], signal?: AbortSignal): AsyncIterable<string> {
    // Gemini takes system text separately, and calls the assistant role "model".
    const systemInstruction = messages
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n\n');
    const contents = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));

    try {
      const stream = await this.client.models.generateContentStream({
        model: this.model,
        contents,
        config: { systemInstruction: systemInstruction || undefined, abortSignal: signal },
      });
      for await (const chunk of stream) {
        if (chunk.text) yield chunk.text;
      }
    } catch (error) {
      throw toAiProviderError(error);
    }
  }
}
