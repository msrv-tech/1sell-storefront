import { test, expect } from '@playwright/test';

test('checkout page creates order via API', async ({ page }) => {
  await page.addInitScript(() => {
    // @ts-ignore
    window.localStorage?.setItem('sf_session_v1', JSON.stringify({ email: 'e2e@test.local' }))
  })
  await page.route('**/api/orders', async route => {
    if (route.request().method() === 'POST') {
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 'o-e2e-1', status: 'new', total: 1 }) });
      return;
    }
    await route.continue();
  });

  await page.goto('/checkout');
  await page.getByRole('button', { name: /Создать заказ|Create order/i }).isVisible();
  // заполняем обязательные поля формы
  await page.fill('input[placeholder="Строка адреса"]', 'Main St 1')
  await page.fill('input[placeholder="Город"]', 'City')
  await page.fill('input[placeholder="Индекс"]', '10000')
  await page.fill('input[placeholder="Страна"]', 'RU')
  await page.fill('input:below(:text("Имя"))', 'Tester').catch(() => {})
  await page.fill('input:below(:text("Email"))', 'e2e@test.local').catch(() => {})
  await page.fill('textarea', '[{"sku":"p-e2e-2","qty":1}]');
  await page.getByRole('button', { name: /Создать заказ|Create order/i }).click();
  await expect(page).toHaveURL(/\/order-placed\?/) ;
});


