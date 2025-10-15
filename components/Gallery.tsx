import { useState } from 'react';
import SafeImage from './Image';

interface GalleryProps {
  images?: string[];
  alt: string;
  className?: string;
  style?: React.CSSProperties;
}

export default function Gallery({ images = [], alt, className, style }: GalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);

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
          width={400} 
          height={300}
          style={{ borderRadius: 8 }}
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
      {images.length > 1 && (
        <div 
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
                opacity: selectedIndex === index ? 1 : 0.7
              }}
              onClick={() => setSelectedIndex(index)}
            >
              <SafeImage 
                src={image} 
                alt={`${alt} - миниатюра ${index + 1}`} 
                width={80} 
                height={60}
              />
            </div>
          ))}
        </div>
      )}

      {/* Модальное окно для зума */}
      {isZoomed && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            cursor: 'pointer'
          }}
          onClick={() => setIsZoomed(false)}
        >
          <div style={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh' }}>
            <SafeImage 
              src={selectedImage} 
              alt={`${alt} - увеличенное изображение`} 
              width={800} 
              height={600}
              style={{ borderRadius: 8 }}
            />
            <button
              style={{
                position: 'absolute',
                top: 16,
                right: 16,
                background: 'rgba(0, 0, 0, 0.7)',
                color: 'white',
                border: 'none',
                borderRadius: '50%',
                width: 40,
                height: 40,
                cursor: 'pointer',
                fontSize: '20px'
              }}
              onClick={(e) => {
                e.stopPropagation();
                setIsZoomed(false);
              }}
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
