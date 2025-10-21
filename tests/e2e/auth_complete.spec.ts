import { test, expect } from '@playwright/test'

test.describe('Complete Authentication Flow', () => {
  test('Full authentication cycle: login, profile, logout', async ({ page }) => {
    // Переходим на главную страницу
    await page.goto('/')
    
    // Проверяем, что пользователь не авторизован
    await expect(page.getByText('Войти')).toBeVisible()
    
    // Переходим на страницу входа
    await page.goto('/account')
    
    // Выбираем email метод и входим
    await page.getByText('Email').click()
    await page.fill('input[type="email"]', 'test@example.com')
    await page.getByRole('button', { name: /Войти/i }).click()
    
    // Проверяем успешный вход
    await expect(page.getByText(/Вы вошли как: test@example.com/)).toBeVisible()
    
    // Переходим на главную страницу
    await page.goto('/')
    
    // Проверяем, что в header отображается профиль пользователя
    await expect(page.getByText('test@example.com')).toBeVisible()
    
    // Кликаем на профиль
    await page.getByText('test@example.com').click()
    
    // Проверяем, что выпадающее меню открылось
    await expect(page.getByText('Редактировать профиль')).toBeVisible()
    await expect(page.getByText('Мои заказы')).toBeVisible()
    await expect(page.getByText('Выйти')).toBeVisible()
    
    // Тестируем редактирование профиля
    await page.getByText('Редактировать профиль').click()
    
    // Проверяем, что модальное окно открылось
    await expect(page.getByText('Редактирование профиля')).toBeVisible()
    
    // Заполняем форму
    await page.fill('input[placeholder="Введите ваше имя"]', 'Test User')
    await page.fill('input[placeholder="+7 (999) 123-45-67"]', '+7 (999) 123-45-67')
    
    // Сохраняем профиль
    await page.getByRole('button', { name: /Сохранить/i }).click()
    
    // Проверяем сообщение об успехе
    await expect(page.getByText('Профиль обновлен')).toBeVisible()
    
    // Закрываем модальное окно
    await expect(page.getByText('Редактирование профиля')).not.toBeVisible()
    
    // Тестируем выход
    await page.getByText('test@example.com').click()
    await page.getByText('Выйти').click()
    
    // Подтверждаем выход
    await page.getByRole('button', { name: /OK/i }).click()
    
    // Проверяем, что пользователь вышел
    await expect(page.getByText('Войти')).toBeVisible()
    await expect(page.getByText('test@example.com')).not.toBeVisible()
  })

  test('OTP authentication flow', async ({ page }) => {
    await page.goto('/account')
    
    // Выбираем OTP метод
    await page.getByText('OTP').click()
    
    // Вводим email
    await page.fill('input[type="email"]', 'otp@example.com')
    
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
    await expect(page.getByText(/Вы вошли как: otp@example.com/)).toBeVisible()
  })

  test('Google OAuth flow', async ({ page }) => {
    await page.goto('/account')
    
    // Нажимаем на Google OAuth
    await page.getByRole('button', { name: /Google/i }).click()
    
    // В демо режиме должен быть редирект обратно
    await page.waitForURL(/oauth_email=google\.user@example\.com/)
    
    // Проверяем успешный вход
    await expect(page.getByText(/Вы вошли как: google\.user@example\.com/)).toBeVisible()
  })

  test('VK OAuth flow', async ({ page }) => {
    await page.goto('/account')
    
    // Нажимаем на VK OAuth
    await page.getByRole('button', { name: /VK/i }).click()
    
    // В демо режиме должен быть редирект обратно
    await page.waitForURL(/oauth_email=vk\.user@example\.com/)
    
    // Проверяем успешный вход
    await expect(page.getByText(/Вы вошли как: vk\.user@example\.com/)).toBeVisible()
  })

  test('Protected route access', async ({ page }) => {
    // Пытаемся зайти на защищенную страницу без авторизации
    await page.goto('/orders')
    
    // Должен быть редирект на страницу входа
    await expect(page).toHaveURL(/account/)
  })

  test('Invalid OTP handling', async ({ page }) => {
    await page.goto('/account')
    
    // Выбираем OTP метод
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
    await page.goto('/account')
    
    // Выбираем OTP метод
    await page.getByText('OTP').click()
    
    // Вводим email
    await page.fill('input[type="email"]', 'test@example.com')
    
    // Отправляем OTP
    await page.getByRole('button', { name: /Отправить код/i }).click()
    
    // Ждем сообщение об успешной отправке
    await expect(page.getByText('OTP код отправлен на email')).toBeVisible()
    
    // Ждем пока таймер закончится (в демо режиме можно ускорить)
    await page.waitForTimeout(1000)
    
    // Кнопка "Повторить" должна появиться
    await expect(page.getByRole('button', { name: /Повторить/i })).toBeVisible()
    
    // Нажимаем повторить
    await page.getByRole('button', { name: /Повторить/i }).click()
    
    // Проверяем, что код отправился снова
    await expect(page.getByText('OTP код отправлен на email')).toBeVisible()
  })
})
