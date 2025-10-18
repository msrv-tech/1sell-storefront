import type { Product } from '../lib/api';

/**
 * Парсит иерархический путь категории в читаемый формат
 * @param path Путь вида "apparel/men/shirts" 
 * @returns Форматированная строка "Apparel / Men / Shirts"
 */
export function formatCategoryPath(path: string | null | undefined): string {
  if (!path) return '';
  
  return path
    .split('/')
    .filter(segment => segment.trim())
    .map(segment => 
      segment.charAt(0).toUpperCase() + segment.slice(1)
    )
    .join(' / ');
}

/**
 * Извлекает сегменты пути категории
 * @param path Путь вида "apparel/men/shirts"
 * @returns Массив сегментов ["apparel", "men", "shirts"]
 */
export function getCategoryPathSegments(path: string | null | undefined): string[] {
  if (!path) return [];
  
  return path.split('/').filter(segment => segment.trim());
}

/**
 * Получает последний сегмент пути (конечную категорию)
 * @param path Путь вида "apparel/men/shirts"
 * @returns "shirts"
 */
export function getLastCategorySegment(path: string | null | undefined): string {
  const segments = getCategoryPathSegments(path);
  return segments[segments.length - 1] || '';
}

/**
 * Получает родительский путь (все сегменты кроме последнего)
 * @param path Путь вида "apparel/men/shirts"
 * @returns "apparel/men"
 */
export function getParentCategoryPath(path: string | null | undefined): string {
  const segments = getCategoryPathSegments(path);
  return segments.slice(0, -1).join('/');
}

/**
 * Проверяет, принадлежит ли товар к указанной категории или её подкатегориям
 * @param product Товар
 * @param categoryCode Код категории для проверки
 * @returns true если товар принадлежит к категории
 */
export function isProductInCategory(product: Product, categoryCode: string): boolean {
  // Проверяем primary_category_path
  if (product.primary_category_path) {
    const segments = getCategoryPathSegments(product.primary_category_path);
    return segments.includes(categoryCode);
  }
  
  // Fallback на обычную категорию
  return product.category === categoryCode;
}

/**
 * Получает отображаемое название категории для товара
 * @param product Товар
 * @returns Название категории для отображения
 */
export function getProductCategoryDisplay(product: Product): string {
  if (product.primary_category_path) {
    return formatCategoryPath(product.primary_category_path);
  }
  
  return product.category || '';
}
