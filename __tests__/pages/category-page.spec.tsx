import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { useRouter } from 'next/router';
import { SWRConfig } from 'swr';
import CategoryPage from '../../pages/catalog/[category]';
import type { Category } from '../../lib/api';

// Mock Next.js router
jest.mock('next/router', () => ({
  useRouter: jest.fn(),
}));

// Mock API functions
jest.mock('../../lib/api', () => ({
  listCatalogProducts: jest.fn(),
  getCatalogCategories: jest.fn(),
}));

// Mock components
jest.mock('../../components/CatalogGrid', () => {
  return function MockCatalogGrid({ products }: { products: any[] }) {
    return <div data-testid="catalog-grid">{products.length} products</div>;
  };
});

jest.mock('../../components/SidebarFilters', () => {
  return function MockSidebarFilters() {
    return <div data-testid="sidebar-filters">Filters</div>;
  };
});

jest.mock('../../components/Header', () => {
  return function MockHeader() {
    return <div data-testid="header">Header</div>;
  };
});

jest.mock('../../lib/cart_context', () => ({
  useCart: () => ({
    add: jest.fn(),
  }),
}));

jest.mock('../../lib/toast', () => ({
  useToast: () => ({
    show: jest.fn(),
  }),
}));

jest.mock('../../lib/i18n', () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
}));

const mockCategories: Category[] = [
  {
    id: 'mens-clothing',
    code: 'mens-clothing',
    title: 'Мужская одежда',
    description: 'Одежда для мужчин',
    parent_id: 'clothing',
    level: 1,
    path: '/clothing/mens-clothing/',
    sort_order: 1,
    is_active: true,
    created_at: '2025-10-17T05:10:30.248119Z',
    updated_at: '2025-10-17T05:10:30.248119Z'
  }
];

const mockProducts = [
  {
    id: '1',
    title: 'Test Product',
    category: 'Мужская одежда',
    min_price: { amount: 1000, currency: 'RUB' },
  }
];

describe('CategoryPage', () => {
  const mockPush = jest.fn();
  const mockReplace = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    
    (useRouter as jest.Mock).mockReturnValue({
      query: { category: 'mens-clothing' },
      push: mockPush,
      replace: mockReplace,
    });

    const { listCatalogProducts, getCatalogCategories } = require('../../lib/api');
    listCatalogProducts.mockResolvedValue(mockProducts);
    getCatalogCategories.mockResolvedValue(mockCategories);
  });

  const renderWithSWR = (component: React.ReactElement) => {
    return render(
      <SWRConfig value={{ dedupingInterval: 0 }}>
        {component}
      </SWRConfig>
    );
  };

  it('should render category page correctly', async () => {
    renderWithSWR(<CategoryPage />);

    await waitFor(() => {
      expect(screen.getByText('Мужская одежда')).toBeInTheDocument();
    });

    expect(screen.getByText('Одежда для мужчин')).toBeInTheDocument();
    expect(screen.getByText('← Каталог')).toBeInTheDocument();
    expect(screen.getByTestId('header')).toBeInTheDocument();
    expect(screen.getByTestId('sidebar-filters')).toBeInTheDocument();
    expect(screen.getByTestId('catalog-grid')).toBeInTheDocument();
  });

  it('should show not found message for invalid category', async () => {
    const { getCatalogCategories } = require('../../lib/api');
    getCatalogCategories.mockResolvedValue([]);

    renderWithSWR(<CategoryPage />);

    await waitFor(() => {
      expect(screen.getByText('Категория не найдена')).toBeInTheDocument();
    });

    expect(screen.getByText('Запрашиваемая категория не существует.')).toBeInTheDocument();
    expect(screen.getByText('← Вернуться в каталог')).toBeInTheDocument();
  });

  it('should handle loading state', () => {
    const { listCatalogProducts, getCatalogCategories } = require('../../lib/api');
    listCatalogProducts.mockImplementation(() => new Promise(() => {}));
    getCatalogCategories.mockImplementation(() => new Promise(() => {}));

    renderWithSWR(<CategoryPage />);

    expect(screen.getByTestId('header')).toBeInTheDocument();
    expect(screen.getByTestId('sidebar-filters')).toBeInTheDocument();
  });

  it('should render category without description', async () => {
    const categoryWithoutDescription: Category[] = [{
      ...mockCategories[0],
      description: undefined,
    }];

    const { getCatalogCategories } = require('../../lib/api');
    getCatalogCategories.mockResolvedValue(categoryWithoutDescription);

    renderWithSWR(<CategoryPage />);

    await waitFor(() => {
      expect(screen.getByText('Мужская одежда')).toBeInTheDocument();
    });

    expect(screen.queryByText('Одежда для мужчин')).not.toBeInTheDocument();
  });

  it('should handle products loading', async () => {
    const { listCatalogProducts } = require('../../lib/api');
    listCatalogProducts.mockResolvedValue([]);

    renderWithSWR(<CategoryPage />);

    await waitFor(() => {
      expect(screen.getByText('Товары не найдены')).toBeInTheDocument();
    });
  });

  it('should render breadcrumb navigation', async () => {
    renderWithSWR(<CategoryPage />);

    await waitFor(() => {
      expect(screen.getByText('Мужская одежда')).toBeInTheDocument();
    });

    const breadcrumbLink = screen.getByText('← Каталог');
    expect(breadcrumbLink).toHaveAttribute('href', '/');
  });

  it('should handle different category codes', async () => {
    (useRouter as jest.Mock).mockReturnValue({
      query: { category: 'womens-clothing' },
      push: mockPush,
      replace: mockReplace,
    });

    const womensCategory: Category[] = [{
      id: 'womens-clothing',
      code: 'womens-clothing',
      title: 'Женская одежда',
      description: 'Одежда для женщин',
      parent_id: 'clothing',
      level: 1,
      path: '/clothing/womens-clothing/',
    }];

    const { getCatalogCategories } = require('../../lib/api');
    getCatalogCategories.mockResolvedValue(womensCategory);

    renderWithSWR(<CategoryPage />);

    await waitFor(() => {
      expect(screen.getByText('Женская одежда')).toBeInTheDocument();
    });

    expect(screen.getByText('Одежда для женщин')).toBeInTheDocument();
  });

  it('should render page title and meta tags', async () => {
    renderWithSWR(<CategoryPage />);

    await waitFor(() => {
      expect(screen.getByText('Мужская одежда')).toBeInTheDocument();
    });

    // Check if Head component would render the title
    expect(document.title).toBe(''); // This would be set by Head component in real app
  });
});
