import { test, expect } from '@playwright/test'

// Happy-path: простая работа с аккаунтом (логин, адрес, метод оплаты)
test('account happy-path: login, add address and payment method', async ({ page }) => {
  await page.goto('/account')

  // Login (email in local storage under the hood)
  await page.fill('#email-input', 'user@example.com')
  await page.getByRole('button', { name: /Продолжить|Continue/i }).click()
  await expect(page.getByText(/user@example.com/i)).toBeVisible()

  // Switch to Addresses tab and add address
  await page.getByRole('button', { name: /Адреса/i }).click()
  await expect(page.getByRole('heading', { name: /Адреса доставки/i })).toBeVisible()
  await page.fill('input[placeholder="Строка адреса"]', 'Main St 1')
  await page.fill('input[placeholder="Город"]', 'Metropolis')
  await page.fill('input[placeholder="Страна"]', 'US')
  await page.getByRole('button', { name: /Добавить|Add/i }).click()
  await expect(page.getByText(/Main St 1/i)).toBeVisible()

  // Switch to Payment Methods and add card
  await page.getByRole('button', { name: /Платёжные методы/i }).click()
  await expect(page.getByRole('heading', { name: /Платёжные методы/i })).toBeVisible()
  await page.fill('input[placeholder="Последние 4 цифры"]', '1111')
  await page.getByRole('button', { name: /Добавить карту|Add card/i }).click()
  await expect(page.getByText(/\*\*\*\* 1111/)).toBeVisible()
})
