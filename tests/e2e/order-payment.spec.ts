import { expect, test } from '@playwright/test'
import { createServer, type Server } from 'node:http'

const providerUrl = 'https://payment.example.test/synthetic-order'
const buyerOrderId = 'buyer-web-order'
const buyerToken = 'test-order-owner'
const buyerProviderUrl = 'https://payment.example.test/buyer-order'
let core: Server
let saved: { id: string; key: string; session: string } | undefined
let started = false
let paid = false
let creationRequests = 0
let buyerStarted = false
let buyerPaid = false

test.beforeAll(async () => {
  core = createServer(async (req, res) => {
    const json = (status: number, body: unknown) => {
      res.writeHead(status, { 'content-type': 'application/json' })
      res.end(JSON.stringify(body))
    }
    if (req.headers.host !== '127.0.0.1') return json(404, {})
    if (req.url === '/api/v1/meta/sale-terms') {
      return json(200, { tenant_id: 'test-shop', version: null, document_url: null })
    }
    if (req.url === '/api/v1/meta/address-config') return json(200, { enabled: false })
    if (req.url === '/api/v1/cart') {
      const items = req.method === 'GET' ? [{ offer_id: 'offer', qty: 1, title: 'Тестовый товар', price: 10 }] : []
      return json(200, { id: 'cart', items, total: items.length * 10 })
    }

    const buyerOrderPath = `/api/v1/orders/${buyerOrderId}`
    if (req.url === buyerOrderPath || req.url === `${buyerOrderPath}/checkout/payment`) {
      if (req.headers.authorization !== `Bearer ${buyerToken}`) return json(401, {})
      if (req.url === buyerOrderPath) return json(200, { id: buyerOrderId, status: 'new', items: [] })
      if (req.method === 'POST') {
        for await (const chunk of req) if (chunk.length) return json(400, {})
        buyerStarted = true
      }
      return json(200, {
        order_id: buyerOrderId, amount: '58.40', currency: 'RUB',
        payment_status: buyerPaid ? 'succeeded' : buyerStarted ? 'requires_action' : 'not_started',
        reservation_state: buyerPaid ? 'consumed' : 'held',
        next_action: buyerStarted && !buyerPaid ? { type: 'redirect', redirect_url: buyerProviderUrl } : null,
      })
    }

    const session = req.headers['x-guest-order-session']
    if (req.url === '/api/v1/orders' && req.method === 'POST') {
      let body = ''
      for await (const chunk of req) body += chunk
      const { id } = JSON.parse(body)
      const key = req.headers['idempotency-key']
      if (typeof session !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(session) || typeof key !== 'string') {
        return json(400, {})
      }
      creationRequests += 1
      if (!saved) {
        saved = { id, key, session }
        req.socket.destroy()
        return
      }
      if (id !== saved.id || key !== saved.key || session !== saved.session) return json(409, {})
      res.setHeader('X-Guest-Order-Session', session)
      return json(201, { id, status: 'new', total: 25.75 })
    }

    if (saved && req.url === `/api/v1/orders/${saved.id}/checkout/payment`) {
      if (session !== saved.session || req.headers.authorization) return json(401, {})
      if (req.method === 'POST') {
        for await (const chunk of req) if (chunk.length) return json(400, {})
        started = true
      }
      return json(200, {
        order_id: saved.id, payment_id: started ? 'test-payment' : null,
        amount: '25.75', currency: 'RUB',
        payment_status: paid ? 'succeeded' : started ? 'requires_action' : 'not_started',
        reservation_state: paid ? 'consumed' : 'held',
        next_action: started && !paid ? { type: 'redirect', redirect_url: providerUrl } : null,
      })
    }
    return json(404, {})
  })
  await new Promise<void>((resolve, reject) => {
    core.once('error', reject)
    core.listen(3102, '127.0.0.1', resolve)
  })
})

test.afterAll(async () => {
  await new Promise<void>(resolve => core.close(() => resolve()))
})

test('guest retries order creation and reconciles payment after returning from the provider', async ({ page }) => {
  await page.context().route(providerUrl, route => {
    paid = true
    return route.fulfill({
      status: 303,
      headers: { location: `http://127.0.0.1:3101/checkout/return?src=checkout&order_id=${saved!.id}` },
    })
  })

  await page.goto('/checkout')
  await expect(page.getByText('Тестовый товар')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Создать платёж' })).toHaveCount(0)
  await page.getByLabel('Имя', { exact: true }).fill('Тестовый покупатель')
  await page.getByLabel('Email', { exact: true }).fill('guest@example.test')
  await page.getByPlaceholder('Строка адреса').fill('Тестовая улица, 1')
  await page.getByPlaceholder('Город').fill('Тестовый город')
  await page.getByPlaceholder('Индекс').fill('123456')
  await page.getByPlaceholder('Страна').fill('Россия')

  const create = page.getByRole('button', { name: 'Создать заказ' })
  await create.click()
  await expect(page.getByText('Request failed 502')).toBeVisible()
  const cookies = await page.context().cookies('http://127.0.0.1:3101/api/orders')
  expect(cookies.find(cookie => cookie.value === saved!.session)).toMatchObject({
    httpOnly: true, secure: true, sameSite: 'Lax', path: '/api/orders',
  })
  await create.click()
  await expect(page.getByText('К оплате 25.75 RUB')).toBeVisible()
  expect(creationRequests).toBe(2)
  expect(page.url()).not.toContain(saved!.session)
  const foreign = await page.request.get('/api/orders/another-order/checkout/payment', {
    headers: { 'X-Guest-Order-Session': saved!.session },
  })
  expect(foreign.status()).toBe(401)

  await page.getByRole('button', { name: 'Перейти к оплате' }).click()
  await expect(page).toHaveURL(/\/checkout\/return\?src=checkout&order_id=web-/)
  await expect(page.getByText('Оплата подтверждена')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Перейти к оплате' })).toHaveCount(0)
})

test('buyer resumes payment from the order details page', async ({ page }) => {
  await page.addInitScript(token => {
    localStorage.setItem('sf_session_v1', JSON.stringify({ email: 'buyer@example.test', token }))
  }, buyerToken)
  await page.context().route(buyerProviderUrl, route => {
    buyerPaid = true
    return route.fulfill({
      status: 303,
      headers: { location: `http://127.0.0.1:3101/checkout/return?order_id=${buyerOrderId}` },
    })
  })

  await page.goto(`/orders/${buyerOrderId}`)
  await expect(page.getByRole('heading', { name: `Заказ #${buyerOrderId}` })).toBeVisible()
  await expect(page.getByText('К оплате 58.40 RUB')).toBeVisible()
  await page.getByRole('button', { name: 'Перейти к оплате' }).click()
  await expect(page).toHaveURL(`/checkout/return?order_id=${buyerOrderId}`)
  await expect(page.getByText('Оплата подтверждена')).toBeVisible()
})
