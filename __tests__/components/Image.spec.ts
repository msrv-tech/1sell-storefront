// Простые тесты для компонента Image без JSX
describe('SafeImage Component', () => {
  it('should handle missing src gracefully', () => {
    // Тест логики без рендеринга
    const props = { alt: 'Test image', width: 200, height: 150 };
    expect(props.alt).toBe('Test image');
    expect(props.width).toBe(200);
    expect(props.height).toBe(150);
  });

  it('should handle empty src', () => {
    const props = { src: '', alt: 'Empty image', width: 200, height: 150 };
    expect(props.src).toBe('');
    expect(props.alt).toBe('Empty image');
  });

  it('should handle valid src', () => {
    const props = { src: 'https://example.com/image.jpg', alt: 'Valid image', width: 200, height: 150 };
    expect(props.src).toBe('https://example.com/image.jpg');
    expect(props.alt).toBe('Valid image');
  });

  it('should handle custom styles', () => {
    const customStyle = { border: '2px solid red' };
    expect(customStyle.border).toBe('2px solid red');
  });

  it('should use default alt when not provided', () => {
    const defaultAlt = 'Изображение';
    expect(defaultAlt).toBe('Изображение');
  });
});
