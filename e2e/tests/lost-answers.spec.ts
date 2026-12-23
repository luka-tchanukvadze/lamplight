import { expect, type Page, test } from '@playwright/test';
import { addToCart, cartButton, expectOrderPage, placeOrder } from './helpers';

const ORDERS = 'http://localhost:3001/orders';

// Lets the order reach the server and hands the answer over later, or never
async function holdAnswer(page: Page): Promise<{ arrived: Promise<void>; release: () => void }> {
  const arrived = Promise.withResolvers<void>();
  const released = Promise.withResolvers<void>();

  await page.route(
    ORDERS,
    async (route) => {
      const response = await route.fetch();
      arrived.resolve();
      await released.promise;
      await route.fulfill({ response });
    },
    { times: 1 },
  );

  return { arrived: arrived.promise, release: released.resolve };
}

test('finds the order again when its answer was lost, also after a reload', async ({ page }) => {
  // All three of them, so afterwards the shop is sold out
  await addToCart(page, 'Twin Bell Clock', 3);
  await page.route(
    ORDERS,
    async (route) => {
      expect((await route.fetch()).status()).toBe(201);
      await route.abort();
    },
    { times: 1 },
  );

  await placeOrder(page);
  await expect(page.getByText('Your order has no answer yet')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Try again' }).click();

  await expectOrderPage(page);
  await expect(page.getByText('3 x $34.00')).toBeVisible();
  await expect(cartButton(page)).toHaveText('Open Cart');
});

test('keeps what a second tab adds while the order is on its way', async ({ page, context }) => {
  const { arrived, release } = await holdAnswer(page);
  await addToCart(page, 'Birch Enamel Mug');
  await placeOrder(page);
  await arrived;

  const secondTab = await context.newPage();
  await addToCart(secondTab, 'Steel Ballpoint');
  release();

  await expectOrderPage(page);
  await expect(page.getByText('Birch Enamel Mug')).toBeVisible();
  await cartButton(secondTab).click();
  const cart = secondTab.getByRole('dialog', { name: 'Your cart' });
  await expect(cart.getByText('Steel Ballpoint')).toBeVisible();
  await expect(cart.getByText('Birch Enamel Mug')).toBeHidden();
});

test('tells a buyer who left the checkout page that the order went through', async ({ page }) => {
  const { arrived, release } = await holdAnswer(page);
  await addToCart(page, 'Midnight Mug');
  await placeOrder(page);
  await arrived;

  await page.getByRole('link', { name: 'Lamplight' }).click();
  await expect(page.getByText('Still waiting to hear about your order.')).toBeVisible();
  release();

  await page.getByRole('link', { name: 'See your order' }).click();
  await expectOrderPage(page);
  await expect(page.getByText('Your order went through.')).toBeHidden();
  await expect(cartButton(page)).toHaveText('Open Cart');
});
