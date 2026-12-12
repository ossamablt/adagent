import { Module } from '@nestjs/common';
import { AdsModule } from '../ads/ads.module.js';
import { LlmModule } from '../llm/llm.module.js';
import { GenerationsController } from './generations.controller.js';
import { GenerationsService } from './generations.service.js';

@Module({
  imports: [AdsModule, LlmModule],
  controllers: [GenerationsController],
  providers: [GenerationsService],
})
export class GenerationsModule {}
