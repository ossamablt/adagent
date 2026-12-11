import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.product.findMany({ orderBy: { id: 'asc' } });
  }

  // Returns the product, or null when no product has this id.
  findById(id: number) {
    return this.prisma.product.findUnique({ where: { id } });
  }
}
