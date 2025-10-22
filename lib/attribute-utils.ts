/**
 * Универсальная функция для преобразования ключей атрибутов в читабельный вид
 * Преобразует snake_case, kebab-case в Title Case
 * Заменяет подчеркивания и дефисы на пробелы
 * Не использует словари - универсальная для любых ключей
 */
export function humanizeKey(key: string): string {
  return key
    .replace(/[_-]/g, ' ') // Заменяем подчеркивания и дефисы на пробелы
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()) // Title Case
    .join(' ');
}

/**
 * Рендерит значение атрибута в читабельном виде
 * Массивы отображаются как чипы
 * Объекты сериализуются в строку
 * Пустые значения не отображаются
 */
export function renderAttributeValue(value: any): string | string[] | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return null;
    return value.map(String);
  }

  if (typeof value === 'object') {
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  }

  return String(value);
}
