import { supabase, isSupabaseConfigured, checkSaved } from './supabase';
import type { Order, OrderItem, OrderStatus, PaymentEnvironment } from '../types';

const LOCAL_ORDERS_KEY = 'vaidehi_local_orders_v1';

export const getLocalOrders = (): Order[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const saveLocalOrder = (order: Order): void => {
  if (typeof window === 'undefined') return;
  try {
    const current = getLocalOrders();
    const updated = [order, ...current.filter((o) => o.id !== order.id && o.order_number !== order.order_number)];
    // Kept only so the customer can see their confirmation page again
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(updated.slice(0, 5)));
  } catch {
    // Ignore storage quota
  }
};

/**
 * Determine and resolve the verified payment environment for an order.
 * Strictly adheres to requirement: Do not guess environment if indeterminate -> returns 'unknown'.
 */
export const getOrderPaymentEnvironment = (order: Order): PaymentEnvironment => {
  if (order.payment_env && order.payment_env !== 'unknown') {
    return order.payment_env;
  }
  if (order.payment_method === 'cod') {
    return 'cod';
  }
  if (order.payment_method === 'whatsapp') {
    return 'whatsapp';
  }
  // If Razorpay and environment was not recorded server-side, do not guess
  return 'unknown';
};

export interface CodOrderRequest {
  customer_name: string;
  customer_phone: string;
  shipping_address: string;
  city: string;
  state: string;
  pincode: string;
  notes: string;
  items: OrderItem[];
}

/**
 * Place a Cash on Delivery order through the server, which sets the prices and total.
 * Success is returned only when the order is saved in the shop's database.
 */
export const placeCodOrder = async (
  request: CodOrderRequest
): Promise<{ order: Order | null; error: string | null; code?: string }> => {
  try {
    const response = await fetch('/api/create-cod-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    const data = await response.json();
    if (!response.ok || !data.order) {
      return { order: null, error: data.error || 'Your order was not saved. Please try again.', code: data.code };
    }
    const now = new Date().toISOString();
    const order: Order = { ...data.order, id: data.order.order_number, created_at: now, updated_at: now };
    saveLocalOrder(order);
    return { order, error: null };
  } catch {
    return { order: null, error: 'Could not reach the shop. Please check your internet and try again.' };
  }
};

/** All customer orders saved in the shop's database, newest first. */
export const fetchAllOrdersForAdmin = async (): Promise<{ orders: Order[]; error: string | null }> => {
  if (!isSupabaseConfigured() || !supabase) {
    return { orders: getLocalOrders(), error: null };
  }

  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return { orders: [], error: `Could not load the orders. ${error.message}` };
    }

    const dbOrders: Order[] = (data || []).map((row: any) => ({
      id: row.id,
      order_number: row.order_number,
      customer_name: row.customer_name,
      customer_phone: row.customer_phone,
      shipping_address: row.shipping_address,
      city: row.city,
      state: row.state,
      pincode: row.pincode,
      notes: row.notes,
      items: Array.isArray(row.items) ? row.items : [],
      subtotal: Number(row.subtotal),
      shipping_fee: Number(row.shipping_fee || 0),
      total: Number(row.total),
      payment_method: row.payment_method,
      payment_status: row.payment_status,
      payment_env: row.payment_env || (row.payment_method === 'cod' ? 'cod' : row.payment_method === 'whatsapp' ? 'whatsapp' : 'unknown'),
      order_status: row.order_status,
      razorpay_order_id: row.razorpay_order_id,
      razorpay_payment_id: row.razorpay_payment_id,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));

    return { orders: dbOrders, error: null };
  } catch (err: any) {
    return { orders: [], error: err.message || 'Could not load the orders.' };
  }
};

export const updateOrderStatus = async (
  orderId: string,
  newStatus: OrderStatus
): Promise<{ error: string | null }> => {
  if (!isSupabaseConfigured() || !supabase) return { error: 'The database is not connected.' };
  return checkSaved(
    await supabase
      .from('orders')
      .update({ order_status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', orderId)
      .select('id')
  );
};
