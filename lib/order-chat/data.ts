import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../src/shared/lib/supabase/types';

export type OrderChatClient = SupabaseClient<Database>;
export type OrderChatMessage = Database['public']['Tables']['order_chat_messages']['Row'];

export async function getOrderMessages(client: OrderChatClient, orderId: string) {
  const { data, error } = await client
    .from('order_chat_messages')
    .select('*')
    .eq('order_id', orderId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function markOrderMessagesRead(client: OrderChatClient, orderId: string, userId: string) {
  const { error } = await client
    .from('order_chat_messages')
    .update({ is_read: true })
    .eq('order_id', orderId)
    .neq('sender_id', userId)
    .eq('is_read', false);
  if (error) throw error;
}

export async function markOrderMessageRead(client: OrderChatClient, messageId: string) {
  const { error } = await client
    .from('order_chat_messages')
    .update({ is_read: true })
    .eq('id', messageId);
  if (error) throw error;
}

export async function sendOrderMessage(client: OrderChatClient, orderId: string, senderId: string, content: string) {
  const message = content.trim();
  if (!message || message.length > 2000) throw new Error('Message must be between 1 and 2,000 characters.');
  const { data, error } = await client
    .from('order_chat_messages')
    .insert({ order_id: orderId, sender_id: senderId, content: message })
    .select()
    .single();
  if (error) throw error;
  return data;
}
