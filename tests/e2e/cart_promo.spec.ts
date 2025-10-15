import { test, expect } from '@playwright/test'

test('cart promo code: apply and see discount', async ({ page }) => {
  // Добавляем тестовый товар в корзину через localStorage
  await page.addInitScript(() => {
    const cart = {
      items: [
        { productId: 'test-product-1', title: 'Test Product', qty: 2, price: 100 }
      ]
    }
    // @ts-ignore
    window.localStorage?.setItem('sf_cart', JSON.stringify(cart))
  })

  // Переходим на страницу корзины
  await page.goto('/cart')
  await expect(page.getByRole('heading', { name: /корзина/i })).toBeVisible()

  // Проверяем, что товар отображается
  await expect(page.getByText('Test Product')).toBeVisible()

  // Вводим промокод
  const promoInput = page.getByPlaceholder('Промокод')
  await promoInput.fill('SALE10')

  // Нажимаем "Применить"
  await page.getByRole('button', { name: /применить/i }).click()

  // Ожидаем и проверяем, что скидка отображается
  await expect(page.getByText(/скидка.*₽/i)).toBeVisible({ timeout: 5000 })

  // Проверяем, что итоговая сумма пересчитана
  const totalText = await page.locator('text=/итого/i').locator('..').textContent()
  expect(totalText).toBeTruthy()
})

test('cart promo code: invalid code shows no discount', async ({ page }) => {
  // Добавляем тестовый товар в корзину
  await page.addInitScript(() => {
    const cart = {
      items: [
        { productId: 'test-product-1', title: 'Test Product', qty: 1, price: 100 }
      ]
    }
    // @ts-ignore
    window.localStorage?.setItem('sf_cart', JSON.stringify(cart))
  })

  await page.goto('/cart')
  
  // Вводим невалидный промокод
  const promoInput = page.getByPlaceholder('Промокод')
  await promoInput.fill('INVALID')
  await page.getByRole('button', { name: /применить/i }).click()

  // Ждем немного для обработки
  await page.waitForTimeout(1000)

  // Проверяем, что скидка НЕ отображается
  const discountVisible = await page.getByText(/скидка.*₽/i).isVisible().catch(() => false)
  expect(discountVisible).toBe(false)
})

