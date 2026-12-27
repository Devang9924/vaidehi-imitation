import React from 'react';
import { MessageCircle, Phone, Ruler, Shirt, Video } from 'lucide-react';
import { BUSINESS_DETAILS } from '../data/business';
import { createGeneralInquiryUrl } from '../lib/whatsapp';

const HELP = [
  { icon: Video, text: 'See the shine and stones live on video' },
  { icon: Shirt, text: 'Send your outfit photo for a matching set' },
  { icon: Ruler, text: 'Get help with bangle and kada size' },
];

export const PersonalAssistanceSection: React.FC = () => (
  <section id="personal-assistance" className="relative overflow-hidden bg-[#2b0a12] pt-[300px] pb-10 px-3.5 sm:px-6 lg:py-32 reveal-on-scroll">
    <img src="/images/hero-jewellery.webp" alt="" loading="lazy" className="drift absolute inset-0 w-full h-full object-cover object-[58%_40%]" />
    <div className="relative max-w-7xl mx-auto">
      <div className="glass-wine rounded-[32px] p-5 sm:p-8 max-w-xl">
        <h2 className="lux-title">Choose with the owner on WhatsApp</h2>
        <ul className="grid gap-3 my-5 stagger-container">
          {HELP.map(({ icon: Icon, text }) => (
            <li key={text} className="stagger-card flex items-center gap-3 text-[14.5px] sm:text-base">
              <span className="w-10 h-10 rounded-full grid place-items-center shrink-0 bg-white/20 border border-white/35">
                <Icon className="w-5 h-5" />
              </span>
              {text}
            </li>
          ))}
        </ul>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <a href={createGeneralInquiryUrl()} target="_blank" rel="noopener noreferrer" className="lux-btn lux-green flex-1 !px-3">
            <MessageCircle />
            <span>Chat with {BUSINESS_DETAILS.ownerName}</span>
          </a>
          <a href={`tel:+91${BUSINESS_DETAILS.whatsappPhone}`} className="lux-btn lux-clear !px-5">
            <Phone />
            <span>Call</span>
          </a>
        </div>
      </div>
    </div>
  </section>
);
