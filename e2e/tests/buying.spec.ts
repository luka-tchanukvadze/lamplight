import { expect, test } from '@playwright/test';
import { addToCart, cartButton, expectOrderPage, placeOrder } from './helpers';

test('buys from the shop, through the cart, to the receipt', async ({ page }) => {
  await addToCart(page, 'Arc Desk Lamp');
  await cartButton(page).click();
  const cart = page.getByRole('dialog', { name: 'Your cart' });
  await expect(cart.getByText('Free if you add $11.00')).toBeVisible();

  await cart.getByRole('button', { name: 'One more Arc Desk Lamp' }).click();
  await expect(cart.getByText('Free', { exact: true })).toBeVisible();
  await cart.getByRole('link', { name: 'Go to checkout' }).click();
  await page.getByRole('button', { name: 'Place order' }).click();

  await expectOrderPage(page);
  const receipt = page.getByRole('region', { name: 'Receipt' });
  await expect(receipt.getByText('2 x $89.00')).toBeVisible();
  await expect(receipt.getByText('$178.00').last()).toBeVisible();
  await expect(cartButton(page)).toHaveText('Open Cart');
});

test('pays for an order, and cancels it after a reload', async ({ page }) => {
  await addToCart(page, 'Lay-Flat Notebook');
  await placeOrder(page);
  await expectOrderPage(page);

  await page.getByRole('button', { name: 'Mark as paid' }).click();
  await expect(page.getByRole('heading', { name: 'Paid, thank you' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Paid, thank you' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel order' }).click();
  await page.getByRole('button', { name: 'Yes, cancel it' }).click();

  await expect(page.getByRole('heading', { name: 'This order was cancelled' })).toBeVisible();
});

test('sells the last camera to one of two buyers', async ({ browser }) => {
  // Two contexts are two people: they do not share a cart
  const buyers = await Promise.all(
    [1, 2].map(async () => {
      const page = await (await browser.newContext()).newPage();
      await addToCart(page, '35mm Rangefinder');
      await page.goto('/checkout');
      await expect(page.getByRole('button', { name: 'Place order' })).toBeEnabled();
      return page;
    }),
  );

  await Promise.all(
    buyers.map((page) => page.getByRole('button', { name: 'Place order' }).click()),
  );

  const results = await Promise.all(
    buyers.map(async (page) => {
      const won = page.getByRole('heading', { name: 'Your order is in' });
      const lost = page.getByText('Not enough stock for 35mm Rangefinder');
      await expect(won.or(lost)).toBeVisible();
      return (await won.isVisible()) ? 'won' : 'lost';
    }),
  );
  expect(results.sort()).toEqual(['lost', 'won']);
});

test.describe('on a small phone', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });

  test('buys something, and nothing sticks out of the screen', async ({ page }) => {
    const sticksOut = () =>
      page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

    await addToCart(page, 'Cedar Jar Candle');
    expect(await sticksOut()).toBe(false);
    await placeOrder(page);
    await expectOrderPage(page);
    expect(await sticksOut()).toBe(false);
  });
});
