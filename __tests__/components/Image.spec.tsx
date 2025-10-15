import { render, screen, fireEvent } from '@testing-library/react';
import SafeImage from '../components/Image';

describe('SafeImage Component', () => {
  it('should render placeholder when no src provided', () => {
    render(<SafeImage alt="Test image" width={200} height={150} />);
    
    expect(screen.getByText('Test image')).toBeInTheDocument();
    expect(screen.getByText('Test image')).toHaveStyle({
      backgroundColor: '#f3f4f6',
      color: '#9ca3af'
    });
  });

  it('should render placeholder when src is empty', () => {
    render(<SafeImage src="" alt="Empty image" width={200} height={150} />);
    
    expect(screen.getByText('Empty image')).toBeInTheDocument();
  });

  it('should render image when src is provided', () => {
    render(<SafeImage src="https://example.com/image.jpg" alt="Valid image" width={200} height={150} />);
    
    const image = screen.getByAltText('Valid image');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'https://example.com/image.jpg');
  });

  it('should show loading placeholder initially', () => {
    render(<SafeImage src="https://example.com/image.jpg" alt="Loading image" width={200} height={150} />);
    
    expect(screen.getByText('Загрузка...')).toBeInTheDocument();
  });

  it('should show error placeholder when image fails to load', () => {
    render(<SafeImage src="https://invalid-url.com/image.jpg" alt="Error image" width={200} height={150} />);
    
    const image = screen.getByAltText('Error image');
    fireEvent.error(image);
    
    expect(screen.getByText('Error image')).toBeInTheDocument();
    expect(screen.getByText('Error image')).toHaveStyle({
      backgroundColor: '#f3f4f6',
      color: '#9ca3af'
    });
  });

  it('should apply custom styles', () => {
    const customStyle = { border: '2px solid red' };
    render(<SafeImage alt="Styled image" width={200} height={150} style={customStyle} />);
    
    const placeholder = screen.getByText('Styled image');
    expect(placeholder).toHaveStyle(customStyle);
  });

  it('should use default alt text when not provided', () => {
    render(<SafeImage width={200} height={150} />);
    
    expect(screen.getByText('Изображение')).toBeInTheDocument();
  });
});
