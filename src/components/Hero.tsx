import React, { useState, useEffect } from 'react';
import { MessageCircle, ArrowRight, Sparkle } from 'lucide-react';
import { createGeneralInquiryUrl } from '../lib/whatsapp';

interface HeroProps {
  onShopClick: () => void;
  isReady?: boolean;
}

// left %, bottom %, size, duration, delay, sideways drift
const GOLD_DUST = [
  [8, 34, 5, 9, 0, 26], [19, 58, 4, 11, 2.5, -18], [31, 40, 6, 10, 5, 20], [44, 66, 4, 12, 1.2, -24], [56, 38, 5, 9.5, 3.8, 18],
  [67, 60, 7, 11, 6.2, -20], [78, 44, 4, 10, 0.8, 22], [88, 64, 5, 12, 4.4, -26], [94, 36, 6, 9, 7, -14],
];

const STRIP_WORDS = [
  'Kundan choker sets', 'Traditional necklaces', 'Free size kadali', 'Mangalsutra', 'Pendant sets', 'Dhasa showroom open 7 days', 'Order on WhatsApp',
];

export const Hero: React.FC<HeroProps> = ({ onShopClick, isReady: isReadyProp }) => {
  const [internalReady, setInternalReady] = useState<boolean>(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    // Safety net: show the hero even if the loader callback is late
    const fallbackTimer = setTimeout(() => setInternalReady(true), 1100);
    return () => clearTimeout(fallbackTimer);
  }, []);

  const active = isReadyProp || internalReady ? 'is-active' : '';

  return (
    <>
      <section id="home" className="hero-stage" aria-label="Vaidehi Imitation">
        <div className={`hero-photo hero-image-entrance editorial-reveal-mask is-revealed ${active}`}>
          <img
            src="/images/bridal-hero.webp"
            alt="Bride wearing a kundan choker set with jhumkas and maang tikka"
            className="object-[45%_0] lg:object-[center_12%] editorial-zoom-settle"
            loading="eager"
            fetchPriority="high"
          />
        </div>

        <div className="gold-dust absolute inset-0 pointer-events-none" aria-hidden="true">
          {GOLD_DUST.map(([left, bottom, size, duration, delay, drift]) => (
            <i
              key={left}
              style={{ left: `${left}%`, bottom: `${bottom}%`, '--s': `${size}px`, '--d': `${duration}s`, '--w': `${delay}s`, '--x': `${drift}px` } as React.CSSProperties}
            />
          ))}
        </div>

        <div className="hero-leave absolute z-10 inset-x-3.5 bottom-[98px] sm:bottom-8 sm:right-auto sm:w-[460px] sm:left-8 lg:bottom-auto lg:top-1/2 lg:left-[max(2rem,calc(50%-40rem))] lg:w-[min(44%,34rem)]">
          <div className={`hero-text-entrance lg:-mt-28 ${active}`}>
            <div className="glass-wine rounded-[2rem] p-5 sm:p-7 lg:p-9">
              <h1 className="hero-stagger-item hero-stagger-heading font-heading font-semibold text-[clamp(2.1rem,10.4vw,2.7rem)] lg:text-6xl leading-[1.04] tracking-tight">
                Traditional &amp; Bridal Imitation Jewellery
              </h1>
              <p className="hero-stagger-item hero-stagger-text mt-2 mb-4 lg:my-5 text-[14.5px] lg:text-lg text-[#fdf1e2]">
                Necklaces, kadali, pendants and more for every occasion.
              </p>
              <div className="hero-stagger-item hero-stagger-actions flex gap-2.5">
                <button type="button" onClick={onShopClick} className="lux-btn lux-wine flex-1 !px-3">
                  <span>See designs</span>
                  <ArrowRight />
                </button>
                <a href={createGeneralInquiryUrl()} target="_blank" rel="noopener noreferrer" className="lux-btn lux-clear flex-1 !px-3">
                  <MessageCircle />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="marquee bg-[#4a0c1c] text-[#F4D9A0] py-3.5" aria-hidden="true">
        <div>
          {[0, 1].map((copy) => (
            <span key={copy} className="flex">
              {STRIP_WORDS.map((word) => (
                <span key={word} className="flex items-center gap-5 pr-5 font-heading text-lg whitespace-nowrap">
                  {word}
                  <Sparkle className="w-3 h-3 fill-current text-[#C8792C]" />
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </>
  );
};
