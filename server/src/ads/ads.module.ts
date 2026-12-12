import { Module } from '@nestjs/common';
import { AdsService } from './ads.service.js';

// PrismaModule is global, so PrismaService is available without importing it.
@Module({
  providers: [AdsService],
  exports: [AdsService],
})
export class AdsModule {}
