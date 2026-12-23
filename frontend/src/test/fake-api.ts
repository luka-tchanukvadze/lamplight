import { vi } from 'vitest';
import type { CartItem, Order, OrderStatus, Product, Quote } from '@/lib/api';

export const lamp: Product = {
  id: 'aaaaaaaa-0000-4000-8000-000000000001',
  slug: 'lamp',
  name: 'Lamp',
  description: 'A lamp',
  imageUrl: '/products/desk-lamp.webp',
  priceCents: 5000,
  stock: 3,
};

export const mug: Product = {
  ...lamp,
  id: 'aaaaaaaa-0000-4000-8000-000000000002',
  slug: 'mug',
  name: 'Mug',
};

export const ORDER_ID = 'bbbbbbbb-0000-4000-8000-000000000001';

export function orderWith(status: OrderStatus): Order {
  return {
    id: ORDER_ID,
    status,
    subtotalCents: 5000,
    shippingCents: 700,
    totalCents: 5700,
    createdAt: '2000-01-01T12:00:00.000Z',
    items: [
      {
        productId: lamp.id,
        name: lamp.name,
        imageUrl: lamp.imageUrl,
        quantity: 1,
        unitPriceCents: 5000,
        lineTotalCents: 5000,
      },
    ],
  };
}

// On purpose not what the browser would work out: 3 cents of shipping. A test
// that sees this number knows it came from the server
export function quoteFor(items: CartItem[], products: Product[] = [lamp, mug]): Quote {
  const lines = items.map(({ productId, quantity }) => {
    const product = products.find(({ id }) => id === productId)!;

    return {
      product,
      quantity,
      lineTotalCents: product.priceCents * quantity,
      hasEnoughStock: quantity <= product.stock,
    };
  });
  const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);

  return {
    lines,
    missingProductIds: [],
    subtotalCents,
    shippingCents: 3,
    totalCents: subtotalCents + 3,
    freeShippingGapCents: 1234,
    canCheckout: lines.every((line) => line.hasEnoughStock),
  };
}

interface Reply {
  status?: number;
  body: unknown;
}

type Handler = (
  body: { items: CartItem[]; status: OrderStatus },
  headers: Headers,
) => Reply | Promise<Reply>;

// Replaces fetch. A handler that throws is a connection that broke
export function fakeApi(routes: Record<string, Handler>) {
  const fetchMock = vi.fn(async (url: string, init: RequestInit = {}) => {
    const route = `${init.method ?? 'GET'} ${new URL(url).pathname}`;
    const handler = routes[route];
    if (!handler) throw new Error(`No fake route for ${route}`);

    const body = JSON.parse(String(init.body ?? '{}')) as Parameters<Handler>[0];
    const reply = await handler(body, new Headers(init.headers));

    return Response.json(reply.body, { status: reply.status ?? 200 });
  });
  vi.stubGlobal('fetch', fetchMock);

  return fetchMock;
}
