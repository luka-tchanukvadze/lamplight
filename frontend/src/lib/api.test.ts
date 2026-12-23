import { describe, expect, it, vi } from 'vitest';
import { fakeApi, ORDER_ID, orderWith } from '@/test/fake-api';
import { api, isRefusal } from './api';

const failure = (call: Promise<unknown>) => call.catch((error: unknown) => error);

describe('api', () => {
  it('names a content type only when there is a body', async () => {
    const seen: (string | null)[] = [];
    fakeApi({
      'GET /products': (_body, headers) => {
        seen.push(headers.get('content-type'));
        return { body: [] };
      },
      [`PATCH /orders/${ORDER_ID}/status`]: (_body, headers) => {
        seen.push(headers.get('content-type'));
        return { body: orderWith('PAID') };
      },
    });

    await api.products();
    await api.changeOrderStatus(ORDER_ID, 'PAID');

    expect(seen).toEqual([null, 'application/json']);
  });

  it('gives up on a server that never answers', async () => {
    const timeout = new AbortController();
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(timeout.signal);
    vi.stubGlobal(
      'fetch',
      (_url: string, { signal }: { signal: AbortSignal }) =>
        new Promise((_resolve, reject) =>
          signal.addEventListener('abort', () => reject(signal.reason as Error)),
        ),
    );

    const result = failure(api.products());
    timeout.abort();

    expect(await result).toMatchObject({ name: 'ApiError', status: 0 });
  });

  it('counts an answer that breaks off halfway as no answer', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve(new Response('{"id": "b', { status: 201 })));

    expect(await failure(api.products())).toMatchObject({ status: 0 });
  });

  it.each([
    [400, true],
    [409, true],
    [500, false],
    [503, false],
  ])('status %i is a refusal: %s', async (status, expected) => {
    fakeApi({ 'GET /products': () => ({ status, body: { message: 'No' } }) });

    expect(isRefusal(await failure(api.products()))).toBe(expected);
  });
});
