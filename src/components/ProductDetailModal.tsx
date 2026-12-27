import React, { useState, useEffect, useRef } from 'react';
import { X, MessageCircle, ShoppingBag, Share2, Check, Loader2, ChevronLeft, ChevronRight, Link2 } from 'lucide-react';
import type { Product, OrderMode } from '../types';
import {
  formatINR,
  getDiscountPercentage,
  getIndividualProductUrl,
  shareWithImageFileOrFallback,
} from '../lib/whatsapp';
import { FALLBACK_IMAGE } from '../lib/image';
import { useSheet } from '../lib/useSheet';
import { SmartImage } from './SmartImage';

interface ProductDetailModalProps {
  product: Product | null;
  initialImageIndex?: number;
  onClose: () => void;
  onBuyNow: (product: Product, selectedImageUrl?: string, selectedImageIndex?: number) => void;
  orderMode?: OrderMode;
  onAddToCart?: (product: Product, selectedImageUrl?: string, selectedImageIndex?: number) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  initialImageIndex = 0,
  onClose,
  onBuyNow,
  orderMode = 'whatsapp',
  onAddToCart,
}) => {
  const [activeImageIndex, setActiveImageIndex] = useState(initialImageIndex);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [addedToBag, setAddedToBag] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);
  const { isClosing, close, closeButtonRef } = useSheet(Boolean(product), onClose);

  const productId = product?.id;
  useEffect(() => {
    setActiveImageIndex(initialImageIndex);
    setAddedToBag(false);
    const gallery = galleryRef.current;
    if (gallery) gallery.scrollLeft = initialImageIndex * gallery.clientWidth;
  }, [productId, initialImageIndex]);

  // Keep the address in step with the chosen photo, so shared links and refresh open it
  useEffect(() => {
    if (!product) return;
    const imgParam = activeImageIndex > 0 ? `&img=${activeImageIndex}` : '';
    window.history.replaceState(null, '', `${window.location.pathname}?product=${encodeURIComponent(product.code)}${imgParam}`);
  }, [product, activeImageIndex]);

  if (!product) return null;

  const images = product.images?.length ? product.images : [FALLBACK_IMAGE];
  const selectedImageUrl = images[activeImageIndex] || images[0];
  const discount = getDiscountPercentage(product.original_price, product.selling_price);
  const isCheckout = orderMode === 'online_checkout';

  const goToPhoto = (index: number) => {
    const gallery = galleryRef.current;
    const next = (index + images.length) % images.length;
    gallery?.scrollTo({ left: next * gallery.clientWidth, behavior: 'smooth' });
  };

  const handleGalleryScroll = () => {
    const gallery = galleryRef.current;
    if (!gallery?.clientWidth) return;
    const index = Math.round(gallery.scrollLeft / gallery.clientWidth);
    setActiveImageIndex(Math.min(images.length - 1, Math.max(0, index)));
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(getIndividualProductUrl(product, activeImageIndex));
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard blocked by the browser: the link is still in the address bar
    }
  };

  const sendToWhatsApp = async (actionType: 'share' | 'inquiry') => {
    if (isSharing) return;
    setIsSharing(true);
    try {
      await shareWithImageFileOrFallback({ product, selectedImageUrl, imageIndex: activeImageIndex, actionType });
    } finally {
      setIsSharing(false);
    }
  };

  const handleAddToBag = () => {
    onAddToCart?.(product, selectedImageUrl, activeImageIndex);
    setAddedToBag(true);
    setTimeout(() => setAddedToBag(false), 2500);
  };

  return (
    <div className={`sheet ${isClosing ? 'is-closing' : ''}`} role="dialog" aria-modal="true" aria-label={product.name}>
      <div className="sheet-photo">
        <div ref={galleryRef} className="gallery" onScroll={handleGalleryScroll}>
          {images.map((url, i) => (
            <SmartImage
              key={url}
              src={url}
              size={1200}
              alt={`${product.name}, photo ${i + 1} of ${images.length}`}
              loading={i === activeImageIndex ? 'eager' : 'lazy'}
            />
          ))}
        </div>
        {images.length > 1 && (
          <>
            <button type="button" onClick={() => goToPhoto(activeImageIndex - 1)} className="icon-btn glass-bar !hidden md:!grid absolute left-3 top-1/2 -translate-y-1/2" aria-label="Previous photo">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button type="button" onClick={() => goToPhoto(activeImageIndex + 1)} className="icon-btn glass-bar !hidden md:!grid absolute right-3 top-1/2 -translate-y-1/2" aria-label="Next photo">
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      <div className="absolute z-10 top-4 inset-x-3.5 md:top-6 md:inset-x-6 flex items-center justify-between pointer-events-none [&>*]:pointer-events-auto">
        <button ref={closeButtonRef} type="button" onClick={close} className="icon-btn glass-bar tap text-[#7A1830]" aria-label="Close">
          <X className="w-5 h-5" />
        </button>
        {images.length > 1 && (
          <div className="glass-wine rounded-2xl px-3 py-1.5 text-xs font-semibold tabular-nums">
            {activeImageIndex + 1} / {images.length}
          </div>
        )}
        <button type="button" onClick={() => sendToWhatsApp('share')} disabled={isSharing} className="icon-btn glass-bar tap text-[#7A1830]" aria-label="Share on WhatsApp">
          {isSharing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Share2 className="w-5 h-5" />}
        </button>
      </div>

      <div className="sheet-panel glass">
        <div className="sheet-grab" />
        <h2 className="font-heading font-semibold text-[34px] leading-[1.04] text-[#302218]">{product.name}</h2>
        <div className="flex items-center justify-between gap-3 text-sm text-[#5B4632] mt-1">
          <span>Code {product.code.replace(/^(\s*code\s*:?-?\s*)+/i, '')}</span>
          <button type="button" onClick={handleCopyLink} className="min-h-[44px] px-1 inline-flex items-center gap-1.5 font-semibold text-[#7A1830] cursor-pointer">
            {copiedLink ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
            {copiedLink ? 'Link copied' : 'Copy link'}
          </button>
        </div>

        <p className="flex items-baseline gap-2 font-bold text-[27px] tabular-nums text-[#302218]">
          {formatINR(product.selling_price)}
          {product.original_price > product.selling_price && (
            <s className="text-base font-medium text-[#5B4632]">{formatINR(product.original_price)}</s>
          )}
          {discount > 0 && (
            <span className="ml-auto self-center text-[13px] font-semibold px-3 py-1.5 rounded-2xl bg-[#7A1830]/10 text-[#7A1830]">
              {discount}% off
            </span>
          )}
        </p>

        <div className="grid grid-cols-2 gap-2 my-3.5 text-[12.5px] text-[#5B4632]">
          <div className="glass-card !shadow-none rounded-[18px] px-3 py-2.5">
            <strong className="block text-[14.5px] text-[#302218]">{product.category}</strong>Category
          </div>
          <div className="glass-card !shadow-none rounded-[18px] px-3 py-2.5">
            <strong className="block text-[14.5px] text-[#302218]">{product.in_stock ? 'In stock' : 'Please ask'}</strong>Availability
          </div>
        </div>

        <div className="flex gap-2.5">
          {isCheckout ? (
            <button type="button" onClick={handleAddToBag} className="lux-btn lux-line flex-1 !px-3">
              {addedToBag ? <Check /> : <ShoppingBag />}
              <span>{addedToBag ? 'Added' : 'Add to bag'}</span>
            </button>
          ) : (
            <button type="button" onClick={() => sendToWhatsApp('inquiry')} disabled={isSharing} className="lux-btn lux-line flex-1 !px-3">
              {isSharing ? <Loader2 className="animate-spin" /> : <MessageCircle />}
              <span>Ask</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onClose();
              onBuyNow(product, selectedImageUrl, activeImageIndex);
            }}
            className="lux-btn lux-wine flex-[1.6] !px-3"
          >
            Buy now
          </button>
        </div>

        {product.description && (
          <p className="mt-4 text-sm leading-relaxed text-[#5B4632] whitespace-pre-line">{product.description}</p>
        )}
        <p className="mt-3 text-[13px] leading-relaxed text-[#5B4632]">
          {isCheckout
            ? 'Prices are in rupees.'
            : 'No online payment is taken here. Your order is confirmed with the owner on WhatsApp.'}
        </p>
      </div>
    </div>
  );
};
