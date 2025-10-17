import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';

interface HeaderProps {
  onSearch?: (query: string) => void;
}

const Header: React.FC<HeaderProps> = ({ onSearch }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      if (onSearch) {
        onSearch(searchQuery.trim());
      } else {
        // По умолчанию переходим на главную с поисковым запросом
        router.push(`/?q=${encodeURIComponent(searchQuery.trim())}`);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch(e);
    }
  };

  return (
    <header style={{
      backgroundColor: '#fff',
      borderBottom: '1px solid #e5e7eb',
      padding: '12px 0',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      <div style={{
        maxWidth: 1200,
        margin: '0 auto',
        padding: '0 16px',
        display: 'flex',
        alignItems: 'center',
        gap: 24
      }}>
        {/* Логотип */}
        <Link href="/" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div style={{
            fontSize: 24,
            fontWeight: 700,
            color: '#2563eb'
          }}>
            1sell
          </div>
        </Link>

        {/* Поиск */}
        <form onSubmit={handleSearch} style={{ flex: 1, maxWidth: 600 }}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Поиск по сайту"
              style={{
                width: '100%',
                padding: '12px 16px',
                border: '2px solid #e5e7eb',
                borderRadius: 8,
                fontSize: 16,
                outline: 'none',
                transition: 'border-color 0.2s'
              }}
              onFocus={(e) => e.target.style.borderColor = '#2563eb'}
              onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
            />
            <button
              type="submit"
              style={{
                position: 'absolute',
                right: 8,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 8,
                color: '#6b7280'
              }}
            >
              🔍
            </button>
          </div>
        </form>

        {/* Навигация */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Link href="/cart" style={{
            textDecoration: 'none',
            color: '#374151',
            fontSize: 14,
            fontWeight: 500
          }}>
            Корзина
          </Link>
          <Link href="/login" style={{
            textDecoration: 'none',
            color: '#374151',
            fontSize: 14,
            fontWeight: 500
          }}>
            Войти
          </Link>
        </nav>
      </div>
    </header>
  );
};

export default Header;
