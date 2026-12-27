import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Menu, MessageCircle, Phone, Search, ShoppingBag, X } from 'lucide-react';
import { BUSINESS_DETAILS } from '../data/business';
import type { GenderFilter, OrderMode } from '../types';
import { createGeneralInquiryUrl } from '../lib/whatsapp';
import { useBackToClose } from '../lib/useBackToClose';
import { goToSection, startJump } from '../lib/backStack';

interface HeaderProps {
  genderFilter: GenderFilter;
  setGenderFilter: (gender: GenderFilter) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  orderMode?: OrderMode;
  cartItemCount?: number;
  onOpenCart?: () => void;
  onNavigateHome?: () => void;
}

const MENU_LINKS: { label: string; target: string; gender?: GenderFilter }[] = [
  { label: 'All designs', target: 'catalogue-section', gender: 'All' },
  { label: 'Women', target: 'catalogue-section', gender: 'Female' },
  { label: 'Men', target: 'catalogue-section', gender: 'Male' },
  { label: 'New arrivals', target: 'new-arrivals' },
  { label: 'Owner help', target: 'personal-assistance' },
  { label: 'Showroom', target: 'contact-section' },
];

export const Header: React.FC<HeaderProps> = ({
  genderFilter,
  setGenderFilter,
  searchQuery,
  setSearchQuery,
  orderMode = 'whatsapp',
  cartItemCount = 0,
  onOpenCart,
  onNavigateHome,
}) => {
  const [open, setOpen] = useState<'menu' | 'search' | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  useBackToClose(open !== null, () => setOpen(null));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    const onPress = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setOpen(null);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPress);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPress);
    };
  }, [open]);

  const follow = (link: (typeof MENU_LINKS)[number]) => {
    startJump(); // before the filter changes, so back restores the old one
    setOpen(null);
    if (link.gender) setGenderFilter(link.gender);
    goToSection(link.target);
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    startJump();
    setOpen(null);
    goToSection('catalogue-section');
  };

  return (
    <header
      ref={headerRef}
      className="fixed z-50 top-[max(12px,env(safe-area-inset-top))] inset-x-3 lg:inset-x-6 max-w-7xl mx-auto"
    >
      <div className="glass-bar h-[58px] lg:h-16 rounded-[32px] flex items-center gap-1 pl-[7px] pr-[7px]">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHome?.();
          }}
          className="flex items-center gap-2.5 min-w-0 flex-1 lg:flex-none lg:mr-auto rounded-full"
          aria-label="Vaidehi Imitation home"
        >
          <img src="/logo-160.webp" alt="" width={44} height={44} className="w-11 h-11 rounded-full border border-[#F4D9A0] shrink-0" />
          <span className="min-w-0">
            <span className="block font-brand font-bold text-[clamp(12px,3.7vw,14.5px)] lg:text-lg leading-tight tracking-wide whitespace-nowrap text-[#302218]">
              VAIDEHI IMITATION
            </span>
            <span className="block text-[11px] leading-tight font-medium text-[#7A1830]">Dhasa Junction, Gujarat</span>
          </span>
        </a>

        <nav className="hidden lg:flex items-center gap-1" aria-label="Main">
          {MENU_LINKS.map((link) => (
            <button
              key={link.label}
              type="button"
              onClick={() => follow(link)}
              className={`chip !px-3 xl:!px-4 ${link.gender && link.gender === genderFilter ? '!text-[#7A1830] !font-bold' : ''}`}
            >
              {link.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setOpen(open === 'search' ? null : 'search')}
          className="icon-btn text-[#302218]"
          aria-label="Search designs"
          aria-expanded={open === 'search'}
        >
          <Search className="w-5 h-5" />
        </button>

        {orderMode === 'online_checkout' && (
          <button
            type="button"
            onClick={onOpenCart}
            className="icon-btn relative text-[#7A1830]"
            aria-label={`Shopping bag with ${cartItemCount} items`}
          >
            <ShoppingBag className="w-5 h-5" />
            {cartItemCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#7A1830] text-white text-[11px] font-bold grid place-items-center">
                {cartItemCount > 99 ? '99+' : cartItemCount}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => setOpen(open === 'menu' ? null : 'menu')}
          className="icon-btn text-[#302218] lg:!hidden"
          aria-label={open === 'menu' ? 'Close menu' : 'Open menu'}
          aria-expanded={open === 'menu'}
        >
          {open === 'menu' ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {open === 'search' && (
        <form onSubmit={submitSearch} className="glass-bar mt-2 rounded-[32px] p-2 flex gap-2 animate-fade-in-down lg:ml-auto lg:max-w-lg">
          <input
            type="search"
            enterKeyHint="search"
            autoFocus
            aria-label="Search by name or code"
            placeholder="Search name or code"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="glass-input !rounded-3xl min-w-0"
          />
          <button type="submit" className="lux-btn lux-wine shrink-0" aria-label="Show results">
            <ArrowRight />
          </button>
        </form>
      )}

      {open === 'menu' && (
        <div className="glass-bar lg:hidden mt-2 rounded-[32px] p-3 max-h-[calc(100svh-100px)] overflow-y-auto animate-fade-in-down">
          {MENU_LINKS.map((link) => (
            <button
              key={link.label}
              type="button"
              onClick={() => follow(link)}
              className="tap w-full min-h-[50px] px-4 rounded-2xl flex items-center justify-between font-heading font-semibold text-[22px] text-[#302218] active:bg-white/70 cursor-pointer"
            >
              {link.label}
              <ArrowRight className="w-4 h-4 text-[#C8792C]" />
            </button>
          ))}
          <div className="flex gap-2 mt-2">
            <a href={createGeneralInquiryUrl()} target="_blank" rel="noopener noreferrer" className="lux-btn lux-green flex-1 !px-3">
              <MessageCircle />
              <span>WhatsApp</span>
            </a>
            <a href={`tel:+91${BUSINESS_DETAILS.whatsappPhone}`} className="lux-btn lux-line flex-1 !px-3">
              <Phone />
              <span>Call shop</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
};
