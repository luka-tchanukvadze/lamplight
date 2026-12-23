import { randomUUID } from 'node:crypto';
import { Test, type TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import type { CartLine } from '../src/cart/cart-lines';
import type { Product } from '../src/generated/prisma/client';
import { OrdersService } from '../src/orders/orders.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { createProduct, emptyDatabase, stockOf } from './helpers';

// Every query is held back a little. Without this, one order can finish before
// the next one starts, nothing overlaps, and the tests pass even with broken
// locking. With it, the transactions are really open at the same time
const QUERY_DELAY_MS = 25;

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

const fulfilled = (results: PromiseSettledResult<unknown>[]) =>
  results.filter((result) => result.status === 'fulfilled');

const reasons = (results: PromiseSettledResult<unknown>[]) =>
  results
    .filter((result) => result.status === 'rejected')
    .map((result) => result.reason as unknown);

const SOLD_OUT = expect.objectContaining({
  status: 409,
  response: expect.objectContaining({ code: 'INSUFFICIENT_STOCK' }) as unknown,
}) as unknown;

describe('parallel orders', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let orders: OrdersService;
  let last: Product;
  let plenty: Product;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    await moduleRef.init();

    prisma = moduleRef.get(PrismaService);

    const slowPrisma = prisma.$extends({
      query: {
        async $allOperations({ args, query }) {
          await sleep(QUERY_DELAY_MS);

          return (await query(args)) as unknown;
        },
      },
    });

    orders = new OrdersService(slowPrisma as unknown as PrismaService);
  });

  afterAll(() => moduleRef.close());

  beforeEach(async () => {
    await emptyDatabase(prisma);
    last = await createProduct(prisma, {
      slug: 'last-one',
      priceCents: 1000,
      stock: 1,
    });
    plenty = await createProduct(prisma, {
      slug: 'plenty',
      priceCents: 1000,
      stock: 100,
    });
  });

  const orderInParallel = (carts: CartLine[][], key?: string) =>
    Promise.allSettled(carts.map((cart) => orders.create(cart, key)));

  it('sells the last item once when two people buy it together', async () => {
    const cart = [{ productId: last.id, quantity: 1 }];
    const results = await orderInParallel([cart, cart]);

    expect(fulfilled(results)).toHaveLength(1);
    expect(reasons(results)).toEqual([SOLD_OUT]);
    expect(await stockOf(prisma, last.id)).toBe(0);
    expect(await prisma.order.count()).toBe(1);
  });

  it('sells exactly the stock when more people want it', async () => {
    await prisma.product.update({
      where: { id: last.id },
      data: { stock: 5 },
    });

    const cart = [{ productId: last.id, quantity: 1 }];
    const results = await orderInParallel(Array<CartLine[]>(20).fill(cart));

    expect(fulfilled(results)).toHaveLength(5);
    // The reason matters too. Without the stock condition the CHECK constraint
    // still stops the sale, but the buyer gets a server error
    expect(reasons(results)).toEqual(Array(15).fill(SOLD_OUT));
    expect(await stockOf(prisma, last.id)).toBe(0);
    expect(await prisma.order.count()).toBe(5);
  });

  it('does not deadlock when carts list products in opposite order', async () => {
    const [a, b] = [
      { productId: last.id, quantity: 1 },
      { productId: plenty.id, quantity: 1 },
    ];
    await prisma.product.update({
      where: { id: last.id },
      data: { stock: 100 },
    });

    const carts = Array.from({ length: 10 }, (_, i) =>
      i % 2 ? [a, b] : [b, a],
    );

    expect(fulfilled(await orderInParallel(carts))).toHaveLength(10);
  });

  it('makes one order when the same request arrives twice', async () => {
    const cart = [{ productId: last.id, quantity: 1 }];
    const results = await orderInParallel([cart, cart], randomUUID());

    // Both succeed: the second one is handed the first one's order, and is not
    // told that the item it just bought is sold out
    expect(fulfilled(results)).toHaveLength(2);
    expect(await prisma.order.count()).toBe(1);
    expect(await stockOf(prisma, last.id)).toBe(0);
  });

  it('refuses a second cart that arrives with the same key', async () => {
    const results = await orderInParallel(
      [
        [{ productId: plenty.id, quantity: 1 }],
        [{ productId: plenty.id, quantity: 2 }],
      ],
      randomUUID(),
    );

    expect(fulfilled(results)).toHaveLength(1);
    expect(reasons(results)).toEqual([
      expect.objectContaining({ status: 422 }) as unknown,
    ]);
    expect(await prisma.order.count()).toBe(1);
  });

  it('ends cancelled, with the stock back, when paid and cancelled together', async () => {
    const { id } = await orders.create([{ productId: plenty.id, quantity: 3 }]);

    const [pay, cancel] = await Promise.allSettled([
      orders.changeStatus(id, 'PAID'),
      orders.changeStatus(id, 'CANCELLED'),
    ]);

    // Paying may come first and work, or come second and be refused. Cancelling
    // is allowed from both statuses, so it always works
    expect(cancel.status).toBe('fulfilled');
    if (pay.status === 'rejected') {
      expect(pay.reason).toMatchObject({ status: 409 });
    }
    expect((await orders.get(id)).status).toBe('CANCELLED');
    expect(await stockOf(prisma, plenty.id)).toBe(100);
  });

  it('returns stock once when an order is cancelled twice', async () => {
    const order = await orders.create([{ productId: plenty.id, quantity: 3 }]);

    const results = await Promise.allSettled([
      orders.changeStatus(order.id, 'CANCELLED'),
      orders.changeStatus(order.id, 'CANCELLED'),
    ]);

    expect(fulfilled(results)).toHaveLength(1);
    expect(await stockOf(prisma, plenty.id)).toBe(100);
  });
});
