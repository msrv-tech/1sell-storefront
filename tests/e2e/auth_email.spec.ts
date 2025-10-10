import { test, expect } from '@playwright/test'

test('email registration/login UI', async ({ page }) => {
  await page.goto('/account')
  await page.fill('#email-input', 'newuser@example.com')
  await page.getByRole('button', { name: /Продолжить|Continue/i }).click()
  await expect(page.getByText(/Вы вошли как: newuser@example.com/i)).toBeVisible()
})


