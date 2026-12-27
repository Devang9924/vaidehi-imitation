import type { VercelRequest, VercelResponse } from '@vercel/node';
import { randomInt } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const MAX_ITEMS = 20;
const MAX_QUANTITY = 50;
const MAX_TOTAL = 500000;

// Per server instance only. The lasting limit is the database trigger in supabase_security_upgrade.sql.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ORDERS_PER_WINDOW = 5;
const recentOrders = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (recentOrders.size > 5000) recentOrders.clear();
  const recent = (recentOrders.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  recentOrders.set(ip, recent);
  return recent.length > MAX_ORDERS_PER_WINDOW;
}

const text = (value: unknown, max: number): string =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

function isOtherSite(req: VercelRequest): boolean {
  const origin = req.headers.origin;
  if (!origin) return false;
  try {
    return new URL(origin).host !== req.headers.host;
  } catch {
    return true;
  }
}

/**
 * Cash on Delivery order. The browser sends only product ids and quantities that matter;
 * names, prices, stock and totals always come from the database.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const fail = (status: number, code: string, error: string) => res.status(status).json({ error, code });

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return fail(405, 'METHOD_NOT_ALLOWED', 'Method Not Allowed');
  }
  if (isOtherSite(req)) return fail(403, 'WRONG_ORIGIN', 'Orders can only be placed from the shop website.');

  let body: any;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    body = null;
  }
  if (!body || typeof body !== 'object') return fail(400, 'INVALID_REQUEST', 'Order details are missing.');

  const customer = {
    customer_name: text(body.customer_name, 80),
    customer_phone: text(body.customer_phone, 20).replace(/\D/g, ''),
    shipping_address: text(body.shipping_address, 400),
    city: text(body.city, 60),
    state: text(body.state, 60) || 'Gujarat',
    pincode: text(body.pincode, 10),
    notes: text(body.notes, 300),
  };
  if (customer.customer_name.length < 2) return fail(400, 'INVALID_NAME', 'Please enter your full name.');
  if (!/^[6-9]\d{9}$/.test(customer.customer_phone)) return fail(400, 'INVALID_PHONE', 'Please enter a valid 10-digit mobile number.');
  if (customer.shipping_address.length < 8) return fail(400, 'INVALID_ADDRESS', 'Please enter your full address.');
  if (!customer.city) return fail(400, 'INVALID_CITY', 'Please enter your city.');
  if (!/^[1-9]\d{5}$/.test(customer.pincode)) return fail(400, 'INVALID_PINCODE', 'Please enter a valid 6-digit PIN code.');

  const items: any[] = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) return fail(400, 'EMPTY_ORDER', 'Your order has no items.');
  if (items.length > MAX_ITEMS) return fail(400, 'TOO_MANY_ITEMS', `Please order up to ${MAX_ITEMS} designs at a time.`);
  for (const item of items) {
    const quantity = Number(item?.quantity);
    if (!text(item?.product_id, 60)) return fail(400, 'INVALID_PRODUCT_ID', 'A product in your order is not valid.');
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      return fail(400, 'INVALID_QUANTITY', `Quantity must be between 1 and ${MAX_QUANTITY}.`);
    }
  }

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (isRateLimited(ip)) {
    return fail(429, 'TOO_MANY_ORDERS', 'Too many orders in a short time. Please wait 10 minutes or message us on WhatsApp.');
  }

  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (!url || !key) return fail(503, 'DATABASE_CONFIG_MISSING', 'Orders are unavailable right now. Please order on WhatsApp.');

  try {
    const supabase = createClient(url, key, { auth: { persistSession: false } });

    const { data: settings, error: settingsError } = await supabase
      .from('store_settings')
      .select('order_mode, cod_enabled')
      .eq('id', 'default')
      .maybeSingle();
    if (settingsError) throw settingsError;
    if (settings?.order_mode !== 'online_checkout' || !settings.cod_enabled) {
      return fail(403, 'COD_DISABLED', 'Cash on Delivery is not available right now. Please order on WhatsApp.');
    }

    const ids = [...new Set(items.map((i) => text(i.product_id, 60)))];
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('id, code, name, selling_price, in_stock, images')
      .in('id', ids);
    if (productsError) throw productsError;
    const byId = new Map((products || []).map((p: any) => [p.id, p]));

    const orderItems = [];
    for (const item of items) {
      const product: any = byId.get(text(item.product_id, 60));
      const price = Math.round(Number(product?.selling_price));
      if (!product || !(price > 0)) return fail(400, 'UNVERIFIED_PRODUCT_PRICE', 'A product in your order is no longer in the shop.');
      if (product.in_stock === false) return fail(400, 'PRODUCT_OUT_OF_STOCK', `"${product.name}" is out of stock.`);

      const photos: string[] = Array.isArray(product.images) ? product.images : [];
      const quantity = Number(item.quantity);
      orderItems.push({
        product_id: product.id,
        product_name: product.name,
        product_code: product.code,
        product_image: photos.includes(item.product_image) ? item.product_image : photos[0] || '',
        quantity,
        unit_price: price,
        subtotal: price * quantity,
      });
    }

    const total = orderItems.reduce((sum, i) => sum + i.subtotal, 0);
    if (total > MAX_TOTAL) return fail(400, 'INVALID_AMOUNT_LIMIT', 'This order is too large for the website. Please message us on WhatsApp.');

    const order = {
      ...customer,
      order_number: `VI-${Date.now().toString(36).toUpperCase().slice(-5)}-${randomInt(1000, 10000)}`,
      items: orderItems,
      subtotal: total,
      shipping_fee: 0,
      total,
      payment_method: 'cod',
      payment_status: 'cod_pending',
      payment_env: 'cod',
      order_status: 'pending',
    };

    // No .select() here: visitors may not read orders, and asking for the row back would fail the insert
    const { error: insertError } = await supabase.from('orders').insert([order]);
    if (insertError) {
      if (insertError.message.includes('ORDER_LIMIT')) {
        return fail(429, 'TOO_MANY_ORDERS', 'Too many orders from this number. Please message us on WhatsApp.');
      }
      throw insertError;
    }

    return res.status(200).json({ success: true, order });
  } catch (err: any) {
    console.error('COD order failed:', err?.message);
    return fail(500, 'ORDER_NOT_SAVED', 'Your order was not saved. Please try again or order on WhatsApp.');
  }
}
