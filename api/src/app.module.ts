import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ChatModule } from './chat/chat.module';
import { AiProviderErrorFilter } from './common/ai-provider-error.filter';
import { validateEnv } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { DocumentsModule } from './documents/documents.module';
import { HealthController } from './health/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      // The shared .env lives in the project root, one level above /api.
      envFilePath: ['../.env', '.env'],
      validate: validateEnv,
    }),
    DatabaseModule,
    DocumentsModule,
    ChatModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_FILTER, useClass: AiProviderErrorFilter }],
})
export class AppModule {}
