import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import type { Product } from '../src/generated/prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';

export interface TestApp {
  app: INestApplication<App>;
  prisma: PrismaService;
}

export async function startApp(): Promise<TestApp> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);

  // A real port, because parallel requests would otherwise each try to open one
  await app.listen(0);

  return { app, prisma: app.get(PrismaService) };
}

export async function emptyDatabase(prisma: PrismaService): Promise<void> {
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
}

export function createProduct(
  prisma: PrismaService,
  data: { slug: string; priceCents: number; stock: number },
): Promise<Product> {
  return prisma.product.create({
    data: {
      name: data.slug,
      description: 'A test product',
      imageUrl: '/products/test.webp',
      ...data,
    },
  });
}

export async function stockOf(
  prisma: PrismaService,
  id: string,
): Promise<number> {
  const product = await prisma.product.findUniqueOrThrow({ where: { id } });

  return product.stock;
}
