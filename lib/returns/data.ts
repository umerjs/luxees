import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../src/shared/lib/supabase/types';

export type ReturnsClient = SupabaseClient<Database>;
export type ReturnRequest = Database['public']['Tables']['return_requests']['Row'];
export type ReturnItemInsert = Database['public']['Tables']['return_items']['Insert'];

export interface ReturnRequestInput {
  orderNumber: string;
  email: string;
  reason: string;
  description?: string;
  items: Array<{ order_item_id: string; quantity: number }>;
}

export async function findReturnOrder(client: ReturnsClient, orderNumber: string, email: string) {
  const { data, error } = await client.rpc('track_order_by_credentials', {
    p_order_number: orderNumber.trim(),
    p_email: email.trim().toLowerCase(),
  });
  if (error) throw error;
  return data?.[0] ?? null;
}

export async function submitReturnRequest(client: ReturnsClient, input: ReturnRequestInput) {
  const { data: order, error: orderError } = await client
    .from('orders')
    .select('id, user_id')
    .eq('order_number', input.orderNumber.trim())
    .single();
  if (orderError || !order) throw orderError ?? new Error('Order not found');

  const { data: request, error: requestError } = await client
    .from('return_requests')
    .insert({
      order_id: order.id,
      user_id: order.user_id,
      reason: input.reason.trim(),
      admin_notes: input.description?.trim() || null,
      status: 'pending',
    })
    .select()
    .single();
  if (requestError || !request) throw requestError ?? new Error('Unable to create return request');

  const items: ReturnItemInsert[] = input.items.map((item) => ({
    return_request_id: request.id,
    order_item_id: item.order_item_id,
    quantity: item.quantity,
  }));
  const { error: itemsError } = await client.from('return_items').insert(items);
  if (itemsError) throw itemsError;
  return request;
}

export async function getCustomerReturns(client: ReturnsClient, userId: string) {
  const { data, error } = await client
    .from('return_requests')
    .select('*, return_items(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}
