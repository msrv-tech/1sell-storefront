import { useState } from 'react';

interface VideoPreviewProps {
  videos?: Array<{
    url: string;
    title?: string;
    thumbnail?: string;
    platform?: 'youtube' | 'vimeo' | 'direct';
  }>;
  className?: string;
  style?: React.CSSProperties;
}

export default function VideoPreview({ videos = [], className, style }: VideoPreviewProps) {
  const [selectedVideo, setSelectedVideo] = useState<typeof videos[0] | null>(null);

  if (videos.length === 0) {
    return null;
  }

  const getEmbedUrl = (video: typeof videos[0]) => {
    if (video.platform === 'youtube') {
      // Извлекаем ID из YouTube URL
      const match = video.url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/);
      if (match) {
        return `https://www.youtube.com/embed/${match[1]}`;
      }
    } else if (video.platform === 'vimeo') {
      // Извлекаем ID из Vimeo URL
      const match = video.url.match(/vimeo\.com\/(\d+)/);
      if (match) {
        return `https://player.vimeo.com/video/${match[1]}`;
      }
    }
    return video.url; // Прямая ссылка
  };

  const handleVideoClick = (video: typeof videos[0]) => {
    setSelectedVideo(video);
  };

  return (
    <div className={className} style={style}>
      <h3 style={{ marginBottom: 12, fontSize: 16, fontWeight: 600 }}>Видео</h3>
      
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {videos.map((video, index) => (
          <div
            key={index}
            style={{
              position: 'relative',
              cursor: 'pointer',
              borderRadius: 8,
              overflow: 'hidden',
              width: 200,
              height: 150,
              background: '#f3f4f6'
            }}
            onClick={() => handleVideoClick(video)}
          >
            {video.thumbnail ? (
              <img 
                src={video.thumbnail} 
                alt={video.title || `Видео ${index + 1}`}
                style={{ 
                  width: '100%', 
                  height: '100%', 
                  objectFit: 'cover' 
                }}
              />
            ) : (
              <div 
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#e5e7eb',
                  color: '#6b7280'
                }}
              >
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 24, marginBottom: 4 }}>▶</div>
                  <div style={{ fontSize: 12 }}>Видео</div>
                </div>
              </div>
            )}
            
            {/* Overlay с иконкой воспроизведения */}
            <div 
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0, 0, 0, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: 0,
                transition: 'opacity 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.opacity = '1';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = '0';
              }}
            >
              <div 
                style={{
                  width: 40,
                  height: 40,
                  background: 'rgba(0, 0, 0, 0.7)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: 16
                }}
              >
                ▶
              </div>
            </div>

            {video.title && (
              <div 
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  background: 'linear-gradient(transparent, rgba(0, 0, 0, 0.7))',
                  color: 'white',
                  padding: 8,
                  fontSize: 12
                }}
              >
                {video.title}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Модальное окно для воспроизведения видео */}
      {selectedVideo && (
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
            zIndex: 1000
          }}
          onClick={() => setSelectedVideo(null)}
        >
          <div 
            style={{ 
              position: 'relative', 
              maxWidth: '90vw', 
              maxHeight: '90vh',
              background: 'black',
              borderRadius: 8,
              overflow: 'hidden'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <iframe
              src={getEmbedUrl(selectedVideo)}
              title={selectedVideo.title || 'Видео'}
              style={{
                width: 800,
                height: 450,
                border: 'none'
              }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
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
              onClick={() => setSelectedVideo(null)}
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
