import { supabase, isSupabaseConfigured } from './supabase';
import type { Order, OrderItem, OrderStatus, PaymentStatus, PaymentEnvironment } from '../types';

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
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(updated));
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

/**
 * Fetch all customer orders for Admin dashboard review.
 * Returns Supabase orders when available, and includes local offline backups.
 */
export const fetchAllOrdersForAdmin = async (): Promise<{ orders: Order[]; error: string | null }> => {
  const localOrders = getLocalOrders();

  if (!isSupabaseConfigured() || !supabase) {
    return { orders: localOrders, error: null };
  }

  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      const isMissingTable = error.code === 'PGRST205' || error.message.includes('schema cache');
      const errNote = isMissingTable
        ? "Could not find the table 'public.orders' in the schema cache. Please execute the SQL migration in Supabase SQL Editor. Showing local offline orders."
        : error.message;

      return { orders: localOrders, error: errNote };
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

    // Merge any missing local orders that haven't been pushed to Supabase yet
    const dbOrderNumbers = new Set(dbOrders.map((o) => o.order_number));
    const missingLocal = localOrders.filter((l) => !dbOrderNumbers.has(l.order_number));

    return { orders: [...dbOrders, ...missingLocal], error: null };
  } catch (err: any) {
    return { orders: localOrders, error: err.message || null };
  }
};

/**
 * Update order fulfillment status (Admin).
 * Updates local storage immediately and syncs with Supabase database.
 * Dual-lookup: uses UUID if valid, or order_number to prevent UUID cast failures.
 */
export const updateOrderStatus = async (
  orderIdOrNumber: string,
  newStatus: OrderStatus
): Promise<{ error: string | null }> => {
  const local = getLocalOrders();
  const target = local.find((o) => o.id === orderIdOrNumber || o.order_number === orderIdOrNumber);

  // Update local storage first
  try {
    const updated = local.map((o) => {
      if (o.id === orderIdOrNumber || o.order_number === orderIdOrNumber) {
        return { ...o, order_status: newStatus, updated_at: new Date().toISOString() };
      }
      return o;
    });
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }

  if (!isSupabaseConfigured() || !supabase) return { error: null };

  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderIdOrNumber);
    const lookupField = isUuid ? 'id' : 'order_number';
    const lookupValue = isUuid ? orderIdOrNumber : (target?.order_number || orderIdOrNumber);

    const { data, error } = await supabase
      .from('orders')
      .update({ order_status: newStatus, updated_at: new Date().toISOString() })
      .eq(lookupField, lookupValue)
      .select('id, order_number, order_status');

    if (error) {
      if (error.code === 'PGRST205' || error.message?.includes('schema cache')) {
        return {
          error: "Could not find the table 'public.orders' in the schema cache. Please execute the SQL migration in Supabase SQL Editor. (Local order status updated).",
        };
      }
      return { error: error.message };
    }

    // If 0 rows were updated remotely (order was created while orders table was missing)
    if (!data || data.length === 0) {
      if (target) {
        // Automatically sync the unpersisted local order to Supabase
        const { error: insertErr } = await supabase.from('orders').insert([{
          order_number: target.order_number,
          customer_name: target.customer_name,
          customer_phone: target.customer_phone,
          shipping_address: target.shipping_address,
          city: target.city,
          state: target.state,
          pincode: target.pincode,
          notes: target.notes || '',
          items: target.items,
          subtotal: target.subtotal,
          shipping_fee: target.shipping_fee,
          total: target.total,
          payment_method: target.payment_method,
          payment_status: target.payment_status,
          payment_env: target.payment_env || 'unknown',
          order_status: newStatus,
          razorpay_order_id: target.razorpay_order_id || null,
          razorpay_payment_id: target.razorpay_payment_id || null,
        }]);

        if (insertErr && insertErr.code !== 'PGRST205') {
          console.warn('Could not sync local order to Supabase:', insertErr.message);
        }
      }
    }

    return { error: null };
  } catch (err: any) {
    return { error: err.message || 'Failed to update order status in database.' };
  }
};

/**
 * Update payment status (Admin)
 */
export const updatePaymentStatus = async (
  orderIdOrNumber: string,
  newPaymentStatus: PaymentStatus
): Promise<{ error: string | null }> => {
  const local = getLocalOrders();
  const target = local.find((o) => o.id === orderIdOrNumber || o.order_number === orderIdOrNumber);

  try {
    const updated = local.map((o) => {
      if (o.id === orderIdOrNumber || o.order_number === orderIdOrNumber) {
        return { ...o, payment_status: newPaymentStatus, updated_at: new Date().toISOString() };
      }
      return o;
    });
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }

  if (!isSupabaseConfigured() || !supabase) return { error: null };

  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderIdOrNumber);
    const lookupField = isUuid ? 'id' : 'order_number';
    const lookupValue = isUuid ? orderIdOrNumber : (target?.order_number || orderIdOrNumber);

    const { error } = await supabase
      .from('orders')
      .update({ payment_status: newPaymentStatus, updated_at: new Date().toISOString() })
      .eq(lookupField, lookupValue);

    if (error) {
      if (error.code === 'PGRST205' || error.message?.includes('schema cache')) {
        return {
          error: "Could not find the table 'public.orders' in the schema cache. Please execute the SQL migration in Supabase SQL Editor.",
        };
      }
      return { error: error.message };
    }

    return { error: null };
  } catch (err: any) {
    return { error: err.message };
  }
};
