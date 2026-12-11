import {
  BadGatewayException,
  Body,
  Controller,
  Inject,
  Logger,
  Post,
} from '@nestjs/common';
import { LLM_PROVIDER } from '../llm/llm-provider.js';
import type { LlmProvider } from '../llm/llm-provider.js';
import { createGenerationSchema } from './generations.schemas.js';
import type { CreateGeneration } from './generations.schemas.js';

@Controller('generations')
export class GenerationsController {
  private readonly logger = new Logger(GenerationsController.name);

  constructor(@Inject(LLM_PROVIDER) private readonly llm: LlmProvider) {}

  @Post()
  async create(@Body({ schema: createGenerationSchema }) body: CreateGeneration) {
    try {
      return await this.llm.writeAds(body);
    } catch (error) {
      this.logger.error(error);
      throw new BadGatewayException('The AI provider failed. Try again.');
    }
  }
}
