import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/shared/lib/supabase/types';

export type DatabaseClient = SupabaseClient<Database>;

export interface ReservationResult {
  success: boolean;
  message: string;
}

export interface OrderStockResult {
  success: boolean;
  errorMessage: string | null;
}

/**
 * Reserve product stock during checkout
 * Atomic operation: only succeeds if stock is available
 * Server-only
 */
export async function reserveProductStock(
  client: DatabaseClient,
  productId: string,
  quantity: number,
): Promise<ReservationResult> {
  if (quantity <= 0) {
    return { success: false, message: 'Invalid quantity' };
  }

  try {
    const { data, error } = await client.rpc('reserve_product_stock_safe', {
      p_product_id: productId,
      p_quantity: quantity,
    });

    if (error) throw error;

    if (!data) {
      return { success: false, message: 'Insufficient stock' };
    }

    return { success: true, message: 'Stock reserved' };
  } catch (err) {
    return { success: false, message: 'Reservation failed' };
  }
}

/**
 * Reserve variant stock during checkout
 * Atomic operation: only succeeds if stock is available
 * Server-only
 */
export async function reserveVariantStock(
  client: DatabaseClient,
  variantId: string,
  quantity: number,
): Promise<ReservationResult> {
  if (quantity <= 0) {
    return { success: false, message: 'Invalid quantity' };
  }

  try {
    const { data, error } = await client.rpc('reserve_variant_stock_safe', {
      p_variant_id: variantId,
      p_quantity: quantity,
    });

    if (error) throw error;

    if (!data) {
      return { success: false, message: 'Insufficient stock' };
    }

    return { success: true, message: 'Stock reserved' };
  } catch (err) {
    return { success: false, message: 'Reservation failed' };
  }
}

/**
 * Ship an order: deduct physical stock and release reservations
 * Server-only; admin/employee operation
 */
export async function shipOrder(
  client: DatabaseClient,
  orderId: string,
): Promise<OrderStockResult> {
  try {
    const { data, error } = await client.rpc('ship_order_stock', {
      p_order_id: orderId,
    });

    if (error) throw error;

    if (!data || data.length === 0) {
      return { success: false, errorMessage: 'Order not found' };
    }

    const result = data[0];

    if (!result.success) {
      return { success: false, errorMessage: result.error_message ?? 'Unknown error' };
    }

    return { success: true, errorMessage: null };
  } catch (err) {
    return { success: false, errorMessage: 'Ship operation failed' };
  }
}

/**
 * Cancel or refund an order: release reservations or restore stock
 * Handles both new (reserved) and old (deducted) order models
 * Server-only; admin/employee operation
 */
export async function cancelOrder(
  client: DatabaseClient,
  orderId: string,
): Promise<OrderStockResult> {
  try {
    const { data, error } = await client.rpc('cancel_order_stock', {
      p_order_id: orderId,
    });

    if (error) throw error;

    if (!data || data.length === 0) {
      return { success: false, errorMessage: 'Order not found' };
    }

    const result = data[0];

    if (!result.success) {
      return { success: false, errorMessage: result.error_message ?? 'Unknown error' };
    }

    return { success: true, errorMessage: null };
  } catch (err) {
    return { success: false, errorMessage: 'Cancel operation failed' };
  }
}

