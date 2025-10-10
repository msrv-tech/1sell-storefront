import { test, expect } from '@playwright/test';

test('full paid checkout flow', async ({ page }) => {
  // Mock catalog to ensure determinism
  await page.route('**/api/catalog/products**', async route => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 'p-flow-1', title: 'Flow Product', brand: 'Test', category: 'flow' }]) });
  });
  // Mock payments provider create/confirm and orders creation
  await page.route('**/api/payments/provider/create', async route => {
    if (route.request().method() === 'POST') {
      const base = 'http://localhost:3000';
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ token: 'pt-flow', redirect_url: base + '/payments/provider/pt-flow?amount=1000&return_url=' + encodeURIComponent(base + '/checkout') }) });
      return;
    }
    await route.continue();
  });
  await page.route('**/api/payments/provider/confirm', async route => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ token: 'pt-flow', status: 'succeeded' }) });
      return;
    }
    await route.continue();
  });
  await page.route('**/api/orders', async route => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 'o-flow-1', status: 'new', total: 1 }) });
      return;
    }
    await route.continue();
  });

  // Go to catalog, add to cart
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Каталог|Catalog/i })).toBeVisible();
  await page.getByRole('button', { name: /В корзину|Add to cart/i }).first().click();

  // Go to checkout and pay via provider
  await page.goto('/checkout');
  await page.getByRole('button', { name: /Оплата через провайдера/i }).click();
  await expect(page).toHaveURL(/\/checkout.*paid=1/);

  // Create order
  await page.fill('#items-json', '[{"sku":"p-flow-1","qty":1}]');
  await page.getByRole('button', { name: /Создать заказ|Create order/i }).click();
  await expect(page.locator('pre')).toContainText(/"id":\s*"o-flow-1"/);
});


