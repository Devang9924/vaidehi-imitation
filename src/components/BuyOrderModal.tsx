import React, { useState } from 'react';
import { X, MessageCircle } from 'lucide-react';
import type { Product, CustomerOrderForm } from '../types';
import { formatINR, createBuyOrderWhatsAppUrl } from '../lib/whatsapp';
import { BUSINESS_DETAILS } from '../data/business';
import { useSheet } from '../lib/useSheet';
import { leaveTo } from '../lib/backStack';
import { SmartImage } from './SmartImage';

interface BuyOrderModalProps {
  product: Product | null;
  selectedImageUrl?: string | null;
  selectedImageIndex?: number;
  onClose: () => void;
}

export const BuyOrderModal: React.FC<BuyOrderModalProps> = ({
  product,
  selectedImageUrl,
  selectedImageIndex = 0,
  onClose,
}) => {
  const [formData, setFormData] = useState<CustomerOrderForm>({
    name: '',
    phone: '',
    address: '',
    pincode: '',
    city: '',
    notes: '',
  });

  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const { isClosing, close, closeButtonRef } = useSheet(Boolean(product), onClose);

  if (!product) return null;

  const activeImageUrl = selectedImageUrl || (product.images && product.images[0]) || '/images/sample-necklace-1.webp';
  const activeImageIdx = selectedImageIndex ?? 0;

  const validate = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.name.trim() || formData.name.trim().length < 2) {
      newErrors.name = 'Please enter your full name (at least 2 characters)';
    }

    const cleanPhone = formData.phone.replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length !== 10) {
      newErrors.phone = 'Please enter a valid 10-digit mobile number';
    } else if (!/^[6-9]/.test(cleanPhone)) {
      newErrors.phone = 'Indian mobile numbers start with 6, 7, 8, or 9';
    }

    if (!formData.address.trim() || formData.address.trim().length < 8) {
      newErrors.address = 'Please provide your full delivery address with house/flat, street, and town';
    }

    const cleanPin = formData.pincode.replace(/\D/g, '');
    if (!cleanPin || cleanPin.length !== 6 || !/^[1-9][0-9]{5}$/.test(cleanPin)) {
      newErrors.pincode = 'Please enter a valid 6-digit Indian PIN code';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    // Generate direct WhatsApp chat URL with encoded text message to 919687599517
    const url = createBuyOrderWhatsAppUrl(product, formData, activeImageIdx);

    // Close the order modal immediately
    onClose();

    // Open WhatsApp directly with the prefilled order message
    if (typeof window !== 'undefined') {
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      if (isMobile) {
        leaveTo(url);
      } else {
        const opened = window.open(url, '_blank');
        if (!opened) {
          leaveTo(url);
        }
      }
    }
  };

  const field = (key: 'name' | 'phone' | 'address' | 'city' | 'pincode' | 'notes') => ({
    id: `order-${key}`,
    value: formData[key] ?? '',
    'aria-invalid': Boolean(errors[key]),
    'aria-describedby': errors[key] ? `order-${key}-error` : undefined,
    className: 'glass-input',
  });
  const setField = (key: keyof CustomerOrderForm, value: string) => setFormData({ ...formData, [key]: value });
  const labelClass = 'block text-[13px] font-semibold text-[#5B4632] mt-2.5 mb-1';
  const errorText = (key: string) =>
    errors[key] && (
      <p id={`order-${key}-error`} role="alert" className="text-[13px] text-[#a01c14] mt-1">
        {errors[key]}
      </p>
    );

  return (
    <div className={`sheet ${isClosing ? 'is-closing' : ''}`} role="dialog" aria-modal="true" aria-label="Your order">
      <div className="sheet-photo">
        <SmartImage src={activeImageUrl} size={1200} alt="" loading="eager" className="w-full h-full object-cover" />
      </div>
      <button ref={closeButtonRef} type="button" onClick={close} className="icon-btn glass-bar tap !absolute z-10 top-4 left-3.5 md:top-6 md:left-6 text-[#7A1830]" aria-label="Close order form">
        <X className="w-5 h-5" />
      </button>

      <div className="sheet-panel is-tall glass">
        <div className="sheet-grab" />
        <h2 className="font-heading font-semibold text-[34px] leading-[1.04] text-[#302218]">Your order</h2>

        <div className="glass-card !shadow-none flex items-center gap-3 my-3 rounded-[22px] p-2">
          <SmartImage src={activeImageUrl} size={160} alt="" className="w-[62px] h-[62px] rounded-2xl object-cover shrink-0" />
          <div className="min-w-0 text-sm text-[#5B4632]">
            <strong className="block truncate text-[15px] text-[#302218]">{product.name}</strong>
            {product.code.replace(/^(\s*code\s*:?-?\s*)+/i, '')} · {formatINR(product.selling_price)}
            {product.images && product.images.length > 1 && ` · Photo ${activeImageIdx + 1}`}
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="order-name" className={labelClass}>Full name</label>
          <input {...field('name')} type="text" autoComplete="name" maxLength={80} placeholder="Your name" onChange={(e) => setField('name', e.target.value)} />
          {errorText('name')}

          <label htmlFor="order-phone" className={labelClass}>Mobile number</label>
          <input {...field('phone')} type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder="10-digit number" onChange={(e) => setField('phone', e.target.value.replace(/\D/g, ''))} />
          {errorText('phone')}

          <label htmlFor="order-address" className={labelClass}>Full address</label>
          <input {...field('address')} type="text" autoComplete="street-address" maxLength={300} placeholder="House, street, landmark" onChange={(e) => setField('address', e.target.value)} />
          {errorText('address')}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="order-city" className={labelClass}>City</label>
              <input {...field('city')} type="text" autoComplete="address-level2" maxLength={60} placeholder="City or town" onChange={(e) => setField('city', e.target.value)} />
            </div>
            <div>
              <label htmlFor="order-pincode" className={labelClass}>PIN code</label>
              <input {...field('pincode')} type="text" inputMode="numeric" autoComplete="postal-code" maxLength={6} placeholder="6 digits" onChange={(e) => setField('pincode', e.target.value.replace(/\D/g, ''))} />
            </div>
          </div>
          {errorText('pincode')}

          <label htmlFor="order-notes" className={labelClass}>Note (optional)</label>
          <input {...field('notes')} type="text" maxLength={200} placeholder="Gift packing, size or colour" onChange={(e) => setField('notes', e.target.value)} />

          <button type="submit" className="lux-btn lux-green w-full mt-4">
            <MessageCircle />
            <span>Send order on WhatsApp</span>
          </button>
          <p className="mt-3 text-[13px] leading-relaxed text-center text-[#5B4632]">
            WhatsApp opens with your order written. Tap send, and {BUSINESS_DETAILS.ownerName} will confirm it. No payment is taken here.
          </p>
        </form>
      </div>
    </div>
  );
};
