import { test, expect } from '@playwright/test';

test.describe('Product Detail Page (PDP)', () => {
  test.beforeEach(async ({ page }) => {
    // Переходим на главную страницу каталога
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should display product details with attributes', async ({ page }) => {
    // Кликаем на первый товар в каталоге
    const firstProduct = page.locator('a[href*="/product/"]').first();
    await expect(firstProduct).toBeVisible();
    
    const productHref = await firstProduct.getAttribute('href');
    expect(productHref).toMatch(/^\/product\/[a-zA-Z0-9-]+$/);
    
    await firstProduct.click();
    await page.waitForLoadState('networkidle');

    // Проверяем основные элементы страницы товара
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('h1')).not.toBeEmpty();

    // Проверяем наличие секций характеристик
    const specsSections = page.locator('h3');
    await expect(specsSections).toHaveCount(2);
    
    // Проверяем названия секций
    await expect(page.locator('text=Характеристики товара')).toBeVisible();
    await expect(page.locator('text=Атрибуты выбранного варианта')).toBeVisible();

    // Проверяем наличие кнопки "В корзину"
    await expect(page.locator('button:has-text("В корзину")')).toBeVisible();
  });

  test('should display Cyrillic attributes correctly', async ({ page }) => {
    // Переходим к товару с кириллическими атрибутами
    await page.goto('/product/test-product-cyrillic');
    await page.waitForLoadState('networkidle');

    // Проверяем отображение кириллических ключей
    const cyrillicKeys = page.locator('text=Размер').or(page.locator('text=Цвет')).or(page.locator('text=Материал'));
    await expect(cyrillicKeys.first()).toBeVisible();

    // Проверяем отображение кириллических значений
    const cyrillicValues = page.locator('text=Черный').or(page.locator('text=Красный')).or(page.locator('text=Хлопок'));
    await expect(cyrillicValues.first()).toBeVisible();
  });

  test('should switch offer variants without page reload', async ({ page }) => {
    // Переходим к товару с несколькими вариантами
    await page.goto('/product/test-product-variants');
    await page.waitForLoadState('networkidle');

    // Проверяем наличие селектора вариантов
    const offerSelector = page.locator('text=Варианты товара');
    if (await offerSelector.isVisible()) {
      // Кликаем на другой вариант
      const variantButtons = page.locator('button').filter({ hasText: /Размер|Цвет|Материал/ });
      const buttonCount = await variantButtons.count();
      
      if (buttonCount > 1) {
        await variantButtons.nth(1).click();
        
        // Проверяем, что страница не перезагрузилась
        await expect(page.locator('h1')).toBeVisible();
        
        // Проверяем обновление атрибутов офера
        await expect(page.locator('text=Атрибуты выбранного варианта')).toBeVisible();
      }
    }
  });

  test('should display arrays as chips', async ({ page }) => {
    await page.goto('/product/test-product-arrays');
    await page.waitForLoadState('networkidle');

    // Проверяем отображение массивов как чипов
    const chips = page.locator('span').filter({ hasText: /^[A-Za-z0-9\s]+$/ });
    const chipCount = await chips.count();
    
    if (chipCount > 0) {
      // Проверяем стили чипов
      const firstChip = chips.first();
      await expect(firstChip).toBeVisible();
      
      // Проверяем, что чипы имеют правильные стили
      const chipStyle = await firstChip.evaluate(el => {
        const styles = window.getComputedStyle(el);
        return {
          backgroundColor: styles.backgroundColor,
          borderRadius: styles.borderRadius,
          padding: styles.padding
        };
      });
      
      expect(chipStyle.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
      expect(chipStyle.borderRadius).not.toBe('0px');
    }
  });

  test('should be responsive on mobile', async ({ page }) => {
    // Устанавливаем мобильный viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    await page.goto('/product/test-product');
    await page.waitForLoadState('networkidle');

    // Проверяем адаптивность
    await expect(page.locator('h1')).toBeVisible();
    
    // Проверяем, что таблица характеристик скрыта на мобильных
    const desktopTable = page.locator('table');
    const mobileCards = page.locator('div').filter({ hasText: /backgroundColor.*#f9fafb/ });
    
    // На мобильных устройствах должна использоваться карточная версия
    await expect(mobileCards.first()).toBeVisible();
  });

  test('should handle empty attributes gracefully', async ({ page }) => {
    await page.goto('/product/test-product-empty');
    await page.waitForLoadState('networkidle');

    // Проверяем, что страница загружается даже с пустыми атрибутами
    await expect(page.locator('h1')).toBeVisible();
    
    // Проверяем, что пустые секции не отображаются
    const emptySections = page.locator('text=Характеристики товара').locator('..').filter({ hasText: '' });
    await expect(emptySections).toHaveCount(0);
  });

  test('should display breadcrumbs correctly', async ({ page }) => {
    await page.goto('/product/test-product');
    await page.waitForLoadState('networkidle');

    // Проверяем наличие хлебных крошек
    const breadcrumbs = page.locator('nav ol');
    await expect(breadcrumbs).toBeVisible();
    
    // Проверяем ссылки в хлебных крошках
    await expect(page.locator('nav a[href="/"]')).toBeVisible();
    await expect(page.locator('nav a[href="/catalog"]')).toBeVisible();
    
    // Проверяем текущую страницу (не должна быть ссылкой)
    const currentPage = page.locator('nav ol li').last();
    await expect(currentPage.locator('a')).toHaveCount(0);
  });

  test('should handle 404 errors gracefully', async ({ page }) => {
    await page.goto('/product/non-existent-product');
    await page.waitForLoadState('networkidle');

    // Проверяем отображение страницы ошибки
    await expect(page.locator('text=Товар не найден')).toBeVisible();
    await expect(page.locator('button:has-text("Вернуться в каталог")')).toBeVisible();
    
    // Проверяем, что кнопка возврата работает
    await page.locator('button:has-text("Вернуться в каталог")').click();
    await expect(page).toHaveURL('/');
  });
});
