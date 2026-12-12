import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AdsService } from '../ads/ads.service.js';
import { ProductsService } from '../products/products.service.js';
import { McpController } from './mcp.controller.js';

// Sends one raw JSON-RPC request to the stateless /mcp endpoint. The handler
// may answer as plain JSON or as an SSE stream, so accept both.
async function rpc(app: INestApplication, method: string, params?: unknown) {
  const res = await request(app.getHttpServer())
    .post('/mcp')
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/json, text/event-stream')
    .send({ jsonrpc: '2.0', id: 1, method, params });
  const body = res.text;
  const json = res.type.includes('event-stream')
    ? body
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trim())
        .find((data) => data.startsWith('{'))!
    : body;
  return JSON.parse(json) as {
    result?: any;
    error?: { code: number; message: string };
  };
}

const validAd = {
  productId: 4,
  language: 'ar',
  title: 'عنوان الإعلان',
  text: 'نص الإعلان الذي يصف المنتج بوضوح.',
  cta: 'اطلب الآن',
};

describe('McpController', () => {
  let app: INestApplication;
  const products = { list: vi.fn(), findById: vi.fn() };
  const ads = { create: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      controllers: [McpController],
      providers: [
        { provide: ProductsService, useValue: products },
        { provide: AdsService, useValue: ads },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const callSaveAd = (args: unknown) =>
    rpc(app, 'tools/call', { name: 'save_ad', arguments: args });

  it('tools/list returns the 3 tools, with save_ad described', async () => {
    const { result } = await rpc(app, 'tools/list', {});

    expect(result.tools.map((t: { name: string }) => t.name)).toEqual([
      'list_products',
      'get_product',
      'save_ad',
    ]);
    const saveAd = result.tools.find(
      (t: { name: string }) => t.name === 'save_ad',
    );
    expect(saveAd.annotations).toEqual({
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
    });
    expect(Object.keys(saveAd.inputSchema.properties).sort()).toEqual([
      'cta',
      'language',
      'productId',
      'text',
      'title',
    ]);
    expect(saveAd.outputSchema.properties).toHaveProperty('adId');
  });

  it('save_ad saves the ad and returns its id', async () => {
    ads.create.mockResolvedValue({ id: 12 });

    const { result } = await callSaveAd(validAd);

    expect(ads.create).toHaveBeenCalledTimes(1);
    expect(ads.create).toHaveBeenCalledWith({ ...validAd, model: 'mcp' });
    expect(result.isError).not.toBe(true);
    expect(result.structuredContent).toEqual({ adId: 12 });
    expect(result.content[0].text).toBe('Saved ad 12 for product 4.');
  });

  it('save_ad returns an isError result for an unknown product', async () => {
    ads.create.mockResolvedValue(null);

    const { result } = await callSaveAd({ ...validAd, productId: 99 });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toBe(
      'No product with id 99. Call list_products to see the valid ids, then try again.',
    );
  });

  it('save_ad rejects an empty title before the handler runs', async () => {
    const { result } = await callSaveAd({ ...validAd, title: '' });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('Input validation error');
    expect(ads.create).not.toHaveBeenCalled();
  });

  it.each([-1, 1.5])('save_ad rejects productId %s', async (productId) => {
    const { result } = await callSaveAd({ ...validAd, productId });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('Input validation error');
    expect(ads.create).not.toHaveBeenCalled();
  });
});
