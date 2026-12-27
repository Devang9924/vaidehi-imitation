import React, { useMemo } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import type { GenderFilter, Product, ProductCategory } from '../types';
import { createGeneralInquiryUrl } from '../lib/whatsapp';
import { countDesigns, getCategorySummaries } from '../lib/catalogue';
import { SmartImage } from './SmartImage';

interface ShopByCategoryProps {
  products: Product[];
  isLoading: boolean;
  onSelectCategory: (category: ProductCategory) => void;
  onSelectGender: (gender: GenderFilter) => void;
}

const COLLECTIONS: { gender: 'Female' | 'Male'; title: string; image: string; alt: string }[] = [
  { gender: 'Female', title: 'Women', image: '/images/hero-jewellery.webp', alt: 'Kundan bridal set with jhumkas' },
  { gender: 'Male', title: 'Men', image: '/images/sample-kada-1.webp', alt: 'Gold finish lion kada' },
];

export const ShopByCategory: React.FC<ShopByCategoryProps> = ({ products, isLoading, onSelectCategory, onSelectGender }) => {
  const categories = useMemo(() => getCategorySummaries(products), [products]);

  return (
    <section id="shop-by-category" className="field-wine pt-14 pb-12 sm:pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="reveal-on-scroll stagger-heading">
          <h2 className="heading-title lux-title">Women and men</h2>
          <p className="heading-subtitle mt-2 text-[#f7dfc4]">Choose a collection to start.</p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-5 mt-6 stagger-container">
          {COLLECTIONS.map(({ gender, title, image, alt }) => {
            const count = products.filter((p) => p.gender === gender || p.gender === 'Unisex').length;
            const askInstead = !isLoading && count === 0;
            const body = (
              <>
                <SmartImage src={image} size={828} alt={alt} />
                <span className="tile-label glass-wine flex items-center justify-between gap-2">
                  <span>
                    <span className="block font-heading font-semibold text-[21px] leading-tight sm:text-3xl">{title}</span>
                    <span className="block text-[12.5px] text-[#fbe9cf]">
                      {isLoading ? 'Loading' : askInstead ? 'Ask for designs' : countDesigns(count)}
                    </span>
                  </span>
                  {askInstead ? <MessageCircle className="w-5 h-5 shrink-0" /> : <ArrowRight className="w-5 h-5 shrink-0" />}
                </span>
              </>
            );
            // No stock listed for this group: open WhatsApp, not an empty page
            return (
              <div key={gender} className="stagger-card">
                {askInstead ? (
                  <a href={createGeneralInquiryUrl()} target="_blank" rel="noopener noreferrer" className="tile sheen h-60 sm:h-96">
                    {body}
                  </a>
                ) : (
                  <button type="button" onClick={() => onSelectGender(gender)} className="tile sheen w-full h-60 sm:h-96">
                    {body}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {(isLoading || categories.length > 0) && (
          <>
            <h2 className="rise lux-title mt-14">Shop by category</h2>
            <div className="cat-tiles mt-6">
              {isLoading && categories.length === 0
                ? [1, 2, 3, 4].map((i) => <div key={i} className="rounded-[28px] bg-white/10 animate-pulse" />)
                : categories.map((cat) => (
                    <button key={cat.name} type="button" onClick={() => onSelectCategory(cat.name)} className="tile sheen rise">
                      <SmartImage src={cat.image} size={480} alt="" />
                      <span className="tile-label glass-wine">
                        <span className="block font-heading font-semibold text-[21px] leading-tight">{cat.name}</span>
                        <span className="block text-[12.5px] text-[#fbe9cf]">{countDesigns(cat.count)}</span>
                      </span>
                    </button>
                  ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
