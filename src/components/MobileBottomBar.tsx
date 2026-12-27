import React, { useEffect, useState } from 'react';
import { Gem, Home, LayoutGrid, MapPin, MessageCircle, ShoppingBag } from 'lucide-react';
import { createGeneralInquiryUrl } from '../lib/whatsapp';
import type { OrderMode } from '../types';

interface MobileBottomBarProps {
  orderMode?: OrderMode;
  cartItemCount?: number;
  onOpenCart?: () => void;
}

const SECTIONS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'shop-by-category', label: 'Categories', icon: LayoutGrid },
  { id: 'catalogue-section', label: 'Designs', icon: Gem },
  { id: 'contact-section', label: 'Visit', icon: MapPin },
];

export const MobileBottomBar: React.FC<MobileBottomBarProps> = ({ orderMode = 'whatsapp', cartItemCount = 0, onOpenCart }) => {
  const [activeId, setActiveId] = useState('home');
  const hasBag = orderMode === 'online_checkout';

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      let current = 'home';
      for (const { id } of SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.45) current = id;
      }
      setActiveId(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // With online checkout on, the bag takes the place of "Visit"
  const items = hasBag ? SECTIONS.slice(0, 3) : SECTIONS;

  return (
    <nav
      aria-label="Quick links"
      className="glass-bar sm:hidden fixed z-40 inset-x-3.5 bottom-[max(14px,env(safe-area-inset-bottom))] h-[68px] rounded-[34px] p-1.5 grid grid-cols-5"
    >
      {items.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })}
          className={`nav-item tap ${activeId === id ? 'is-on' : ''}`}
          aria-current={activeId === id ? 'true' : undefined}
        >
          <Icon />
          <span>{label}</span>
        </button>
      ))}
      {hasBag && (
        <button type="button" onClick={onOpenCart} className="nav-item tap">
          <ShoppingBag />
          <span>Bag ({cartItemCount})</span>
        </button>
      )}
      <a href={createGeneralInquiryUrl()} target="_blank" rel="noopener noreferrer" className="nav-item tap !text-[#086640]">
        <MessageCircle />
        <span>WhatsApp</span>
      </a>
    </nav>
  );
};
