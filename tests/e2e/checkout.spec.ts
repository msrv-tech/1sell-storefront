import { test, expect } from '@playwright/test';

test('checkout page creates order via API', async ({ page }) => {
  await page.route('**/api/orders', async route => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 'o-e2e-1', status: 'new', total: 1 }) });
      return;
    }
    await route.continue();
  });

  await page.goto('/checkout');
  await page.getByRole('button', { name: /Создать заказ|Create order/i }).isVisible();
  await page.fill('textarea', '[{"sku":"p-e2e-2","qty":1}]');
  await page.getByRole('button', { name: /Создать заказ|Create order/i }).click();
  await expect(page.locator('pre')).toContainText(/"id":\s*"o-e2e-1"/);
});


