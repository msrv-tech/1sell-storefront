/**
 * E2E happy-path (PLAN-SF-078):
 * - Открыть PDP, добавить в корзину
 * - Перейти в /checkout, заполнить email и адрес
 * - Создать заказ (редирект на /order-status?id=...)
 */
import { test, expect } from '@playwright/test'

test('happy path: add to cart -> checkout -> order status redirect', async ({ page }) => {
  test.slow()
  await page.goto('/product/womens-heels')
  await page.getByRole('button', { name: /в корзину/i }).click()
  await page.goto('/checkout')
  // Email
  const email = `e2e+${Date.now()}@example.com`
  const emailInput = page.getByLabel('Email')
  if (await emailInput.isVisible()) {
    await emailInput.fill(email)
  }
  // Адрес
  await page.getByPlaceholder('Строка адреса').fill('Test street 1')
  await page.getByPlaceholder('Город').fill('Test City')
  await page.getByPlaceholder('Индекс').fill('123456')
  await page.getByPlaceholder('Страна').fill('RU')
  // Items JSON: из корзины
  await page.getByRole('button', { name: /из корзины/i }).click()
  // Создать заказ
  await page.getByRole('button', { name: /создать заказ/i }).click()
  await page.waitForURL(/\/order-status\?id=/, { timeout: 15_000 })
  expect(page.url()).toMatch(/\/order-status\?id=/)
})


