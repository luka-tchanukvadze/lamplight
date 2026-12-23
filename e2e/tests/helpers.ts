import { expect, type Page } from '@playwright/test';

// The stock is filled once per run and the tests run side by side, so every
// test buys products that no other test touches

export async function addToCart(page: Page, name: string, quantity = 1): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: `Add ${name} to cart` }).click();

  for (let count = 1; count < quantity; count += 1) {
    await page.getByRole('button', { name: `One more ${name}` }).click();
  }
}

export async function placeOrder(page: Page): Promise<void> {
  await page.goto('/checkout');
  await page.getByRole('button', { name: 'Place order' }).click();
}

export async function expectOrderPage(page: Page): Promise<void> {
  await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}$/);
  await expect(page.getByRole('heading', { name: 'Your order is in' })).toBeVisible();
}

export const cartButton = (page: Page) => page.getByRole('button', { name: /open cart/i });
