import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ImageWidth } from '../lib/image';
import { FullPhoto } from './FullPhoto';

interface PhotoSliderProps {
  images: string[];
  name: string;
  size: ImageWidth;
  index: number;
  onIndexChange: (index: number) => void;
  /** Load the next photo ahead of time, so a swipe never shows an empty frame */
  loadNext: boolean;
  scrollerRef: React.RefObject<HTMLDivElement | null>;
  onArrow?: () => void;
  eager?: boolean;
}

export const scrollToPhoto = (scroller: HTMLElement | null, index: number, behavior: ScrollBehavior = 'smooth') => {
  scroller?.scrollTo({ left: index * scroller.clientWidth, behavior });
};

/** Swipe on a phone, arrows with a mouse. Photos download only as the customer reaches them. */
export const PhotoSlider: React.FC<PhotoSliderProps> = ({
  images,
  name,
  size,
  index,
  onIndexChange,
  loadNext,
  scrollerRef,
  onArrow,
  eager = false,
}) => {
  const [furthest, setFurthest] = useState(index);
  const lastIndex = useRef(index);
  const loadedUpTo = Math.max(furthest, index) + (loadNext ? 1 : 0);

  const handleScroll = () => {
    const scroller = scrollerRef.current;
    if (!scroller?.clientWidth) return;
    const next = Math.min(images.length - 1, Math.max(0, Math.round(scroller.scrollLeft / scroller.clientWidth)));
    if (next === lastIndex.current) return;
    lastIndex.current = next;
    setFurthest((prev) => Math.max(prev, next));
    onIndexChange(next);
  };

  const step = (e: React.MouseEvent, by: number) => {
    e.stopPropagation();
    onArrow?.();
    scrollToPhoto(scrollerRef.current, (index + by + images.length) % images.length);
  };

  return (
    <>
      <div ref={scrollerRef} className="photo-slider" onScroll={handleScroll}>
        {images.map((url, i) => (
          <div key={`${url}-${i}`} className="photo-slide">
            {i <= loadedUpTo && (
              <FullPhoto
                src={url}
                size={size}
                alt={images.length > 1 ? `${name}, photo ${i + 1} of ${images.length}` : name}
                loading={eager || i > 0 ? 'eager' : 'lazy'}
              />
            )}
          </div>
        ))}
      </div>
      {images.length > 1 && (
        <>
          <button type="button" onClick={(e) => step(e, -1)} className="photo-arrow left-2" aria-label={`Previous photo of ${name}`}>
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button type="button" onClick={(e) => step(e, 1)} className="photo-arrow right-2" aria-label={`Next photo of ${name}`}>
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}
    </>
  );
};
