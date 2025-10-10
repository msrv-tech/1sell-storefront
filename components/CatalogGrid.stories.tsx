import type { Meta, StoryObj } from '@storybook/react'
import React from 'react'
import CatalogGrid from './CatalogGrid'

const meta: Meta<typeof CatalogGrid> = {
  title: 'Catalog/CatalogGrid',
  component: CatalogGrid,
}
export default meta

type Story = StoryObj<typeof CatalogGrid>

const products = [
  { id: 'p-1', title: 'T-Shirt', brand: 'ACME', category: 'apparel' },
  { id: 'p-2', title: 'Sneakers', brand: 'ACME', category: 'shoes' },
] as any

export const Basic: Story = {
  args: {
    products,
    onAdd: () => {},
    t: (k: string) => ({ add_to_cart: 'В корзину' } as any)[k] || k,
  }
}
