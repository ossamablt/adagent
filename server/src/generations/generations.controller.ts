import { Body, Controller, Post } from '@nestjs/common';
import { GenerationsService } from './generations.service.js';
import { createGenerationSchema } from './generations.schemas.js';
import type { CreateGeneration } from './generations.schemas.js';

@Controller('generations')
export class GenerationsController {
  constructor(private readonly generations: GenerationsService) {}

  @Post()
  create(@Body({ schema: createGenerationSchema }) body: CreateGeneration) {
    return this.generations.create(body);
  }
}
