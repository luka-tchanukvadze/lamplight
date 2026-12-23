import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { MAX_LINES } from '../src/cart/cart-lines';
import type { Product } from '../src/generated/prisma/client';
import {
  createProduct,
  emptyDatabase,
  startApp,
  type TestApp,
} from './helpers';

// Both routes take the same cart, so they have to refuse the same things
describe.each(['/cart/quote', '/orders'])('what %s accepts', (route) => {
  let ctx: TestApp;
  let lamp: Product;

  beforeAll(async () => {
    ctx = await startApp();
    await emptyDatabase(ctx.prisma);
    lamp = await createProduct(ctx.prisma, {
      slug: 'lamp',
      priceCents: 6000,
      stock: 1000,
    });
  });

  afterAll(() => ctx.app.close());

  const send = (body: object) =>
    request(ctx.app.getHttpServer()).post(route).send(body);

  it.each([
    ['is missing', undefined],
    ['is null', null],
    ['is text', 'lamp'],
    ['is an object', { productId: randomUUID(), quantity: 1 }],
    ['holds a list', [[]]],
    ['holds an empty object', [{}]],
    ['holds null', [null]],
    ['holds text', ['lamp']],
    ['holds a number', [1]],
  ])('answers 400 when items %s', async (_name, items) => {
    await send({ items }).expect(400);
  });

  it.each([
    ['zero', 0],
    ['negative', -1],
    ['a fraction', 1.5],
    ['text', '2'],
    ['too large', 100],
  ])('answers 400 for a quantity that is %s', async (_name, quantity) => {
    await send({ items: [{ productId: lamp.id, quantity }] }).expect(400);
  });

  it('answers 400 for one line more than the maximum', async () => {
    const line = { productId: lamp.id, quantity: 1 };
    const full = Array<typeof line>(MAX_LINES).fill(line);

    const accepted = await send({ items: full });
    expect(accepted.ok).toBe(true);

    await send({ items: [...full, line] }).expect(400);
  });
});
