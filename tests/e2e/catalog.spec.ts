import { test, expect } from '@playwright/test';

test('catalog loads and can open product', async ({ page }) => {
  // Stub products to avoid dependency on external API
  await page.route('**/api/catalog/products**', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        { id: 'p-e2e-1', title: 'E2E Product', brand: 'Test', category: 'e2e' },
      ]),
    });
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Каталог|Catalog/i })).toBeVisible();
  const items = page.locator('ul >> li');
  await expect(items.first()).toBeVisible();
  await items.first().locator('a').click();
  await expect(page).toHaveURL(/\/product\/p-e2e-1/);
});


