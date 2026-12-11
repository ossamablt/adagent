import { Module } from '@nestjs/common';
import { GroqProvider } from './groq.provider.js';
import { LLM_PROVIDER } from './llm-provider.js';

@Module({
  providers: [{ provide: LLM_PROVIDER, useClass: GroqProvider }],
  exports: [LLM_PROVIDER],
})
export class LlmModule {}
