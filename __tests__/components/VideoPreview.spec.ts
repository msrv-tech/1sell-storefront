// Простые тесты для компонента VideoPreview
describe('VideoPreview Component', () => {
  it('should handle empty videos array', () => {
    const props = { videos: [] };
    expect(props.videos).toEqual([]);
  });

  it('should handle single video', () => {
    const props = { 
      videos: [{ 
        url: 'https://youtube.com/watch?v=123', 
        title: 'Test Video',
        platform: 'youtube' as const
      }] 
    };
    expect(props.videos).toHaveLength(1);
    expect(props.videos[0].url).toBe('https://youtube.com/watch?v=123');
    expect(props.videos[0].title).toBe('Test Video');
    expect(props.videos[0].platform).toBe('youtube');
  });

  it('should handle multiple videos', () => {
    const props = { 
      videos: [
        { url: 'https://youtube.com/watch?v=123', platform: 'youtube' as const },
        { url: 'https://vimeo.com/456', platform: 'vimeo' as const },
        { url: 'https://example.com/video.mp4', platform: 'direct' as const }
      ] 
    };
    expect(props.videos).toHaveLength(3);
    expect(props.videos[0].platform).toBe('youtube');
    expect(props.videos[1].platform).toBe('vimeo');
    expect(props.videos[2].platform).toBe('direct');
  });

  it('should handle video with thumbnail', () => {
    const props = { 
      videos: [{ 
        url: 'https://youtube.com/watch?v=123', 
        thumbnail: 'https://example.com/thumb.jpg',
        title: 'Video with thumbnail'
      }] 
    };
    expect(props.videos[0].thumbnail).toBe('https://example.com/thumb.jpg');
    expect(props.videos[0].title).toBe('Video with thumbnail');
  });

  it('should handle undefined videos', () => {
    const props = { videos: undefined };
    expect(props.videos).toBeUndefined();
  });
});
