import { All, Controller, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { ProductsService } from '../products/products.service.js';

@Controller('mcp')
export class McpController {
  private readonly node: ReturnType<typeof toNodeHandler>;

  constructor(private readonly products: ProductsService) {
    // Stateless: the factory runs once per request, so every request gets a
    // fresh McpServer. Simple, and it scales without sticky sessions.
    const handler = createMcpHandler(() => {
      const server = new McpServer({ name: 'adagent', version: '0.1.0' });

      server.registerTool(
        'list_products',
        {
          description:
            'List every product in the online store. Use this first, when you need to know which products exist or need a product id. Returns id, name, description, price in Algerian dinars (DZD) and category.',
          // The tool only reads data: it changes nothing.
          annotations: { readOnlyHint: true },
        },
        async () => {
          const list = await this.products.list();
          return {
            content: [{ type: 'text', text: JSON.stringify(list) }],
          };
        },
      );

      server.registerTool(
        'get_product',
        {
          description:
            'Get the full details of ONE product (name, description, price in DZD, category). Use it when you already have a product id. If you do not have an id yet, call list_products first to find it.',
          inputSchema: z.object({
            id: z
              .number()
              .int()
              .positive()
              .describe('Product id: a positive whole number, taken from list_products'),
          }),
          annotations: { readOnlyHint: true },
        },
        async ({ id }) => {
          const product = await this.products.findById(id);
          if (!product) {
            return {
              isError: true,
              content: [
                {
                  type: 'text',
                  text: `No product with id ${id}. Call list_products to see the valid ids, then try again.`,
                },
              ],
            };
          }
          return {
            content: [{ type: 'text', text: JSON.stringify(product) }],
          };
        },
      );

      return server;
    });

    this.node = toNodeHandler(handler);
  }

  // NestJS has already read the body, so pass req.body as the third argument
  // instead of letting the MCP handler read the consumed stream again.
  @All()
  handle(@Req() req: Request, @Res() res: Response) {
    return this.node(req, res, req.body);
  }
}
