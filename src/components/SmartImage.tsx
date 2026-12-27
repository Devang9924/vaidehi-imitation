import React from 'react';
import { FALLBACK_IMAGE, resizedImage, type ImageWidth } from '../lib/image';

interface SmartImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src' | 'width'> {
  src: string;
  size: ImageWidth;
}

/** Small copy first, then the original photo, then a stand-in picture. */
export const SmartImage: React.FC<SmartImageProps> = ({ src, size, alt = '', loading = 'lazy', ...rest }) => (
  <img
    {...rest}
    src={resizedImage(src, size)}
    alt={alt}
    loading={loading}
    decoding="async"
    onError={(e) => {
      const img = e.currentTarget;
      const step = Number(img.dataset.fallback || 0);
      img.dataset.fallback = String(step + 1);
      if (step === 0 && img.getAttribute('src') !== src) img.src = src;
      else if (step <= 1 && img.getAttribute('src') !== FALLBACK_IMAGE) img.src = FALLBACK_IMAGE;
    }}
  />
);
