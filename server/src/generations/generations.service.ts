import {
  BadGatewayException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { AdsService } from '../ads/ads.service.js';
import { LLM_PROVIDER } from '../llm/llm-provider.js';
import type { LlmProvider } from '../llm/llm-provider.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateGeneration } from './generations.schemas.js';

@Injectable()
export class GenerationsService {
  private readonly logger = new Logger(GenerationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly adsService: AdsService,
    @Inject(LLM_PROVIDER) private readonly llm: LlmProvider,
  ) {}

  async create({ productId, language }: CreateGeneration) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) throw new NotFoundException(`Product ${productId} not found`);

    let result;
    try {
      result = await this.llm.writeAds({
        productName: product.name,
        description: `${product.description} Price: ${product.price} DZD.`,
        language,
      });
    } catch (error) {
      this.logger.error(error);
      throw new BadGatewayException('The AI provider failed. Try again.');
    }

    // Every generated ad is saved.
    const ads = await this.adsService.createMany(
      result.ads.map((ad) => ({
        productId,
        language,
        title: ad.title,
        text: ad.text,
        cta: ad.cta,
        model: result.model,
      })),
    );

    return {
      ads: ads.map(({ id, title, text, cta }) => ({ id, title, text, cta })),
      model: result.model,
    };
  }
}
