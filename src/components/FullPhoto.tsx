import React, { useState } from 'react';
import type { ImageWidth } from '../lib/image';
import { SmartImage } from './SmartImage';

interface FullPhotoProps {
  src: string;
  size: ImageWidth;
  alt: string;
  loading?: 'eager' | 'lazy';
}

/**
 * Shows the whole photo, never cropped. If its shape differs from the frame, the space
 * around it is filled with a soft copy of the same picture (already downloaded).
 */
export const FullPhoto: React.FC<FullPhotoProps> = ({ src, size, alt, loading }) => {
  const [leavesSpace, setLeavesSpace] = useState(false);

  return (
    <span className="full-photo">
      {leavesSpace && <SmartImage src={src} size={size} alt="" aria-hidden="true" className="full-photo-fill" />}
      <SmartImage
        src={src}
        size={size}
        alt={alt}
        loading={loading}
        onLoad={(e) => {
          const { naturalWidth, naturalHeight, clientWidth, clientHeight } = e.currentTarget;
          if (!naturalHeight || !clientHeight) return;
          const difference = naturalWidth / naturalHeight / (clientWidth / clientHeight);
          setLeavesSpace(Math.abs(difference - 1) > 0.02);
        }}
      />
    </span>
  );
};
