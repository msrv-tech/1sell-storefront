import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import CatalogGrid from '../../components/CatalogGrid';
import type { Product } from '../../lib/api';

// Mock the category-utils module
jest.mock('../../lib/category-utils', () => ({
  getProductCategoryDisplay: jest.fn((product: Product) => {
    if (product.primary_category_path) {
      return product.primary_category_path.split('/').map(segment => 
        segment.charAt(0).toUpperCase() + segment.slice(1)
      ).join(' / ');
    }
    return product.category || '';
  })
}));

// Mock the Image component
jest.mock('../../components/Image', () => {
  return function MockImage({ src, alt, ...props }: any) {
    return <img src={src} alt={alt} {...props} />;
  };
});

const mockProducts: Product[] = [
  {
    id: '1',
    title: 'Test Product 1',
    brand: 'Test Brand',
    category: 'Обувь',
    primary_category_path: 'apparel/men/shoes',
    min_price: { amount: 1000, currency: 'RUB' },
    primary_image_url: 'https://example.com/image1.jpg'
  },
  {
    id: '2',
    title: 'Test Product 2',
    brand: 'Another Brand',
    category: 'Одежда',
    min_price: { amount: 2000, currency: 'RUB' },
    primary_image_url: 'https://example.com/image2.jpg'
  },
  {
    id: '3',
    title: 'Test Product 3',
    category: 'Аксессуары',
    primary_category_path: 'accessories/watches',
    min_price: { amount: 500, currency: 'RUB' }
  }
];

const mockOnAdd = jest.fn();
const mockT = jest.fn((key: string) => key);

describe('CatalogGrid', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render products correctly', () => {
    render(<CatalogGrid products={mockProducts} onAdd={mockOnAdd} t={mockT} />);
    
    expect(screen.getByText('Test Product 1')).toBeInTheDocument();
    expect(screen.getByText('Test Product 2')).toBeInTheDocument();
    expect(screen.getByText('Test Product 3')).toBeInTheDocument();
  });

  it('should display product brands', () => {
    render(<CatalogGrid products={mockProducts} onAdd={mockOnAdd} t={mockT} />);
    
    expect(screen.getByText('Test Brand')).toBeInTheDocument();
    expect(screen.getByText('Another Brand')).toBeInTheDocument();
  });

  it('should display hierarchical category paths', () => {
    render(<CatalogGrid products={mockProducts} onAdd={mockOnAdd} t={mockT} />);
    
    expect(screen.getByText('Apparel / Men / Shoes')).toBeInTheDocument();
    expect(screen.getByText('Одежда')).toBeInTheDocument();
    expect(screen.getByText('Accessories / Watches')).toBeInTheDocument();
  });

  it('should display prices correctly', () => {
    render(<CatalogGrid products={mockProducts} onAdd={mockOnAdd} t={mockT} />);
    
    expect(screen.getByText('1 000 RUB')).toBeInTheDocument();
    expect(screen.getByText('2 000 RUB')).toBeInTheDocument();
    expect(screen.getByText('500 RUB')).toBeInTheDocument();
  });

  it('should render add to cart buttons', () => {
    render(<CatalogGrid products={mockProducts} onAdd={mockOnAdd} t={mockT} />);
    
    const addButtons = screen.getAllByText(/add_to_cart/);
    expect(addButtons).toHaveLength(3);
  });

  it('should call onAdd when add to cart button is clicked', () => {
    render(<CatalogGrid products={mockProducts} onAdd={mockOnAdd} t={mockT} />);
    
    const addButton = screen.getAllByText(/add_to_cart/)[0];
    fireEvent.click(addButton);
    
    expect(mockOnAdd).toHaveBeenCalledWith('1', 'Test Product 1', 1000);
  });

  it('should render product links correctly', () => {
    render(<CatalogGrid products={mockProducts} onAdd={mockOnAdd} t={mockT} />);
    
    const productLinks = screen.getAllByRole('link');
    expect(productLinks[0]).toHaveAttribute('href', '/product/1');
    expect(productLinks[1]).toHaveAttribute('href', '/product/2');
    expect(productLinks[2]).toHaveAttribute('href', '/product/3');
  });

  it('should handle products without images', () => {
    const productsWithoutImages: Product[] = [
      {
        id: '4',
        title: 'Product Without Image',
        category: 'Обувь',
        min_price: { amount: 1000, currency: 'RUB' }
      }
    ];
    
    render(<CatalogGrid products={productsWithoutImages} onAdd={mockOnAdd} t={mockT} />);
    
    expect(screen.getByText('Product Without Image')).toBeInTheDocument();
    expect(screen.getByText('Обувь')).toBeInTheDocument();
  });

  it('should handle products without prices', () => {
    const productsWithoutPrices: Product[] = [
      {
        id: '5',
        title: 'Product Without Price',
        category: 'Одежда'
      }
    ];
    
    render(<CatalogGrid products={productsWithoutPrices} onAdd={mockOnAdd} t={mockT} />);
    
    expect(screen.getByText('Product Without Price')).toBeInTheDocument();
    expect(screen.getByText('Одежда')).toBeInTheDocument();
    
    const addButton = screen.getByText(/add_to_cart/);
    expect(addButton).toBeInTheDocument();
  });

  it('should handle empty products array', () => {
    render(<CatalogGrid products={[]} onAdd={mockOnAdd} t={mockT} />);
    
    expect(screen.queryByText('Test Product 1')).not.toBeInTheDocument();
  });

  it('should use external_id when id is not available', () => {
    const productsWithExternalId: Product[] = [
      {
        external_id: 'ext-1',
        title: 'Product With External ID',
        category: 'Обувь',
        min_price: { amount: 1000, currency: 'RUB' }
      }
    ];
    
    render(<CatalogGrid products={productsWithExternalId} onAdd={mockOnAdd} t={mockT} />);
    
    const productLink = screen.getByRole('link');
    expect(productLink).toHaveAttribute('href', '/product/ext-1');
  });

  it('should handle products with both id and external_id', () => {
    const productsWithBothIds: Product[] = [
      {
        id: '1',
        external_id: 'ext-1',
        title: 'Product With Both IDs',
        category: 'Обувь',
        min_price: { amount: 1000, currency: 'RUB' }
      }
    ];
    
    render(<CatalogGrid products={productsWithBothIds} onAdd={mockOnAdd} t={mockT} />);
    
    const productLink = screen.getByRole('link');
    expect(productLink).toHaveAttribute('href', '/product/1');
  });

  it('should display price in add to cart button', () => {
    render(<CatalogGrid products={mockProducts} onAdd={mockOnAdd} t={mockT} />);
    
    const addButtons = screen.getAllByText(/add_to_cart/);
    expect(addButtons[0]).toHaveTextContent('add_to_cart — 1 000 RUB');
    expect(addButtons[1]).toHaveTextContent('add_to_cart — 2 000 RUB');
    expect(addButtons[2]).toHaveTextContent('add_to_cart — 500 RUB');
  });
});
