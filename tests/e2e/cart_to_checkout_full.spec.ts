import { test, expect } from '@playwright/test'

test('full cart flow: add-to-cart → change qty → apply promo → checkout', async ({ page }) => {
  // Отслеживаем вызовы API
  const apiCalls: { url: string; method: string; status: number }[] = []
  
  page.on('response', async (resp) => {
    const url = resp.url()
    const method = resp.request().method()
    const status = resp.status()
    
    // Логируем вызовы к /cart и /orders
    if (url.includes('/api/cart') || url.includes('/api/orders')) {
      console.log(`API CALL: ${method} ${url} → ${status}`)
      apiCalls.push({ url, method, status })
    }
  })

  // Подготавливаем сессию для авторизации на checkout
  await page.addInitScript(() => {
    // @ts-ignore
    window.localStorage?.setItem('sf_session_v1', JSON.stringify({ email: 'e2e-cart@test.local' }))
  })

  // 1. Переходим на главную страницу (каталог)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /каталог/i })).toBeVisible()

  // 2. Ищем и добавляем товар в корзину
  const addButton = page.getByRole('button', { name: /добавить в корзину/i }).first()
  await addButton.waitFor({ state: 'visible', timeout: 10000 })
  await addButton.click()

  // Проверяем тост об успешном добавлении
  await expect(page.getByText(/добавлено в корзину/i)).toBeVisible({ timeout: 5000 })

  // 3. Переходим в корзину
  await page.goto('/cart')
  await expect(page.getByRole('heading', { name: /корзина/i })).toBeVisible()

  // Проверяем что товар есть в корзине
  const cartItems = page.locator('div.sf-card').first()
  await expect(cartItems).toBeVisible()

  // 4. Изменяем количество товара
  const qtyInput = page.locator('input[type="number"]').first()
  await expect(qtyInput).toBeVisible()
  await qtyInput.fill('2')
  await qtyInput.blur()

  // Ждем немного для обработки
  await page.waitForTimeout(500)

  // Проверяем, что количество изменилось
  await expect(qtyInput).toHaveValue('2')

  // 5. Применяем промокод
  const promoInput = page.getByPlaceholder('Промокод')
  await promoInput.fill('SALE10')
  await page.getByRole('button', { name: /применить/i }).click()

  // Ожидаем отображение скидки
  await expect(page.getByText(/скидка.*₽/i)).toBeVisible({ timeout: 5000 })

  // 6. Переходим к checkout
  await page.getByRole('link', { name: /оформить заказ/i }).click()
  await expect(page.getByRole('heading', { name: /чекаут/i })).toBeVisible({ timeout: 10000 })

  // Заполняем форму checkout
  await page.fill('input:below(:text("Имя"))', 'E2E Cart Test').catch(() => {})
  await page.fill('input:below(:text("Email"))', 'e2e-cart@test.local').catch(() => {})
  await page.getByPlaceholder('Строка адреса').fill('Test Street 123')
  await page.getByPlaceholder('Город').fill('TestCity')
  await page.getByPlaceholder('Индекс').fill('12345')
  await page.getByPlaceholder('Страна').fill('RU')

  // Получаем реальный offer_id для заказа
  const productsResp = await page.request.get('/api/catalog/products?page=1&pageSize=24')
  const productsJson = (await productsResp.json()) as any
  const list: any[] = Array.isArray(productsJson) ? productsJson
    : (productsJson?.items || productsJson?.results || productsJson?.data || productsJson?.products || [])
  
  let offerId: string | null = null
  let price = 0
  
  // Пытаемся найти p-100 из сидера или любой другой товар
  const preferred = [{ id: 'p-100' }, ...list]
  for (const p of preferred) {
    const pid = p?.id || p?.product_id || p?.external_id
    if (!pid) continue
    const resp = await page.request.get(`/api/catalog/offers?product_id=${encodeURIComponent(String(pid))}`)
    const arr = (await resp.json()) as any[]
    if (Array.isArray(arr) && arr.length > 0) {
      const preferredOffer = arr.find(o => o.id === 'p-100-s' || o.sku === 'p-100-s') || arr[0]
      offerId = String(preferredOffer?.id || preferredOffer?.sku || preferredOffer?.product_id)
      price = Number(preferredOffer?.price || 0)
      if (offerId) break
    }
  }

  if (!offerId) {
    test.skip(true, 'no offers found for creating order')
  }

  // Заполняем items для заказа
  const payload = [{ offer_id: offerId, qty: 2, price: price > 0 ? price : 100 }]
  await page.fill('textarea', JSON.stringify(payload))

  // Создаем заказ
  await page.getByRole('button', { name: /создать заказ/i }).click()

  // Ожидаем редирект на страницу подтверждения
  try {
    await Promise.race([
      page.waitForURL(/\/order-placed(\?|$)/, { timeout: 25000 }),
      page.getByRole('heading', { name: /заказ оформлен/i }).waitFor({ state: 'visible', timeout: 25000 }),
    ])
  } catch (e) {
    console.log('Failed to navigate to order-placed, checking if order was created...')
  }

  // Проверяем наличие заголовка о размещении заказа
  await expect(page.getByRole('heading', { name: /заказ оформлен/i })).toBeVisible({ timeout: 20000 })

  // 7. Проверяем, что были корректные вызовы API
  console.log('\n=== API Calls Summary ===')
  apiCalls.forEach(call => {
    console.log(`${call.method} ${call.url} → ${call.status}`)
  })

  // Проверяем наличие вызовов к /cart
  const cartCalls = apiCalls.filter(c => c.url.includes('/api/cart'))
  expect(cartCalls.length).toBeGreaterThan(0)
  console.log(`✓ Found ${cartCalls.length} cart API calls`)

  // Проверяем наличие вызовов к /orders
  const orderCalls = apiCalls.filter(c => c.url.includes('/api/orders'))
  expect(orderCalls.length).toBeGreaterThan(0)
  console.log(`✓ Found ${orderCalls.length} orders API calls`)

  // Проверяем, что был POST запрос для создания заказа
  const orderPostCalls = orderCalls.filter(c => c.method === 'POST')
  expect(orderPostCalls.length).toBeGreaterThan(0)
  console.log(`✓ Found ${orderPostCalls.length} POST orders calls`)
})

