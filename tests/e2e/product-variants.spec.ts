import { expect, test } from '@playwright/test'

test('выбор варианта сохраняет доступный SKU, если у первого SKU закончился остаток', async ({ page }) => {
  const product = { id: 'grouped-product', title: 'Тестовый товар с вариантами' }
  const attributes = { color: 'Синий', size: 'M' }
  const makeOffer = (sku: string, quantity: number, amount: number) => ({
    id: sku, sku, product_id: product.id, attributes,
    in_stock: quantity > 0, available_quantity: quantity,
    price: { offer_id: sku, price_type: 'regular', amount, currency: 'RUB' },
  })
  const soldOut = makeOffer('sold-out-sku', 0, 399)
  const available = makeOffer('available-sku', 3, 479)
  const items: { offer_id: string; qty: number; price: number }[] = []

  await page.route('**/api/**', route => route.fulfill({ status: 404, json: {} }))
  await page.route(`**/api/catalog/products/${product.id}`, route => route.fulfill({ json: product }))
  await page.route(`**/api/catalog/offers?product_id=${product.id}`, route => route.fulfill({ json: [soldOut, available] }))
  await page.route(`**/api/catalog/offers?product_id=${available.id}`, route => route.fulfill({
    json: [{ ...makeOffer('another-product-sku', 10, 899), product_id: available.id }],
  }))
  await page.route(/\/api\/cart(?:\?.*)?$/, route => route.fulfill({ json: { id: 'synthetic-cart', items } }))
  await page.route(/\/api\/cart\/items(?:\?.*)?$/, async route => {
    items.push(route.request().postDataJSON())
    await route.fulfill({ status: 201, json: { id: 'synthetic-cart', items } })
  })

  await page.goto(`/product/${product.id}`)
  const add = page.getByRole('button', { name: 'В корзину', exact: true })
  await expect(add).toBeEnabled()

  const variant = page.getByRole('button', { name: /Размер.*Цвет/ })
  await variant.click()
  await expect(add).toBeEnabled()
  await expect(variant).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('479 RUB', { exact: true })).toHaveCount(2)
  await add.click()
  await expect.poll(() => items).toMatchObject([{ offer_id: 'available-sku', qty: 1, price: 479 }])
})
