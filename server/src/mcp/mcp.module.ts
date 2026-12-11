import { Module } from '@nestjs/common';
import { ProductsModule } from '../products/products.module.js';
import { McpController } from './mcp.controller.js';

@Module({
  imports: [ProductsModule],
  controllers: [McpController],
})
export class McpModule {}
