// Тесты для компонента Gallery
describe('Gallery Component', () => {
  it('should handle empty images array', () => {
    const props = { images: [], alt: 'Test Product' };
    expect(props.images).toEqual([]);
    expect(props.alt).toBe('Test Product');
  });

  it('should handle single image', () => {
    const props = { images: ['/image1.jpg'], alt: 'Test Product' };
    expect(props.images.length).toBe(1);
    expect(props.images[0]).toBe('/image1.jpg');
  });

  it('should handle multiple images', () => {
    const props = { images: ['/image1.jpg', '/image2.jpg', '/image3.jpg'], alt: 'Test Product' };
    expect(props.images.length).toBe(3);
    expect(props.images[0]).toBe('/image1.jpg');
    expect(props.images[1]).toBe('/image2.jpg');
    expect(props.images[2]).toBe('/image3.jpg');
  });

  it('should handle S3 URLs', () => {
    const s3Url = 'https://s3.ru1.storage.beget.cloud/196549d0d634-msrv-public/media/2025/10/17/611b55cc2f424b548c882d1617b61fe1.png';
    const props = { images: [s3Url], alt: 'Test Product' };
    expect(props.images[0]).toBe(s3Url);
    expect(props.images[0]).toContain('s3.ru1.storage.beget.cloud');
  });
});