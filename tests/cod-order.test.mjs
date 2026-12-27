import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { SupabaseClient } from '@supabase/supabase-js';
import handler from '../api/create-cod-order.ts';

const PRODUCT = { id: 'p1', code: 'D-1', name: 'Kundan necklace', selling_price: 1450, in_stock: true, images: ['a.webp', 'b.webp'] };
const originalFrom = SupabaseClient.prototype.from;
const originalEnv = { ...process.env };
let settings, product, insertError, inserted, ipCounter = 0;

const validBody = (extra = {}) => ({
  customer_name: 'Test Buyer', customer_phone: '9876543210', shipping_address: '12 Test Street, Dhasa',
  city: 'Dhasa', state: 'Gujarat', pincode: '364740', notes: '',
  items: [{ product_id: 'p1', product_image: 'b.webp', quantity: 2, unit_price: 1, subtotal: 2 }], ...extra,
});

async function call(body, { method = 'POST', headers = {} } = {}) {
  const out = { status: 200, data: null };
  const res = {
    setHeader: () => res,
    status: (code) => ((out.status = code), res),
    json: (data) => ((out.data = data), res),
  };
  await handler({ method, body, headers: { host: 'shop.test', 'x-forwarded-for': `10.0.0.${++ipCounter}`, ...headers } }, res);
  return out;
}

describe('Cash on Delivery order endpoint', () => {
  beforeEach(() => {
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-key';
    settings = { order_mode: 'online_checkout', cod_enabled: true };
    product = { ...PRODUCT };
    insertError = null;
    inserted = null;
    SupabaseClient.prototype.from = (table) => {
      if (table === 'store_settings') return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: settings, error: null }) }) }) };
      if (table === 'products') return { select: () => ({ in: async (_c, ids) => ({ data: ids.includes(product.id) ? [product] : [], error: null }) }) };
      return { insert: async (rows) => { inserted = rows[0]; return { error: insertError }; } };
    };
  });
  afterEach(() => {
    SupabaseClient.prototype.from = originalFrom;
    process.env = { ...originalEnv };
  });

  it('uses the database price and ignores the price sent by the browser', async () => {
    const { status, data } = await call(validBody({ total: 2 }));
    assert.equal(status, 200);
    assert.equal(inserted.total, 2900);
    assert.equal(inserted.items[0].unit_price, 1450);
    assert.equal(inserted.items[0].product_image, 'b.webp');
    assert.equal(inserted.payment_status, 'cod_pending');
    assert.equal(data.order.order_number, inserted.order_number);
  });

  it('reports a failure when the order is not saved', async () => {
    insertError = { message: 'permission denied' };
    const { status, data } = await call(validBody());
    assert.equal(status, 500);
    assert.equal(data.code, 'ORDER_NOT_SAVED');
    assert.equal(data.order, undefined);
  });

  it('does not keep a picture address that is not one of the product photos', async () => {
    await call(validBody({ items: [{ product_id: 'p1', product_image: 'https://evil.test/x.png', quantity: 1 }] }));
    assert.equal(inserted.items[0].product_image, 'a.webp');
  });

  it('refuses when Cash on Delivery is off, stock is out, or the product is unknown', async () => {
    settings.cod_enabled = false;
    assert.equal((await call(validBody())).data.code, 'COD_DISABLED');
    settings = { order_mode: 'whatsapp', cod_enabled: true };
    assert.equal((await call(validBody())).data.code, 'COD_DISABLED');
    settings = { order_mode: 'online_checkout', cod_enabled: true };
    product.in_stock = false;
    assert.equal((await call(validBody())).data.code, 'PRODUCT_OUT_OF_STOCK');
    assert.equal((await call(validBody({ items: [{ product_id: 'nope', quantity: 1 }] }))).data.code, 'UNVERIFIED_PRODUCT_PRICE');
    assert.equal(inserted, null);
  });

  it('refuses bad details, bad quantities, other websites and GET', async () => {
    assert.equal((await call(validBody({ customer_phone: '123' }))).status, 400);
    assert.equal((await call(validBody({ pincode: '000000' }))).status, 400);
    for (const quantity of [0, -1, 1.5, 51, 'x']) {
      assert.equal((await call(validBody({ items: [{ product_id: 'p1', quantity }] }))).data.code, 'INVALID_QUANTITY');
    }
    assert.equal((await call(null)).status, 400);
    assert.equal((await call('{bad json')).status, 400);
    assert.equal((await call(validBody(), { headers: { origin: 'https://evil.test' } })).status, 403);
    assert.equal((await call(validBody(), { headers: { origin: 'https://shop.test' } })).status, 200);
    assert.equal((await call(validBody(), { method: 'GET' })).status, 405);
  });

  it('limits repeated orders from one connection', async () => {
    const headers = { 'x-forwarded-for': '10.9.9.9' };
    for (let i = 0; i < 5; i++) assert.equal((await call(validBody(), { headers })).status, 200);
    assert.equal((await call(validBody(), { headers })).status, 429);
  });
});
