/**
 * Повтор выполнения с экспоненциальной задержкой
 * Для сетевых и 5xx ошибок выполняем повторные попытки
 * Для 4xx ошибок повторов нет
 */

export interface RetryOptions {
  maxRetries?: number;
  baseDelay?: number;
  maxDelay?: number;
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const { maxRetries = 3, baseDelay = 1000, maxDelay = 10000 } = options;
  
  let lastError: Error;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      // Прекращаем попытки, если ошибка не подпадает под критерии повторных запросов
      if (!isRetryableError(error)) {
        throw error;
      }
      
      // Не повторяем на последней попытке
      if (attempt === maxRetries) {
        break;
      }

      // Вычисляем задержку с экспоненциальным ростом
      const delay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);

      // Добавляем джиттер, чтобы избежать одновременных повторов
      const jitter = Math.random() * 0.1 * delay;
      const totalDelay = delay + jitter;
      
      console.warn(`Retry attempt ${attempt + 1}/${maxRetries} after ${totalDelay}ms delay:`, error);
      
      await new Promise(resolve => setTimeout(resolve, totalDelay));
    }
  }
  
  throw lastError!;
}

/**
 * Проверяем, можно ли повторить операцию после ошибки (сетевые и 5xx ошибки)
 */
export function isRetryableError(error: any): boolean {
  if (!error) return false;

  const errorName = typeof error.name === 'string' ? error.name : '';
  const errorMessage = typeof error.message === 'string' ? error.message.toLowerCase() : '';

  // Сетевые ошибки
  if (errorName === 'TypeError' && errorMessage.includes('fetch')) {
    return true;
  }

  // Ошибки таймаута
  if (errorName === 'AbortError') {
    return true;
  }

  // Ошибки сервера 5xx
  const status = (error as { status?: number }).status;
  if (typeof status === 'number' && status >= 500) {
    return true;
  }

  return false;
}
