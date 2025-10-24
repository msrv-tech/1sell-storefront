import { getCatalogCategories, Category } from './api';

// Кэш для русских названий категорий
const categoryTitleCache = new Map<string, string>();

/**
 * Получает русское название категории по английскому коду
 * @param categoryCode Английский код категории (например, "shoes", "womens-shoes")
 * @returns Русское название категории или английский код, если не найден
 */
export async function getCategoryTitle(categoryCode: string): Promise<string> {
  // Проверяем кэш
  if (categoryTitleCache.has(categoryCode)) {
    return categoryTitleCache.get(categoryCode)!;
  }

  try {
    // Получаем все категории
    const categories = await getCatalogCategories();
    
    // Ищем категорию по коду
    const category = categories.find(cat => cat.code === categoryCode);
    
    if (category) {
      // Кэшируем результат
      categoryTitleCache.set(categoryCode, category.title);
      return category.title;
    }
    
    // Если не найдена, возвращаем английский код с заглавной буквы
    const fallback = categoryCode.charAt(0).toUpperCase() + categoryCode.slice(1);
    categoryTitleCache.set(categoryCode, fallback);
    return fallback;
  } catch (error) {
    console.warn(`Failed to get category title for ${categoryCode}:`, error);
    // Fallback на английский код с заглавной буквы
    const fallback = categoryCode.charAt(0).toUpperCase() + categoryCode.slice(1);
    categoryTitleCache.set(categoryCode, fallback);
    return fallback;
  }
}

/**
 * Получает русские названия для массива категорий
 * @param categoryCodes Массив английских кодов категорий
 * @returns Массив русских названий
 */
export async function getCategoryTitles(categoryCodes: string[]): Promise<string[]> {
  const titles = await Promise.all(categoryCodes.map(getCategoryTitle));
  return titles;
}

/**
 * Получает русское название для пути категории
 * @param categoryPath Путь категории (например, "shoes/womens-shoes")
 * @returns Русское название для последней категории в пути
 */
export async function getCategoryPathTitle(categoryPath: string): Promise<string> {
  if (!categoryPath) return 'Каталог';
  
  const segments = categoryPath.split('/').filter(segment => segment.trim());
  if (segments.length === 0) return 'Каталог';
  
  // Возвращаем название последней категории в пути
  return getCategoryTitle(segments[segments.length - 1]);
}
