import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { Quote } from '../src/cart/cart.service';
import type { Product } from '../src/generated/prisma/client';
import {
  createProduct,
  emptyDatabase,
  startApp,
  type TestApp,
} from './helpers';

describe('catalog and cart quote', () => {
  let ctx: TestApp;
  let lamp: Product;
  let mug: Product;

  beforeAll(async () => {
    ctx = await startApp();
  });

  afterAll(() => ctx.app.close());

  beforeEach(async () => {
    await emptyDatabase(ctx.prisma);
    lamp = await createProduct(ctx.prisma, {
      slug: 'lamp',
      priceCents: 6000,
      stock: 5,
    });
    mug = await createProduct(ctx.prisma, {
      slug: 'mug',
      priceCents: 1850,
      stock: 1,
    });
  });

  const quote = (items: unknown) =>
    request(ctx.app.getHttpServer()).post('/cart/quote').send({ items });

  it('lists products with price and stock', async () => {
    const response = await request(ctx.app.getHttpServer())
      .get('/products')
      .expect(200);

    expect(response.body).toEqual([
      expect.objectContaining({ slug: 'lamp', priceCents: 6000, stock: 5 }),
      expect.objectContaining({ slug: 'mug', priceCents: 1850, stock: 1 }),
    ]);
  });

  it('calculates line totals, subtotal, shipping and total', async () => {
    const response = await quote([
      { productId: lamp.id, quantity: 1 },
      { productId: mug.id, quantity: 1 },
    ]).expect(200);
    const body = response.body as Quote;

    expect(body).toMatchObject({
      subtotalCents: 7850,
      shippingCents: 700,
      totalCents: 8550,
      canCheckout: true,
    });
    expect(
      body.lines.find((line) => line.product.id === lamp.id)?.lineTotalCents,
    ).toBe(6000);
  });

  it('flags a line that asks for more than the stock', async () => {
    const response = await quote([{ productId: mug.id, quantity: 2 }]);
    const body = response.body as Quote;

    expect(body.canCheckout).toBe(false);
    expect(body.lines[0]?.hasEnoughStock).toBe(false);
  });

  it('reports products that no longer exist instead of failing', async () => {
    const gone = randomUUID();
    const response = await quote([
      { productId: lamp.id, quantity: 1 },
      { productId: gone, quantity: 1 },
    ]).expect(200);

    expect(response.body).toMatchObject({
      missingProductIds: [gone],
      subtotalCents: 6000,
      canCheckout: false,
    });
  });

  it('prices an empty cart at zero', async () => {
    const response = await quote([]).expect(200);

    expect(response.body).toMatchObject({ totalCents: 0, canCheckout: false });
  });

  it('says how much is missing for free shipping', async () => {
    const small = await quote([{ productId: lamp.id, quantity: 1 }]);
    const large = await quote([{ productId: lamp.id, quantity: 2 }]);

    expect(small.body).toMatchObject({ freeShippingGapCents: 4000 });
    expect(large.body).toMatchObject({ freeShippingGapCents: 0 });
  });
});
