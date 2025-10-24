import { useState, useEffect } from 'react';
import SafeImage from './Image';

interface GalleryProps {
  images?: string[];
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  showThumbnails?: boolean;
  enableZoom?: boolean;
}

export default function Gallery({ 
  images = [], 
  alt, 
  className, 
  style,
  showThumbnails = true,
  enableZoom = true
}: GalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);

  // Поддержка клавиатуры для навигации
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isZoomed) return;
      
      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          setSelectedIndex(prev => prev > 0 ? prev - 1 : images.length - 1);
          break;
        case 'ArrowRight':
          e.preventDefault();
          setSelectedIndex(prev => prev < images.length - 1 ? prev + 1 : 0);
          break;
        case 'Escape':
          e.preventDefault();
          setIsZoomed(false);
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isZoomed, images.length]);

  if (images.length === 0) {
    return (
      <div className={className} style={style}>
        <SafeImage 
          src={undefined} 
          alt={alt} 
          width={400} 
          height={300}
          style={{ borderRadius: 8 }}
        />
      </div>
    );
  }

  const selectedImage = images[selectedIndex];

  return (
    <div className={className} style={style}>
      {/* Основное изображение */}
      <div 
        style={{ 
          position: 'relative', 
          cursor: 'pointer',
          borderRadius: 8,
          overflow: 'hidden'
        }}
        onClick={() => setIsZoomed(!isZoomed)}
      >
        <SafeImage 
          src={selectedImage} 
          alt={`${alt} - изображение ${selectedIndex + 1}`} 
          width={600} 
          height={450}
          priority={selectedIndex === 0}
          style={{ 
            borderRadius: 8,
            width: '100%',
            height: 'auto',
            aspectRatio: '4/3'
          }}
        />
        {images.length > 1 && (
          <div 
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              background: 'rgba(0, 0, 0, 0.7)',
              color: 'white',
              padding: '4px 8px',
              borderRadius: 4,
              fontSize: '12px'
            }}
          >
            {selectedIndex + 1} / {images.length}
          </div>
        )}
      </div>

      {/* Миниатюры */}
      {images.length > 1 && showThumbnails && (
        <div 
          className="gallery-thumbnails"
          style={{ 
            display: 'flex', 
            gap: 8, 
            marginTop: 12,
            overflowX: 'auto',
            paddingBottom: 4
          }}
        >
          {images.map((image, index) => (
            <div
              key={index}
              style={{
                flex: '0 0 auto',
                cursor: 'pointer',
                borderRadius: 4,
                overflow: 'hidden',
                border: selectedIndex === index ? '2px solid #2563eb' : '2px solid transparent',
                opacity: selectedIndex === index ? 1 : 0.7,
                transition: 'opacity 0.2s, border-color 0.2s',
                minWidth: '60px'
              }}
              onClick={() => setSelectedIndex(index)}
            >
              <SafeImage 
                src={image} 
                alt={`${alt} - миниатюра ${index + 1}`} 
                width={80} 
                height={60}
                style={{
                  width: '100%',
                  height: 'auto',
                  aspectRatio: '4/3'
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* Модальное окно для зума */}
      {isZoomed && enableZoom && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.95)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            cursor: 'pointer',
            padding: '40px 60px'
          }}
          onClick={() => setIsZoomed(false)}
        >
          <div style={{ 
            position: 'relative', 
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            height: '100%'
          }}>
            {/* Кнопка предыдущего изображения */}
            {images.length > 1 && (
              <button
                style={{
                  position: 'absolute',
                  left: -60,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'rgba(0, 0, 0, 0.8)',
                  color: 'white',
                  border: '2px solid rgba(255, 255, 255, 0.3)',
                  borderRadius: '50%',
                  width: 48,
                  height: 48,
                  cursor: 'pointer',
                  fontSize: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s',
                  zIndex: 1001
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(0, 0, 0, 0.9)';
                  e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.6)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(0, 0, 0, 0.8)';
                  e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedIndex(prev => prev > 0 ? prev - 1 : images.length - 1);
                }}
              >
                ‹
              </button>
            )}

            {/* Основное изображение */}
            <img
              src={selectedImage}
              alt={`${alt} - увеличенное изображение`}
              style={{
                borderRadius: 8,
                maxWidth: 'calc(100vw - 120px)',
                maxHeight: 'calc(100vh - 80px)',
                width: 'auto',
                height: 'auto',
                objectFit: 'contain'
              }}
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
              }}
            />

            {/* Кнопка следующего изображения */}
            {images.length > 1 && (
              <button
                style={{
                  position: 'absolute',
                  right: -60,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'rgba(0, 0, 0, 0.8)',
                  color: 'white',
                  border: '2px solid rgba(255, 255, 255, 0.3)',
                  borderRadius: '50%',
                  width: 48,
                  height: 48,
                  cursor: 'pointer',
                  fontSize: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s',
                  zIndex: 1001
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(0, 0, 0, 0.9)';
                  e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.6)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(0, 0, 0, 0.8)';
                  e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedIndex(prev => prev < images.length - 1 ? prev + 1 : 0);
                }}
              >
                ›
              </button>
            )}

            {/* Кнопка закрытия */}
            <button
              style={{
                position: 'absolute',
                top: 16,
                right: 16,
                background: 'rgba(0, 0, 0, 0.8)',
                color: 'white',
                border: '2px solid rgba(255, 255, 255, 0.3)',
                borderRadius: '50%',
                width: 48,
                height: 48,
                cursor: 'pointer',
                fontSize: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s',
                zIndex: 1001
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(0, 0, 0, 0.9)';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.6)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(0, 0, 0, 0.8)';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
              }}
              onClick={(e) => {
                e.stopPropagation();
                setIsZoomed(false);
              }}
            >
              ×
            </button>

            {/* Счетчик изображений */}
            {images.length > 1 && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 16,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: 'rgba(0, 0, 0, 0.7)',
                  color: 'white',
                  padding: '8px 16px',
                  borderRadius: 20,
                  fontSize: '14px'
                }}
              >
                {selectedIndex + 1} / {images.length}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
