import { test, expect } from '@playwright/test';

test.describe('Basic Facets Functionality', () => {
  test('should load catalog page with facets', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Проверяем основные элементы страницы
    await expect(page.locator('h1')).toContainText('Каталог');
    
    // Проверяем наличие фильтров
    const filtersSection = page.locator('.sf-sidebar-filters');
    await expect(filtersSection).toBeVisible();
  });

  test('should handle filter interactions', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Ищем фильтры
    const filtersSection = page.locator('.sf-sidebar-filters');
    if (await filtersSection.isVisible()) {
      // Пытаемся найти и кликнуть на чекбокс
      const checkboxes = page.locator('.sf-sidebar-filters input[type="checkbox"]');
      const checkboxCount = await checkboxes.count();
      
      if (checkboxCount > 0) {
        await checkboxes.first().click();
        
        // Проверяем, что что-то изменилось (URL или активные фильтры)
        await page.waitForTimeout(500);
        
        // Проверяем либо изменение URL, либо появление активных фильтров
        const currentUrl = page.url();
        const activeFilters = page.locator('.sf-active-filters');
        
        const urlChanged = currentUrl.includes('filters=');
        const activeFiltersVisible = await activeFilters.isVisible();
        
        expect(urlChanged || activeFiltersVisible).toBe(true);
      }
    }
  });

  test('should handle category navigation', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Ищем ссылки на категории
    const categoryLinks = page.locator('a[href*="/catalog/"]');
    const linkCount = await categoryLinks.count();
    
    if (linkCount > 0) {
      await categoryLinks.first().click();
      await page.waitForLoadState('networkidle');
      
      // Проверяем, что URL содержит путь к категории
      const currentUrl = page.url();
      expect(currentUrl).toContain('/catalog/');
    }
  });
});
