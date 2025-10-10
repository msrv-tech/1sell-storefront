import { test, expect } from '@playwright/test'

test('oauth google stub flow', async ({ page }) => {
  await page.goto('/account')
  await page.getByRole('button', { name: /Войти через Google/i }).click()
  await expect(page).toHaveURL(/\/account(\?|$)/)
  await expect(page.getByText(/Вы вошли как: google.user@example.com/i)).toBeVisible()
})


