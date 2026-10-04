import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "../supabase/server";
import type { Database } from "@/shared/lib/supabase/types";
import type { OrderStatusTransitionResult, BulkOrderTransitionResult } from "./types";
import { OrderError } from "./types";

export type OrderMutationClient = SupabaseClient<Database>;

/**
 * Admin: Transition single order status via RPC.
 * The RPC enforces:
 * - Staff authorization check (is_employee)
 * - Valid status value
 * - Valid state transition rules
 * - Inventory operations (ship/cancel)
 * - Tracking number generation
 */
export async function transitionOrderStatus(
  client: OrderMutationClient,
  orderId: string,
  newStatus: string,
  trackingNumber?: string,
): Promise<OrderStatusTransitionResult> {
  const { data, error } = await client.rpc(
    "admin_transition_order_status",
    {
      p_order_id: orderId,
      p_new_status: newStatus,
      ...(trackingNumber ? { p_tracking_number: trackingNumber } : {}),
    },
  );

  if (error) {
    // RPC error could indicate auth failure (not staff), invalid input, or DB issue
    if (error.message?.includes("Forbidden")) {
      throw new OrderError(
        "UNAUTHORIZED",
        "You do not have permission to update order status.",
      );
    }
    throw new OrderError(
      "DATABASE_ERROR",
      error.message || "Failed to transition order status.",
    );
  }

  if (!data || data.length === 0) {
    throw new OrderError(
      "DATABASE_ERROR",
      "Order status transition returned unexpected result.",
    );
  }

  const result = data[0];
  return {
    success: result.success,
    errorMessage: result.error_message,
    trackingNumber: result.tracking_number,
    transitioned: result.transitioned,
  };
}

/**
 * Admin: Transition multiple orders in one call.
 * Each order is processed independently so one failure does not abort others.
 */
export async function bulkTransitionOrderStatus(
  client: OrderMutationClient,
  orderIds: string[],
  newStatus: string,
  trackingNumber?: string,
): Promise<BulkOrderTransitionResult[]> {
  if (!orderIds || orderIds.length === 0) {
    return [];
  }

  const { data, error } = await client.rpc(
    "admin_bulk_transition_orders",
    {
      p_order_ids: orderIds,
      p_new_status: newStatus,
      ...(trackingNumber ? { p_tracking_number: trackingNumber } : {}),
    },
  );

  if (error) {
    if (error.message?.includes("Forbidden")) {
      throw new OrderError(
        "UNAUTHORIZED",
        "You do not have permission to update order statuses.",
      );
    }
    throw new OrderError(
      "DATABASE_ERROR",
      error.message || "Failed to transition order statuses.",
    );
  }

  return (data || []).map((row: any) => ({
    orderId: row.order_id,
    success: row.success,
    errorMessage: row.error_message,
    trackingNumber: row.tracking_number,
  }));
}

/**
 * Server action: Transition order status as admin/staff.
 */
export async function transitionOrderStatusAsAdmin(
  orderId: string,
  newStatus: string,
  trackingNumber?: string,
): Promise<OrderStatusTransitionResult> {
  const client = await createServerClient();
  return transitionOrderStatus(client, orderId, newStatus, trackingNumber);
}

/**
 * Server action: Bulk transition order statuses as admin/staff.
 */
export async function bulkTransitionOrderStatusAsAdmin(
  orderIds: string[],
  newStatus: string,
  trackingNumber?: string,
): Promise<BulkOrderTransitionResult[]> {
  const client = await createServerClient();
  return bulkTransitionOrderStatus(client, orderIds, newStatus, trackingNumber);
}

