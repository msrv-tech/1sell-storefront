import React from 'react';

interface SafeHtmlRendererProps {
  html: string;
  className?: string;
}

const SafeHtmlRenderer: React.FC<SafeHtmlRendererProps> = ({
  html,
  className = '',
}) => {
  if (!html) {
    return null;
  }

  // Простая очистка HTML - удаляем потенциально опасные теги и атрибуты
  const sanitizedHtml = html
    // Удаляем script теги
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    // Удаляем опасные атрибуты
    .replace(/\s*on\w+\s*=\s*["'][^"']*["']/gi, '')
    // Удаляем javascript: ссылки
    .replace(/href\s*=\s*["']javascript:[^"']*["']/gi, 'href="#"')
    // Удаляем data: ссылки (кроме изображений)
    .replace(/src\s*=\s*["']data:(?!image\/)[^"']*["']/gi, 'src="#"')
    // Добавляем rel="noopener noreferrer" к ссылкам
    .replace(/<a\s+([^>]*?)>/gi, (match, attrs) => {
      if (!attrs.includes('rel=')) {
        return `<a ${attrs} rel="noopener noreferrer">`;
      }
      return match;
    });

  return (
    <div
      className={`prose prose-sm max-w-none ${className}`}
      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
    />
  );
};

export default SafeHtmlRenderer;
