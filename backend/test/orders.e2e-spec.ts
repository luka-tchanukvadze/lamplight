import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { Product } from '../src/generated/prisma/client';
import type { OrderResponse } from '../src/orders/order.response';
import {
  createProduct,
  emptyDatabase,
  startApp,
  stockOf,
  type TestApp,
} from './helpers';

describe('orders', () => {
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

  const order = (items: unknown, key?: string) => {
    const call = request(ctx.app.getHttpServer()).post('/orders');
    if (key) void call.set('Idempotency-Key', key);

    return call.send({ items });
  };

  const setStatus = (id: string, status: string) =>
    request(ctx.app.getHttpServer())
      .patch(`/orders/${id}/status`)
      .send({ status });

  describe('creating', () => {
    it('saves the order and its items, and takes the stock', async () => {
      const response = await order([
        { productId: lamp.id, quantity: 2 },
        { productId: mug.id, quantity: 1 },
      ]).expect(201);
      const { id } = response.body as OrderResponse;

      const saved = await ctx.prisma.order.findUniqueOrThrow({
        where: { id },
        include: { items: { orderBy: { unitPriceCents: 'desc' } } },
      });

      expect(saved).toMatchObject({
        status: 'PENDING',
        subtotalCents: 13850,
        shippingCents: 0,
        totalCents: 13850,
        items: [
          { quantity: 2, unitPriceCents: 6000, lineTotalCents: 12000 },
          { quantity: 1, unitPriceCents: 1850, lineTotalCents: 1850 },
        ],
      });
      expect(await stockOf(ctx.prisma, lamp.id)).toBe(3);
      expect(await stockOf(ctx.prisma, mug.id)).toBe(0);
    });

    it('ignores prices sent by the client', async () => {
      const response = await request(ctx.app.getHttpServer())
        .post('/orders')
        .send({
          items: [
            {
              productId: lamp.id,
              quantity: 1,
              priceCents: 1,
              unitPriceCents: 1,
              lineTotalCents: 1,
            },
          ],
          subtotalCents: 1,
          totalCents: 1,
        })
        .expect(201);

      expect(response.body).toMatchObject({
        subtotalCents: 6000,
        totalCents: 6700,
        items: [{ unitPriceCents: 6000, lineTotalCents: 6000 }],
      });
    });

    it('keeps the price that was paid when the product price changes', async () => {
      const created = await order([{ productId: lamp.id, quantity: 1 }]);
      const { id } = created.body as OrderResponse;

      await ctx.prisma.product.update({
        where: { id: lamp.id },
        data: { priceCents: 9900 },
      });

      const response = await request(ctx.app.getHttpServer())
        .get(`/orders/${id}`)
        .expect(200);

      expect(response.body).toMatchObject({
        totalCents: 6700,
        items: [{ unitPriceCents: 6000 }],
      });
    });

    it('answers 409 when stock is short, and changes nothing', async () => {
      const response = await order([
        { productId: lamp.id, quantity: 1 },
        { productId: mug.id, quantity: 2 },
      ]).expect(409);

      expect(response.body).toMatchObject({
        code: 'INSUFFICIENT_STOCK',
        shortages: [{ productId: mug.id, requested: 2, available: 1 }],
      });

      // The lamp had enough stock, and still has all of it
      expect(await stockOf(ctx.prisma, lamp.id)).toBe(5);
      expect(await stockOf(ctx.prisma, mug.id)).toBe(1);
      expect(await ctx.prisma.order.count()).toBe(0);
      expect(await ctx.prisma.orderItem.count()).toBe(0);
    });

    it('rejects an empty order and an unknown product', async () => {
      await order([]).expect(400);

      const response = await order([
        { productId: randomUUID(), quantity: 1 },
      ]).expect(400);

      expect(response.body).toMatchObject({ code: 'UNKNOWN_PRODUCT' });
    });
  });

  describe('retrying with an idempotency key', () => {
    it('returns the first order instead of making a second one', async () => {
      const key = randomUUID();
      const items = [{ productId: lamp.id, quantity: 1 }];

      const first = await order(items, key).expect(201);
      const second = await order(items, key).expect(201);

      expect((second.body as OrderResponse).id).toBe(
        (first.body as OrderResponse).id,
      );
      expect(await stockOf(ctx.prisma, lamp.id)).toBe(4);
    });

    it('refuses the same key for a different cart', async () => {
      const key = randomUUID();

      await order([{ productId: lamp.id, quantity: 1 }], key).expect(201);
      await order([{ productId: lamp.id, quantity: 2 }], key).expect(422);
    });

    it('returns the order that took the last item, and not "sold out"', async () => {
      const key = randomUUID();
      const items = [{ productId: mug.id, quantity: 1 }];

      const first = await order(items, key).expect(201);
      const second = await order(items, key).expect(201);

      expect((second.body as OrderResponse).id).toBe(
        (first.body as OrderResponse).id,
      );
      expect(await stockOf(ctx.prisma, mug.id)).toBe(0);
    });

    it('rejects a key that is not a UUID', async () => {
      await order([{ productId: lamp.id, quantity: 1 }], 'abc').expect(400);
      expect(await stockOf(ctx.prisma, lamp.id)).toBe(5);
    });
  });

  describe('changing status', () => {
    const placeOrder = async (): Promise<string> => {
      const response = await order([{ productId: lamp.id, quantity: 2 }]);

      return (response.body as OrderResponse).id;
    };

    it('marks an order as paid', async () => {
      const response = await setStatus(await placeOrder(), 'PAID').expect(200);

      expect(response.body).toMatchObject({ status: 'PAID' });
      expect(await stockOf(ctx.prisma, lamp.id)).toBe(3);
    });

    it('gives the stock back when an order is cancelled', async () => {
      const id = await placeOrder();
      expect(await stockOf(ctx.prisma, lamp.id)).toBe(3);

      await setStatus(id, 'CANCELLED').expect(200);

      expect(await stockOf(ctx.prisma, lamp.id)).toBe(5);
    });

    it('gives the stock back when a paid order is cancelled', async () => {
      const id = await placeOrder();
      await setStatus(id, 'PAID').expect(200);

      const response = await setStatus(id, 'CANCELLED').expect(200);

      expect(response.body).toMatchObject({ status: 'CANCELLED' });
      expect(await stockOf(ctx.prisma, lamp.id)).toBe(5);
    });

    it('refuses a change that is not allowed', async () => {
      const id = await placeOrder();
      await setStatus(id, 'CANCELLED').expect(200);

      const response = await setStatus(id, 'PAID').expect(409);

      expect(response.body).toMatchObject({ code: 'INVALID_STATUS_CHANGE' });
    });

    it('answers 400 for a made up status and 404 for a missing order', async () => {
      await setStatus(await placeOrder(), 'LOST').expect(400);
      await setStatus(randomUUID(), 'PAID').expect(404);
      await request(ctx.app.getHttpServer())
        .get(`/orders/${randomUUID()}`)
        .expect(404);
    });
  });

  it('has a database that refuses negative stock on its own', async () => {
    await expect(
      ctx.prisma.product.update({
        where: { id: mug.id },
        data: { stock: -1 },
      }),
    ).rejects.toThrow(/product_stock_check/);
  });
});
