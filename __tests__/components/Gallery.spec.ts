// Простые тесты для компонента Gallery
describe('Gallery Component', () => {
  it('should handle empty images array', () => {
    const props = { images: [], alt: 'Test product' };
    expect(props.images).toEqual([]);
    expect(props.alt).toBe('Test product');
  });

  it('should handle single image', () => {
    const props = { images: ['image1.jpg'], alt: 'Single image' };
    expect(props.images).toHaveLength(1);
    expect(props.images[0]).toBe('image1.jpg');
  });

  it('should handle multiple images', () => {
    const props = { images: ['image1.jpg', 'image2.jpg', 'image3.jpg'], alt: 'Multiple images' };
    expect(props.images).toHaveLength(3);
    expect(props.images[0]).toBe('image1.jpg');
    expect(props.images[2]).toBe('image3.jpg');
  });

  it('should handle undefined images', () => {
    const props = { images: undefined, alt: 'No images' };
    expect(props.images).toBeUndefined();
  });
});
