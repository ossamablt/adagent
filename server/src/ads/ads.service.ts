import { Injectable } from '@nestjs/common';
import type { Language } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface NewAd {
  productId: number;
  language: Language;
  title: string;
  text: string;
  cta: string;
  // The model that wrote this ad. Stored as-is.
  model: string;
}

// The only place that writes ads to the database.
@Injectable()
export class AdsService {
  constructor(private readonly prisma: PrismaService) {}

  // Saves ONE ad. Returns null when the product does not exist, so the caller
  // (the MCP tool) can turn that into a readable error instead of a crash.
  async create(input: NewAd) {
    const product = await this.prisma.product.findUnique({
      where: { id: input.productId },
    });
    if (!product) return null;

    return this.prisma.ad.create({ data: input });
  }

  // Saves several ads in one query (used by direct mode).
  createMany(data: NewAd[]) {
    return this.prisma.ad.createManyAndReturn({ data });
  }
}
