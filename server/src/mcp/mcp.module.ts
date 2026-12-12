import { Module } from '@nestjs/common';
import { AdsModule } from '../ads/ads.module.js';
import { ProductsModule } from '../products/products.module.js';
import { McpController } from './mcp.controller.js';

@Module({
  imports: [AdsModule, ProductsModule],
  controllers: [McpController],
})
export class McpModule {}
