import { AdsService } from './ads.service.js';
import type { NewAd } from './ads.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

describe('AdsService', () => {
  const ad: NewAd = {
    productId: 4,
    language: 'fr',
    title: 'Un titre',
    text: 'Un texte assez long pour une annonce.',
    cta: 'Commandez',
    model: 'mcp',
  };
  let prisma: {
    product: { findUnique: ReturnType<typeof vi.fn> };
    ad: {
      create: ReturnType<typeof vi.fn>;
      createManyAndReturn: ReturnType<typeof vi.fn>;
    };
  };
  let service: AdsService;

  beforeEach(() => {
    prisma = {
      product: { findUnique: vi.fn() },
      ad: { create: vi.fn(), createManyAndReturn: vi.fn() },
    };
    service = new AdsService(prisma as unknown as PrismaService);
  });

  it('create() returns null and saves nothing when the product is missing', async () => {
    prisma.product.findUnique.mockResolvedValue(null);

    await expect(service.create({ ...ad, productId: 99 })).resolves.toBeNull();

    expect(prisma.product.findUnique).toHaveBeenCalledWith({
      where: { id: 99 },
    });
    expect(prisma.ad.create).not.toHaveBeenCalled();
  });

  it('create() saves the ad with the given fields when the product exists', async () => {
    const saved = { id: 7, ...ad, createdAt: new Date() };
    prisma.product.findUnique.mockResolvedValue({ id: 4 });
    prisma.ad.create.mockResolvedValue(saved);

    await expect(service.create(ad)).resolves.toBe(saved);

    expect(prisma.ad.create).toHaveBeenCalledWith({ data: ad });
  });

  it('createMany() passes the rows to createManyAndReturn', async () => {
    const rows = [{ id: 1, ...ad }];
    prisma.ad.createManyAndReturn.mockResolvedValue(rows);

    await expect(service.createMany([ad])).resolves.toBe(rows);

    expect(prisma.ad.createManyAndReturn).toHaveBeenCalledWith({ data: [ad] });
  });
});
