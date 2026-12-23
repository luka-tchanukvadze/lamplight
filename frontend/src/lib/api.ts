// The only file that talks to the backend. The types mirror its responses

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  priceCents: number;
  stock: number;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface QuoteLine {
  product: Product;
  quantity: number;
  lineTotalCents: number;
  hasEnoughStock: boolean;
}

export interface Quote {
  lines: QuoteLine[];
  missingProductIds: string[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  // Zero when shipping is already free
  freeShippingGapCents: number;
  canCheckout: boolean;
}

export type OrderStatus = 'PENDING' | 'PAID' | 'CANCELLED';

export interface Order {
  id: string;
  status: OrderStatus;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  createdAt: string;
  items: {
    productId: string;
    name: string;
    imageUrl: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
  }[];
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

// fetch on its own waits for ever when a server accepts a request and then hangs
const TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  constructor(
    message: string,
    // 0 means the request never got an answer
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// True when the server understood the request and said no. Anything else, no
// answer or a 5xx, leaves open whether the request did its work
export function isRefusal(error: unknown): boolean {
  return error instanceof ApiError && error.status >= 400 && error.status < 500;
}

async function http<T>(path: string, init: RequestInit = {}): Promise<T> {
  const signals = [AbortSignal.timeout(TIMEOUT_MS), init.signal].filter((signal) => signal != null);
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      signal: AbortSignal.any(signals),
      // Prices and stock must never come from a cache
      cache: 'no-store',
      // Only with a body. On a GET it would make the browser ask for permission
      // first, with a second request
      headers: { ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...init.headers },
    });

    // Inside the try, because the connection can also break halfway
    if (response.ok) return (await response.json()) as T;
  } catch (error) {
    // React Query cancels requests it no longer needs, and has to see that
    if (init.signal?.aborted) throw error;
    throw new ApiError('The shop is not responding. Check that the API is running.', 0);
  }

  const body = (await response.json().catch(() => ({}))) as {
    message?: string | string[];
    code?: string;
  };
  // Validation errors arrive as a list, one entry per problem
  const message = Array.isArray(body.message) ? body.message.join('. ') : body.message;

  throw new ApiError(
    message ?? `Request failed with status ${response.status}`,
    response.status,
    body.code,
  );
}

export const api = {
  products: (signal?: AbortSignal) => http<Product[]>('/products', { signal }),

  quote: (items: CartItem[], signal?: AbortSignal) =>
    http<Quote>('/cart/quote', { method: 'POST', body: JSON.stringify({ items }), signal }),

  order: (id: string, signal?: AbortSignal) =>
    http<Order>(`/orders/${encodeURIComponent(id)}`, { signal }),

  // Ids and quantities only. The server decides what everything costs
  createOrder: (items: CartItem[], idempotencyKey: string) =>
    http<Order>('/orders', {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({ items }),
    }),

  changeOrderStatus: (id: string, status: OrderStatus) =>
    http<Order>(`/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};
