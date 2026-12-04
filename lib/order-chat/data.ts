"use client";

import type { OrderChatMessageRow } from "./server";

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error || "Request failed";
  } catch {
    return "Request failed";
  }
}

export async function getOrderMessages(
  orderId: string,
): Promise<OrderChatMessageRow[]> {
  const response = await fetch(`/api/orders/${orderId}/messages`, {
    cache: "no-store",
  });
  if (!response.ok) throw new Error(await readError(response));
  const body = (await response.json()) as { messages: OrderChatMessageRow[] };
  return body.messages ?? [];
}

export async function markOrderMessagesRead(orderId: string): Promise<void> {
  const response = await fetch(`/api/orders/${orderId}/messages`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ markAllRead: true }),
  });
  if (!response.ok) throw new Error(await readError(response));
}

export async function markOrderMessageRead(messageId: string): Promise<void> {
  const response = await fetch("/api/messages/read", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messageId }),
  });
  if (!response.ok) throw new Error(await readError(response));
}

export async function sendOrderMessage(
  orderId: string,
  content: string,
): Promise<OrderChatMessageRow> {
  const response = await fetch(`/api/orders/${orderId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  });
  if (!response.ok) throw new Error(await readError(response));
  const body = (await response.json()) as { message: OrderChatMessageRow };
  return body.message;
}
