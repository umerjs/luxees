"use client";

import type { ReturnOrder } from "./server";

export type {
  ReturnOrder,
  ReturnOrderItem,
  ReturnRequestInput,
} from "./server";

export interface ReturnRequestResult {
  id: string;
  order_id: string;
  user_id: string;
  reason: string;
  status: string;
  admin_notes: string | null;
  created_at: string | null;
  updated_at: string | null;
}

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error || "Request failed";
  } catch {
    return "Request failed";
  }
}

export async function findReturnOrder(
  orderNumber: string,
  email: string,
): Promise<ReturnOrder | null> {
  const response = await fetch("/api/returns/lookup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderNumber, email }),
  });

  if (response.status === 404) return null;
  if (!response.ok) throw new Error(await readError(response));

  const body = (await response.json()) as { order: ReturnOrder | null };
  return body.order ?? null;
}

export async function submitReturnRequest(
  input: ReturnInputPayload,
): Promise<ReturnRequestResult> {
  const response = await fetch("/api/returns", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) throw new Error(await readError(response));

  return (await response.json()) as ReturnRequestResult;
}

interface ReturnInputPayload {
  orderNumber: string;
  email: string;
  reason: string;
  description?: string;
  items: Array<{ order_item_id: string; quantity: number }>;
}
