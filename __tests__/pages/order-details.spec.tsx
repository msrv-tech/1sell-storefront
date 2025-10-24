/** @jest-environment jsdom */

import React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import OrderDetailsPage from '../../pages/orders/[id]'

jest.mock('../../lib/cart_context', () => ({
  useCart: () => ({
    add: jest.fn(),
  }),
}))

describe('OrderDetailsPage cancel flow', () => {
  const originalFetch = global.fetch
  const mockFetch = jest.fn()

  beforeEach(() => {
    mockFetch.mockReset()
    ;(global as any).fetch = mockFetch
  })

  afterEach(() => {
    jest.clearAllMocks()
    if (originalFetch) {
      global.fetch = originalFetch
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (global as any).fetch
    }
  })

  it('обновляет статус заказа после успешной отмены', async () => {
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ id: 'order-1', status: 'cancelled' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ id: 'order-1', status: 'cancelled', total: 500 }),
      })

    render(
      <OrderDetailsPage
        order={{ id: 'order-1', status: 'processing', total: 500, items: [] }}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Отменить' }))

    await waitFor(() => {
      expect(screen.getByText('Заказ отменён.')).toBeInTheDocument()
    })

    expect(screen.getByText(/Статус: cancelled/)).toBeInTheDocument()
    expect(mockFetch).toHaveBeenNthCalledWith(1, '/api/orders/order-1/cancel', { method: 'POST' })
    expect(mockFetch).toHaveBeenNthCalledWith(2, '/api/orders/order-1')
  })

  it('показывает сообщение об ошибке при неудачной отмене', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 400,
      text: async () => JSON.stringify({ error: 'order_cancel_failed', message: 'Заказ уже отменён' }),
    })

    render(
      <OrderDetailsPage
        order={{ id: 'order-2', status: 'processing', total: 500, items: [] }}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Отменить' }))

    await waitFor(() => {
      expect(screen.getByText('Заказ уже отменён')).toBeInTheDocument()
    })

    expect(screen.getByText(/Статус: processing/)).toBeInTheDocument()
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })
})
