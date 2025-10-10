import { test, expect } from '@playwright/test'

test('oauth vk stub flow', async ({ page }) => {
  await page.goto('/account')
  await page.getByRole('button', { name: /Войти через VK/i }).click()
  await expect(page).toHaveURL(/\/account(\?|$)/)
  await expect(page.getByText(/Вы вошли как: vk.user@example.com/i)).toBeVisible()
})


