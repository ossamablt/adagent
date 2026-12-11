import { Module } from '@nestjs/common';
import { LlmModule } from '../llm/llm.module.js';
import { GenerationsController } from './generations.controller.js';

@Module({
  imports: [LlmModule],
  controllers: [GenerationsController],
})
export class GenerationsModule {}
