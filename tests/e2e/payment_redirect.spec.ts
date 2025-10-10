import { test, expect } from '@playwright/test';

test('redirect payment flow', async ({ page }) => {
  await page.route('**/api/payments/provider/create', async route => {
    if (route.request().method() === 'POST') {
      const base = 'http://localhost:3000';
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ token: 'pt-redirect', redirect_url: base + '/payments/provider/pt-redirect?amount=1000&return_url=' + encodeURIComponent(base + '/checkout') }) });
      return;
    }
    await route.continue();
  });
  await page.route('**/api/payments/provider/confirm', async route => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ token: 'pt-redirect', status: 'succeeded' }) });
      return;
    }
    await route.continue();
  });

  await page.goto('/checkout');
  await page.getByRole('button', { name: /Оплата через провайдера/i }).click();
  // Авто-редирект обратно из провайдера — проверяем конечный URL
  await expect(page).toHaveURL(/\/checkout.*paid=1/);
});


