import { expect, type Page, test } from '@playwright/test';
import { addToCart, expectOrderPage, placeOrder } from './helpers';

const API = 'http://localhost:3001';
const PRODUCT = 'Potted Boxwood';

async function stock(page: Page): Promise<number> {
  const products = (await (await page.request.get(`${API}/products`)).json()) as {
    name: string;
    stock: number;
  }[];

  return products.find((product) => product.name === PRODUCT)!.stock;
}

// The moment that matters is a few milliseconds long: both tabs have looked for
// an order that is on its way, and neither can see the one of the other yet
// Hitting it with two clicks is luck, so every tab is kept blind to the record
// of the other one until it has written its own
function hideTheOtherTab(): void {
  const { getItem, setItem } = Storage.prototype;
  let hasOrdered = false;

  Storage.prototype.setItem = function (key, value) {
    if (key === 'mini-checkout.checkout') hasOrdered = true;
    setItem.call(this, key, value);
  };
  Storage.prototype.getItem = function (key) {
    return key === 'mini-checkout.checkout' && !hasOrdered ? null : getItem.call(this, key);
  };
}

test('makes one order when two tabs order the same cart at the same moment', async ({
  page,
  context,
}) => {
  await context.addInitScript(hideTheOtherTab);
  const before = await stock(page);
  await addToCart(page, PRODUCT);
  const tabs = [page, await context.newPage()];

  // Nothing is answered until both tabs have asked, so neither can learn from
  // the answer of the other one
  const keys: (string | undefined)[] = [];
  const bothAsked = Promise.withResolvers<void>();
  await context.route(`${API}/orders`, async (route) => {
    if (route.request().method() === 'POST') {
      keys.push(route.request().headers()['idempotency-key']);
      if (keys.length === 2) bothAsked.resolve();
      await bothAsked.promise;
    }
    await route.continue();
  });

  for (const tab of tabs) await placeOrder(tab);
  for (const tab of tabs) await expectOrderPage(tab);

  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
  expect(tabs[1]?.url()).toBe(tabs[0]?.url());
  expect(await stock(page)).toBe(before - 1);
});
