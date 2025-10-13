import { test, expect } from '@playwright/test';

test('payment intent and confirm before order creation', async ({ page }) => {
  await page.addInitScript(() => {
    // @ts-ignore
    window.localStorage?.setItem('sf_session_v1', JSON.stringify({ email: 'e2e@test.local' }))
  })
  // Mock payments
  await page.route('**/api/payments/intent', async route => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ amount: 1000, currency: 'RUB', payment_intent: 'pi-e2e-1', client_secret: 'cs-e2e' }) });
      return;
    }
    await route.continue();
  });
  await page.route('**/api/payments/confirm', async route => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ payment_intent: 'pi-e2e-1', status: 'succeeded' }) });
      return;
    }
    await route.continue();
  });
  await page.route('**/api/orders', async route => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 'o-e2e-2', status: 'new', total: 1 }) });
      return;
    }
    await route.continue();
  });

  await page.goto('/checkout');
  // обязательные поля
  await page.fill('input[placeholder="Строка адреса"]', 'Main St 1')
  await page.fill('input[placeholder="Город"]', 'City')
  await page.fill('input[placeholder="Индекс"]', '10000')
  await page.fill('input[placeholder="Страна"]', 'RU')
  await page.fill('input:below(:text("Имя"))', 'Tester').catch(() => {})
  await page.fill('input:below(:text("Email"))', 'e2e@test.local').catch(() => {})
  await page.getByRole('button', { name: /Создать платёж|Платёж создан/i }).isVisible();
  await page.getByRole('button', { name: /Создать платёж/i }).click();
  await expect(page.getByText(/PI: pi-e2e-1/)).toBeVisible();
  await page.getByRole('button', { name: /Подтвердить оплату/i }).click();
  await page.fill('#items-json', '[{"sku":"p-e2e-2","qty":1}]');
  await page.getByRole('button', { name: /Создать заказ|Create order/i }).click();
  await expect(page).toHaveURL(/\/order-placed\?/) ;
});


