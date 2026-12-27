import React, { useMemo } from 'react';
import { Images } from 'lucide-react';
import type { Product } from '../types';
import { formatINR, getDiscountPercentage } from '../lib/whatsapp';
import { FALLBACK_IMAGE } from '../lib/image';
import { FullPhoto } from './FullPhoto';

interface NewArrivalsProps {
  products: Product[];
  onViewDetails: (product: Product) => void;
}

export const NewArrivals: React.FC<NewArrivalsProps> = ({ products, onViewDetails }) => {
  const newest = useMemo(
    () => [...products].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')).slice(0, 8),
    [products]
  );
  if (newest.length === 0) return null;

  return (
    <section id="new-arrivals" className="field-wine-end pt-2 pb-10 overflow-hidden" aria-label="New arrivals">
      <h2 className="rise lux-title max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">New arrivals</h2>
      <div className="rail mt-5 max-w-7xl mx-auto" tabIndex={0} role="region" aria-label="Swipe through new arrivals">
        {newest.map((p) => {
          const discount = getDiscountPercentage(p.original_price, p.selling_price);
          return (
            <button key={p.id} type="button" onClick={() => onViewDetails(p)} className="tile sheen rail-card">
              <span className="rail-photo">
                <FullPhoto src={p.images?.[0] || FALLBACK_IMAGE} size={828} alt="" />
                {p.images?.length > 1 && (
                  <span className="photo-count">
                    <Images className="w-3.5 h-3.5" aria-hidden="true" />
                    {p.images.length} photos
                  </span>
                )}
              </span>
              <span className="block px-4 py-3.5">
                <span className="block font-heading font-semibold text-2xl leading-tight line-clamp-1">{p.name}</span>
                <span className="flex items-baseline gap-2 mt-1 font-bold text-[19px] tabular-nums">
                  {formatINR(p.selling_price)}
                  {discount > 0 && (
                    <>
                      <s className="text-[13px] font-medium opacity-85">{formatINR(p.original_price)}</s>
                      <span className="ml-auto text-[12.5px] font-semibold">{discount}% off</span>
                    </>
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
