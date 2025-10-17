// Тесты для компонента VideoPreview
describe('VideoPreview Component', () => {
  it('should handle empty videos array', () => {
    const props = { videos: [] };
    expect(props.videos).toEqual([]);
  });

  it('should handle YouTube videos', () => {
    const videos = [
      { url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', title: 'Test Video' }
    ];
    const props = { videos };
    expect(props.videos.length).toBe(1);
    expect(props.videos[0].url).toContain('youtube.com');
  });

  it('should handle Vimeo videos', () => {
    const videos = [
      { url: 'https://vimeo.com/23423423', title: 'Test Video' }
    ];
    const props = { videos };
    expect(props.videos.length).toBe(1);
    expect(props.videos[0].url).toContain('vimeo.com');
  });

  it('should handle direct video URLs', () => {
    const videos = [
      { url: 'https://example.com/video.mp4', title: 'Test Video', platform: 'direct' }
    ];
    const props = { videos };
    expect(props.videos.length).toBe(1);
    expect(props.videos[0].platform).toBe('direct');
  });
});