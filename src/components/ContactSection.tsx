import React from 'react';
import { Clock, MapPin, Navigation, Phone } from 'lucide-react';
import { BUSINESS_DETAILS } from '../data/business';

const { address, formattedPhone, mapUrl, whatsappPhone } = BUSINESS_DETAILS;

const ROWS = [
  { icon: MapPin, title: 'Address', lines: [`${address.line1}, ${address.landmark}`, `${address.area}, ${address.taluka}`, `${address.district}, ${address.state} ${address.pincode}`] },
  { icon: Clock, title: 'Open 7 days', lines: ['Mon to Sat 9:30 AM – 8:30 PM', 'Sunday 10:00 AM – 7:00 PM'] },
  { icon: Phone, title: 'Phone and WhatsApp', lines: [formattedPhone] },
];

export const ContactSection: React.FC = () => (
  <section id="contact-section" className="field-light py-14 sm:py-20 reveal-on-scroll">
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
      <div className="stagger-heading">
        <h2 className="heading-title lux-title">Visit our showroom</h2>
      </div>
      <div className="glass rounded-[32px] px-5 py-5 sm:p-8 mt-5">
        <div className="grid lg:grid-cols-3 lg:gap-8 stagger-container">
          {ROWS.map(({ icon: Icon, title, lines }) => (
            <div key={title} className="stagger-card flex gap-3.5 py-3.5 border-b border-[#5B4632]/15 lg:border-0 text-[14.5px] text-[#5B4632]">
              <Icon className="w-5 h-5 mt-0.5 shrink-0 text-[#7A1830]" />
              <div>
                <h3 className="font-semibold text-[#302218]">{title}</h3>
                {lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-2.5 mt-5 max-w-lg">
          <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="lux-btn lux-wine flex-1 !px-3">
            <Navigation />
            <span>Directions</span>
          </a>
          <a href={`tel:+91${whatsappPhone}`} className="lux-btn lux-line flex-1 !px-3">
            <Phone />
            <span>Call shop</span>
          </a>
        </div>
      </div>
    </div>
  </section>
);
