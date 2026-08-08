import { useCallback, useState } from "react";
import { supabase } from "@/shared/lib/supabase/client";
import { logger } from "@/shared/lib/logger";
import { sendOrderStatusEmail } from "@/shared/lib/orderEmails";
import { canTransitionOrder } from "@/features/admin/lib/orderStatus";

export interface TransitionResult {
  success: boolean;
  error_message: string | null;
  tracking_number: string | null;
}

export interface BulkTransitionResult {
  order_id: string;
  success: boolean;
  error_message: string | null;
  tracking_number: string | null;
}

const EMAILABLE_STATUSES = new Set(["shipped", "delivered"]);

/**
 * Sends status emails for the given orders AFTER a successful transition.
 * Email failures are reported but never roll back the (already committed)
 * order update — the caller just surfaces a toast.
 */
export async function sendTransitionEmails(
  orderIds: string[],
  status: string,
  trackingByOrderId?: Record<string, string>,
): Promise<{ sent: number; failed: number }> {
  if (orderIds.length === 0 || !EMAILABLE_STATUSES.has(status)) {
    return { sent: 0, failed: 0 };
  }

  const results = await Promise.allSettled(
    orderIds.map((orderId) =>
      sendOrderStatusEmail(orderId, status, trackingByOrderId?.[orderId]),
    ),
  );

  const failed = results.filter(
    (result) =>
      result.status === "rejected" ||
      (result.status === "fulfilled" && !!result.value.error),
  ).length;

  return { sent: results.length - failed, failed };
}

export function useAdminOrderActions() {
  const [transitioningIds, setTransitioningIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [isBulkTransitioning, setIsBulkTransitioning] = useState(false);

  /**
   * Single-order canonical transition. The DB (admin_transition_order_status)
   * is authoritative for validation and inventory; the client-side check only
   * avoids an obvious no-op RPC call.
   */
  const transitionOrder = useCallback(
    async (
      orderId: string,
      newStatus: string,
      currentStatus: string,
      trackingNumber?: string,
    ): Promise<TransitionResult> => {
      if (!canTransitionOrder(currentStatus, newStatus)) {
        return {
          success: false,
          error_message: `Invalid status transition: ${currentStatus} -> ${newStatus}`,
          tracking_number: null,
        };
      }

      setTransitioningIds((prev) => {
        const next = new Set(prev);
        next.add(orderId);
        return next;
      });

      try {
        const { data, error } = await supabase.rpc(
          "admin_transition_order_status",
          {
            p_order_id: orderId,
            p_new_status: newStatus,
            ...(trackingNumber ? { p_tracking_number: trackingNumber } : {}),
          },
        );

        if (error) {
          logger.error("admin_transition_order_status failed", error, {
            orderId,
            newStatus,
            rpc: "admin_transition_order_status",
          });
          return {
            success: false,
            error_message: error.message,
            tracking_number: null,
          };
        }

        const result = data?.[0];
        if (!result || !result.success) {
          return {
            success: false,
            error_message: result?.error_message ?? "Transition failed",
            tracking_number: result?.tracking_number ?? null,
          };
        }

        return {
          success: true,
          error_message: null,
          tracking_number: result.tracking_number ?? null,
        };
      } catch (err) {
        logger.error("admin_transition_order_status threw", err, {
          orderId,
          newStatus,
          rpc: "admin_transition_order_status",
        });
        return {
          success: false,
          error_message:
            err instanceof Error ? err.message : "Unknown error",
          tracking_number: null,
        };
      } finally {
        setTransitioningIds((prev) => {
          const next = new Set(prev);
          next.delete(orderId);
          return next;
        });
      }
    },
    [],
  );

  /**
   * Bulk canonical transition. Returns per-order results from the DB; each
   * order's failure is isolated server-side, so partial batches are expected
   * and surfaced to the caller.
   */
  const bulkTransition = useCallback(
    async (
      orderIds: string[],
      newStatus: string,
    ): Promise<BulkTransitionResult[]> => {
      if (orderIds.length === 0) return [];

      setIsBulkTransitioning(true);

      try {
        const { data, error } = await supabase.rpc(
          "admin_bulk_transition_orders",
          {
            p_order_ids: orderIds,
            p_new_status: newStatus,
          },
        );

        if (error) {
          logger.error("admin_bulk_transition_orders failed", error, {
            newStatus,
            orderCount: orderIds.length,
            rpc: "admin_bulk_transition_orders",
          });
          throw error;
        }

        return (data ?? []) as BulkTransitionResult[];
      } catch (err) {
        logger.error("admin_bulk_transition_orders threw", err, {
          newStatus,
          orderCount: orderIds.length,
          rpc: "admin_bulk_transition_orders",
        });
        throw err;
      } finally {
        setIsBulkTransitioning(false);
      }
    },
    [],
  );

  return {
    transitioningIds,
    isBulkTransitioning,
    transitionOrder,
    bulkTransition,
  };
}
