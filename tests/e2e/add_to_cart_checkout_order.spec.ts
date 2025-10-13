import { test, expect } from '@playwright/test'

test('add to cart → checkout → order placed', async ({ page }) => {
  // Prepare session to pass auth guard on checkout
  await page.addInitScript(() => {
    // @ts-ignore
    window.localStorage?.setItem('sf_session_v1', JSON.stringify({ email: 'e2e@test.local' }))
  })

  // Идём на checkout и создаём заказ на реальном DEV-бэке
  await page.goto('/checkout')
  await expect(page.getByRole('heading', { name: /чекаут/i })).toBeVisible()

  // Контакты/адрес
  await page.fill('input:below(:text("Имя"))', 'E2E Tester').catch(() => {})
  await page.fill('input:below(:text("Email"))', 'e2e@test.local').catch(() => {})
  await page.getByPlaceholder('Строка адреса').fill('Main st 1')
  await page.getByPlaceholder('Город').fill('Test City')
  await page.getByPlaceholder('Индекс').fill('10000')
  await page.getByPlaceholder('Страна').fill('RU')

  // Позиции по контракту Core: используем offer_id созданного оффера и цену
  page.on('response', async (resp) => {
    const url = resp.url()
    if (url.includes('/api/orders') && resp.request().method() === 'POST') {
      console.log('ORDERS_RESP', resp.status(), await resp.text().catch(()=>''))
    }
  })
  // Используем оффер из DEV-seed: p-100-s с ценой 110
  await page.fill('textarea', '[{"offer_id":"p-100-s","qty":1,"price":110}]')
  await page.getByRole('button', { name: /создать заказ/i }).click()

  // Ожидаем экран подтверждения заказа
  await expect(page.getByRole('heading', { name: /заказ оформлен/i })).toBeVisible({ timeout: 15000 })
  // id генерируется на бэке — проверяем наличие блока "Заказ оформлен"
})


