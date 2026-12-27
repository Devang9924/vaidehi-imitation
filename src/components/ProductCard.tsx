import React, { useEffect, useRef, useState } from 'react';
import { Check, Images, MessageCircle, ShoppingBag } from 'lucide-react';
import type { Product, OrderMode } from '../types';
import { formatINR, getDiscountPercentage, shareWithImageFileOrFallback } from '../lib/whatsapp';
import { FALLBACK_IMAGE } from '../lib/image';
import { PhotoSlider, scrollToPhoto } from './PhotoSlider';

interface ProductCardProps {
  product: Product;
  onViewDetails: (product: Product, selectedImageIndex?: number) => void;
  onBuyNow: (product: Product, selectedImageUrl?: string, selectedImageIndex?: number) => void;
  orderMode?: OrderMode;
  onAddToCart?: (product: Product, selectedImageUrl?: string, selectedImageIndex?: number) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onViewDetails,
  onBuyNow,
  orderMode = 'whatsapp',
  onAddToCart,
}) => {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [isOnScreen, setIsOnScreen] = useState(false);
  const photoRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const isHoverPreview = useRef(false);
  const [justAdded, setJustAdded] = useState(false);
  const discount = getDiscountPercentage(product.original_price, product.selling_price);
  const images = product.images?.length ? product.images : [FALLBACK_IMAGE];
  const hasMore = images.length > 1;

  // Fetch the second photo only once the card is really being looked at
  useEffect(() => {
    if (!hasMore || !photoRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setIsOnScreen(true);
        observer.disconnect();
      },
      { threshold: 0.6 }
    );
    observer.observe(photoRef.current);
    return () => observer.disconnect();
  }, [hasMore]);

  // The hover preview moves by itself, so it does not count as the customer's choice
  const chosenIndex = () => (isHoverPreview.current ? 0 : photoIndex);

  const handleSideAction = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const index = chosenIndex();
    if (orderMode === 'online_checkout') {
      onAddToCart?.(product, images[index], index);
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1800);
      return;
    }
    await shareWithImageFileOrFallback({ product, selectedImageUrl: images[index], imageIndex: index, actionType: 'inquiry' });
  };

  return (
    <article className="rise">
      <div
        className="pcard glass-card tilt h-full"
        onClick={() => onViewDetails(product, chosenIndex())}
        // With a mouse, resting on the card slides to the second photo and back
        onPointerEnter={(e) => {
          if (e.pointerType !== 'mouse' || !hasMore || photoIndex !== 0) return;
          isHoverPreview.current = true;
          scrollToPhoto(scrollerRef.current, 1);
        }}
        onPointerLeave={() => {
          if (!isHoverPreview.current) return;
          isHoverPreview.current = false;
          scrollToPhoto(scrollerRef.current, 0);
        }}
      >
        <div ref={photoRef} className="pcard-photo sheen">
          <PhotoSlider
            images={images}
            name={product.name}
            size={480}
            index={photoIndex}
            onIndexChange={setPhotoIndex}
            loadNext={isOnScreen}
            scrollerRef={scrollerRef}
            onArrow={() => {
              isHoverPreview.current = false;
            }}
          />
          {hasMore && (
            <>
              <span className="photo-count" aria-label={`Photo ${photoIndex + 1} of ${images.length}`}>
                <Images className="w-3.5 h-3.5" aria-hidden="true" />
                {photoIndex + 1}/{images.length}
              </span>
              <span className="photo-steps" aria-hidden="true">
                {images.map((_, i) => (
                  <i key={i} className={i === photoIndex ? 'is-on' : ''} />
                ))}
              </span>
            </>
          )}
          <div className="absolute z-[2] top-2 left-2 flex flex-col items-start gap-1 text-xs font-semibold text-white">
            {discount > 0 && (
              <span className="px-2.5 py-1.5 leading-none rounded-2xl bg-[#7A1830]/80 border border-white/35">{discount}% off</span>
            )}
            {!product.in_stock && (
              <span className="px-2.5 py-1.5 leading-none rounded-2xl bg-[#302218]/80 border border-white/35">Check stock</span>
            )}
            {product.is_sample && (
              <span className="px-2.5 py-1.5 leading-none rounded-2xl bg-[#C8792C] border border-white/35">Demo sample</span>
            )}
          </div>
        </div>

        <div className="px-2 pt-2.5 pb-1.5 flex-1 flex flex-col">
          <h3 className="font-heading font-semibold text-[19px] sm:text-xl leading-[1.1] line-clamp-2 min-h-[42px] flex-1 text-[#302218]">
            <button
              type="button"
              className="text-left cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onViewDetails(product, chosenIndex());
              }}
            >
              {product.name}
            </button>
          </h3>
          <p className="text-[12px] text-[#5B4632] mt-1 truncate">Code {product.code.replace(/^(\s*code\s*:?-?\s*)+/i, '')}</p>
          <p className="flex items-baseline flex-wrap gap-x-2 mt-0.5 font-bold text-[17px] tabular-nums">
            {formatINR(product.selling_price)}
            {product.original_price > product.selling_price && (
              <s className="text-[13px] font-medium text-[#5B4632]">{formatINR(product.original_price)}</s>
            )}
          </p>
        </div>

        <div className="flex gap-[7px] px-0.5 pt-1 pb-0.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const index = chosenIndex();
              onBuyNow(product, images[index], index);
            }}
            className="lux-btn lux-wine flex-1 !min-h-[44px] !px-2 !text-sm"
          >
            Buy now
          </button>
          <button
            type="button"
            onClick={handleSideAction}
            className="icon-btn tap bg-white/75 border border-[#F4D9A0] text-[#086640]"
            aria-label={orderMode === 'online_checkout' ? `Add ${product.name} to bag` : `Ask about ${product.name} on WhatsApp`}
          >
            {orderMode !== 'online_checkout' ? (
              <MessageCircle className="w-5 h-5" />
            ) : justAdded ? (
              <Check className="w-5 h-5" />
            ) : (
              <ShoppingBag className="w-5 h-5 text-[#7A1830]" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
