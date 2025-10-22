import { test, expect } from '@playwright/test';

test.describe('Facets with Cyrillic Support', () => {
  test.beforeEach(async ({ page }) => {
    // Переходим на главную страницу каталога
    await page.goto('/');
  });

  test('should display facets with Cyrillic labels correctly', async ({ page }) => {
    // Ждем загрузки страницы
    await page.waitForLoadState('networkidle');
    
    // Проверяем наличие фильтров
    const filtersSection = page.locator('.sf-sidebar-filters');
    await expect(filtersSection).toBeVisible();
    
    // Проверяем, что отображаются кириллические названия фильтров
    await expect(page.locator('text=Цвет')).toBeVisible();
    await expect(page.locator('text=Размер')).toBeVisible();
  });

  test('should handle Cyrillic filter values in URL', async ({ page }) => {
    // Ждем загрузки страницы
    await page.waitForLoadState('networkidle');
    
    // Находим фильтр по цвету
    const colorFilter = page.locator('text=Цвет').locator('..');
    
    // Если есть чекбоксы в фильтре цвета, кликаем на первый
    const firstColorCheckbox = colorFilter.locator('input[type="checkbox"]').first();
    if (await firstColorCheckbox.isVisible()) {
      await firstColorCheckbox.click();
      
      // Проверяем, что URL изменился и содержит фильтры
      await page.waitForTimeout(1000); // Даем время на обновление URL
      
      const currentUrl = page.url();
      expect(currentUrl).toContain('filters=');
      
      // Проверяем, что фильтр применился
      const activeFilters = page.locator('.sf-active-filters');
      await expect(activeFilters).toBeVisible();
    }
  });

  test('should display active filters with Cyrillic labels', async ({ page }) => {
    // Ждем загрузки страницы
    await page.waitForLoadState('networkidle');
    
    // Находим и кликаем на фильтр
    const colorFilter = page.locator('text=Цвет').locator('..');
    const firstColorCheckbox = colorFilter.locator('input[type="checkbox"]').first();
    
    if (await firstColorCheckbox.isVisible()) {
      await firstColorCheckbox.click();
      
      // Ждем появления активных фильтров
      const activeFilters = page.locator('.sf-active-filters');
      await expect(activeFilters).toBeVisible();
      
      // Проверяем, что отображается правильное название фильтра
      await expect(activeFilters.locator('text=Цвет:')).toBeVisible();
      
      // Проверяем возможность удаления фильтра
      const removeButton = activeFilters.locator('button[title="Удалить фильтр"]').first();
      if (await removeButton.isVisible()) {
        await removeButton.click();
        
        // Проверяем, что фильтр удалился
        await expect(activeFilters).not.toBeVisible();
      }
    }
  });

  test('should handle navigation with Cyrillic filters in breadcrumbs', async ({ page }) => {
    // Ждем загрузки страницы
    await page.waitForLoadState('networkidle');
    
    // Применяем фильтр
    const colorFilter = page.locator('text=Цвет').locator('..');
    const firstColorCheckbox = colorFilter.locator('input[type="checkbox"]').first();
    
    if (await firstColorCheckbox.isVisible()) {
      await firstColorCheckbox.click();
      
      // Переходим в категорию, если есть
      const categoryLink = page.locator('a[href*="/catalog/"]').first();
      if (await categoryLink.isVisible()) {
        await categoryLink.click();
        
        // Проверяем, что фильтр сохранился при навигации
        const activeFilters = page.locator('.sf-active-filters');
        await expect(activeFilters).toBeVisible();
        
        // Проверяем breadcrumbs
        const breadcrumbs = page.locator('nav ol');
        await expect(breadcrumbs).toBeVisible();
      }
    }
  });

  test('should handle URL encoding/decoding for Cyrillic filters', async ({ page }) => {
    // Создаем URL с кириллическими фильтрами напрямую
    const testUrl = '/?filters=' + encodeURIComponent(JSON.stringify({
      color: ['chernyi'],
      size: ['m']
    }));
    
    await page.goto(testUrl);
    await page.waitForLoadState('networkidle');
    
    // Проверяем, что фильтры применились
    const activeFilters = page.locator('.sf-active-filters');
    await expect(activeFilters).toBeVisible();
    
    // Проверяем, что отображаются правильные labels
    await expect(activeFilters.locator('text=Цвет:')).toBeVisible();
    await expect(activeFilters.locator('text=Размер:')).toBeVisible();
  });

  test('should clear all filters with Cyrillic labels', async ({ page }) => {
    // Ждем загрузки страницы
    await page.waitForLoadState('networkidle');
    
    // Применяем несколько фильтров
    const colorFilter = page.locator('text=Цвет').locator('..');
    const sizeFilter = page.locator('text=Размер').locator('..');
    
    const firstColorCheckbox = colorFilter.locator('input[type="checkbox"]').first();
    const firstSizeCheckbox = sizeFilter.locator('input[type="checkbox"]').first();
    
    if (await firstColorCheckbox.isVisible()) {
      await firstColorCheckbox.click();
    }
    
    if (await firstSizeCheckbox.isVisible()) {
      await firstSizeCheckbox.click();
    }
    
    // Проверяем, что активные фильтры появились
    const activeFilters = page.locator('.sf-active-filters');
    if (await activeFilters.isVisible()) {
      // Кликаем на "Очистить все"
      const clearAllButton = activeFilters.locator('button:has-text("Очистить все")');
      await clearAllButton.click();
      
      // Проверяем, что фильтры очистились
      await expect(activeFilters).not.toBeVisible();
      
      // Проверяем, что URL очистился от фильтров
      const currentUrl = page.url();
      expect(currentUrl).not.toContain('filters=');
    }
  });
});

test.describe('Catalog Navigation with Cyrillic', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should navigate through category hierarchy', async ({ page }) => {
    // Проверяем наличие категорий
    const categoryTree = page.locator('.sf-category-tree');
    if (await categoryTree.isVisible()) {
      // Кликаем на первую категорию
      const firstCategory = categoryTree.locator('a').first();
      await firstCategory.click();
      
      // Проверяем, что URL изменился
      await page.waitForTimeout(1000);
      const currentUrl = page.url();
      expect(currentUrl).toContain('/catalog/');
      
      // Проверяем breadcrumbs
      const breadcrumbs = page.locator('nav ol');
      await expect(breadcrumbs).toBeVisible();
    }
  });

  test('should maintain filters during category navigation', async ({ page }) => {
    // Применяем фильтр
    const colorFilter = page.locator('text=Цвет').locator('..');
    const firstColorCheckbox = colorFilter.locator('input[type="checkbox"]').first();
    
    if (await firstColorCheckbox.isVisible()) {
      await firstColorCheckbox.click();
      
      // Навигируем в категорию
      const categoryTree = page.locator('.sf-category-tree');
      if (await categoryTree.isVisible()) {
        const firstCategory = categoryTree.locator('a').first();
        await firstCategory.click();
        
        // Проверяем, что фильтр сохранился
        const activeFilters = page.locator('.sf-active-filters');
        await expect(activeFilters).toBeVisible();
      }
    }
  });

  test('should handle search with Cyrillic characters', async ({ page }) => {
    // Находим поле поиска
    const searchInput = page.locator('input[type="search"], input[placeholder*="поиск"], input[placeholder*="search"]').first();
    
    if (await searchInput.isVisible()) {
      // Вводим кириллический поисковый запрос
      await searchInput.fill('черный');
      
      // Нажимаем Enter или кнопку поиска
      await searchInput.press('Enter');
      
      // Проверяем, что URL содержит поисковый запрос
      await page.waitForTimeout(1000);
      const currentUrl = page.url();
      expect(currentUrl).toContain('q=черный');
    }
  });
});
