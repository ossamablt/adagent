import { All, Controller, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { AdsService } from '../ads/ads.service.js';
import { ProductsService } from '../products/products.service.js';

@Controller('mcp')
export class McpController {
  private readonly node: ReturnType<typeof toNodeHandler>;

  constructor(
    private readonly products: ProductsService,
    private readonly ads: AdsService,
  ) {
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
              .describe(
                'Product id: a positive whole number, taken from list_products',
              ),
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

      server.registerTool(
        'save_ad',
        {
          description:
            'Save ONE ad for a product in the database. Call it once per ad: three ads means three calls. The product must already exist: get its id from list_products or get_product first. Write the ad using only facts from get_product; never invent prices, sizes or features. Returns the id of the saved ad.',
          inputSchema: z.object({
            productId: z
              .number()
              .int()
              .positive()
              .describe(
                'Id of the product this ad is for: a positive whole number, taken from list_products or get_product',
              ),
            language: z
              .enum(['ar', 'fr', 'en'])
              .describe(
                'Language the ad is written in: "ar" (Arabic), "fr" (French) or "en" (English)',
              ),
            title: z
              .string()
              .min(3)
              .max(80)
              .describe('Ad headline, a strong hook, 3 to 80 characters'),
            text: z
              .string()
              .min(10)
              .max(600)
              .describe(
                'Ad body text, short and based only on facts from get_product, 10 to 600 characters',
              ),
            cta: z
              .string()
              .min(2)
              .max(40)
              .describe('Call to action, e.g. "Order now", 2 to 40 characters'),
          }),
          outputSchema: z.object({
            adId: z.number().int().describe('Id of the ad that was saved'),
          }),
          // It writes a new row (not read-only), never changes or deletes an
          // existing one (not destructive), and calling it twice saves two ads
          // (not idempotent).
          annotations: {
            readOnlyHint: false,
            destructiveHint: false,
            idempotentHint: false,
          },
        },
        async ({ productId, language, title, text, cta }) => {
          // The AI never chooses the model: this server doesn't know which one
          // is calling it, so every ad saved through MCP is marked 'mcp'.
          const ad = await this.ads.create({
            productId,
            language,
            title,
            text,
            cta,
            model: 'mcp',
          });
          if (!ad) {
            return {
              isError: true,
              content: [
                {
                  type: 'text',
                  text: `No product with id ${productId}. Call list_products to see the valid ids, then try again.`,
                },
              ],
            };
          }
          return {
            structuredContent: { adId: ad.id },
            content: [
              {
                type: 'text',
                text: `Saved ad ${ad.id} for product ${productId}.`,
              },
            ],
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
