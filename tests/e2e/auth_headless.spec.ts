import { test, expect } from '@playwright/test'

test.describe('Headless Authentication', () => {
  test('OTP authentication flow', async ({ page }) => {
    // Переходим на страницу входа
    await page.goto('/account')
    
    // Проверяем, что форма входа отображается
    await expect(page.getByText('Вход в аккаунт')).toBeVisible()
    
    // Переключаемся на OTP метод
    await page.getByText('OTP').click()
    
    // Вводим email
    await page.fill('input[type="email"]', 'test@example.com')
    
    // Отправляем OTP
    await page.getByRole('button', { name: /Отправить код/i }).click()
    
    // Ждем сообщение об успешной отправке
    await expect(page.getByText('OTP код отправлен на email')).toBeVisible()
    
    // В демо режиме код должен отображаться
    await expect(page.getByText(/Демо OTP код:/)).toBeVisible()
    
    // Получаем код из сообщения
    const otpMessage = await page.getByText(/Демо OTP код:/).textContent()
    const otpCode = otpMessage?.match(/\d{6}/)?.[0]
    
    expect(otpCode).toBeTruthy()
    
    // Вводим код
    await page.fill('input[placeholder="000000"]', otpCode!)
    
    // Подтверждаем
    await page.getByRole('button', { name: /Подтвердить/i }).click()
    
    // Проверяем успешный вход
    await expect(page.getByText(/Вы вошли как:/)).toBeVisible()
  })

  test('Direct login flow', async ({ page }) => {
    // Переходим на страницу входа
    await page.goto('/account')
    
    // Выбираем email метод
    await page.getByText('Email').click()
    
    // Вводим email
    await page.fill('input[type="email"]', 'direct@example.com')
    
    // Входим
    await page.getByRole('button', { name: /Войти/i }).click()
    
    // Проверяем успешный вход
    await expect(page.getByText(/Вы вошли как: direct@example.com/)).toBeVisible()
  })

  test('Google OAuth flow', async ({ page }) => {
    // Переходим на страницу входа
    await page.goto('/account')
    
    // Нажимаем на Google OAuth
    await page.getByRole('button', { name: /Google/i }).click()
    
    // В демо режиме должен быть редирект обратно
    await page.waitForURL(/oauth_email=google\.user@example\.com/)
    
    // Проверяем успешный вход
    await expect(page.getByText(/Вы вошли как: google\.user@example\.com/)).toBeVisible()
  })

  test('VK OAuth flow', async ({ page }) => {
    // Переходим на страницу входа
    await page.goto('/account')
    
    // Нажимаем на VK OAuth
    await page.getByRole('button', { name: /VK/i }).click()
    
    // В демо режиме должен быть редирект обратно
    await page.waitForURL(/oauth_email=vk\.user@example\.com/)
    
    // Проверяем успешный вход
    await expect(page.getByText(/Вы вошли как: vk\.user@example\.com/)).toBeVisible()
  })

  test('Invalid OTP handling', async ({ page }) => {
    // Переходим на страницу входа
    await page.goto('/account')
    
    // Переключаемся на OTP метод
    await page.getByText('OTP').click()
    
    // Вводим email
    await page.fill('input[type="email"]', 'test@example.com')
    
    // Отправляем OTP
    await page.getByRole('button', { name: /Отправить код/i }).click()
    
    // Ждем сообщение об успешной отправке
    await expect(page.getByText('OTP код отправлен на email')).toBeVisible()
    
    // Вводим неверный код
    await page.fill('input[placeholder="000000"]', '123456')
    
    // Подтверждаем
    await page.getByRole('button', { name: /Подтвердить/i }).click()
    
    // Проверяем сообщение об ошибке
    await expect(page.getByText(/Неверный код/)).toBeVisible()
  })

  test('OTP resend functionality', async ({ page }) => {
    // Переходим на страницу входа
    await page.goto('/account')
    
    // Переключаемся на OTP метод
    await page.getByText('OTP').click()
    
    // Вводим email
    await page.fill('input[type="email"]', 'test@example.com')
    
    // Отправляем OTP
    await page.getByRole('button', { name: /Отправить код/i }).click()
    
    // Ждем сообщение об успешной отправке
    await expect(page.getByText('OTP код отправлен на email')).toBeVisible()
    
    // Ждем пока таймер закончится (в демо режиме можно ускорить)
    await page.waitForTimeout(1000) // Ждем 1 секунду
    
    // Кнопка "Повторить" должна появиться
    await expect(page.getByRole('button', { name: /Повторить/i })).toBeVisible()
    
    // Нажимаем повторить
    await page.getByRole('button', { name: /Повторить/i }).click()
    
    // Проверяем, что код отправился снова
    await expect(page.getByText('OTP код отправлен на email')).toBeVisible()
  })
})
