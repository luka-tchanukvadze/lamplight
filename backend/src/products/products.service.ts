import { Injectable } from '@nestjs/common';
import type { Product } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  // No paging: the seeded catalog is a dozen rows. A real catalog would need it
  list(): Promise<Product[]> {
    return this.prisma.product.findMany({
      orderBy: [{ createdAt: 'asc' }, { slug: 'asc' }],
    });
  }
}
