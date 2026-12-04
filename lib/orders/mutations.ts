import { randomUUID } from "node:crypto";
import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../prisma";
import { createClient as createServerClient } from "../supabase/server";
import {
  cancelOrderInTransaction,
  InventoryTransactionError,
  shipOrderInTransaction,
} from "../inventory/mutations";
import type {
  BulkOrderTransitionResult,
  OrderStatusTransitionResult,
} from "./types";
import { OrderError } from "./types";

const VALID_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

type ValidStatus = (typeof VALID_STATUSES)[number];

const STAFF_ROLES = [
  "admin",
  "employee",
  "delivery",
  "warehouse",
  "support",
  "product_manager",
  "content_creator",
] as const;

const ALLOWED_TRANSITIONS: Record<string, readonly ValidStatus[]> = {
  pending: ["processing", "shipped", "cancelled"],
  paid: ["processing", "shipped", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["out_for_delivery", "delivered", "cancelled"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
  refunded: [],
};

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

async function requireStaffUserId(): Promise<string> {
  const client = await createServerClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();

  if (error) {
    throw new OrderError(
      "DATABASE_ERROR",
      error.message || "Unable to verify your session.",
    );
  }
  if (!user) {
    throw new OrderError(
      "UNAUTHENTICATED",
      "You must be signed in to update order statuses.",
    );
  }

  const role = await prisma.userRole.findFirst({
    where: {
      userId: user.id,
      active: true,
      role: { in: [...STAFF_ROLES] },
    },
    select: { id: true },
  });

  if (!role) {
    throw new OrderError(
      "UNAUTHORIZED",
      "You do not have permission to update order statuses.",
    );
  }

  return user.id;
}

async function generateTrackingNumber(
  tx: Prisma.TransactionClient,
): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const suffix = randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
    const code = `LUX-TR-${suffix}`;
    const existing = await tx.order.findFirst({
      where: { trackingNumber: code },
      select: { id: true },
    });
    if (!existing) return code;
  }

  throw new OrderError(
    "DATABASE_ERROR",
    "Unable to generate a unique tracking number.",
  );
}

interface TransitionContext {
  status: string;
  trackingNumber: string | null;
}

async function lockOrder(
  tx: Prisma.TransactionClient,
  orderId: string,
): Promise<TransitionContext | null> {
  const rows = await tx.$queryRaw<
    Array<{ status: string; tracking_number: string | null }>
  >`SELECT status, tracking_number
      FROM orders
     WHERE id = ${orderId}::uuid
       FOR UPDATE`;

  if (!rows.length) return null;

  return {
    status: rows[0].status,
    trackingNumber: rows[0].tracking_number,
  };
}

/**
 * Admin: transition a single order status.
 * Enforces staff authorization, valid statuses, the canonical transition
 * matrix and the inventory side effects for shipped/cancelled orders.
 */
export async function transitionOrderStatus(
  orderId: string,
  newStatus: string,
  trackingNumber?: string,
): Promise<OrderStatusTransitionResult> {
  await requireStaffUserId();

  if (!isUuid(orderId)) {
    return {
      success: false,
      errorMessage: "Order not found",
      trackingNumber: null,
      transitioned: false,
    };
  }

  if (!VALID_STATUSES.includes(newStatus as ValidStatus)) {
    return {
      success: false,
      errorMessage: `Invalid status: ${newStatus}`,
      trackingNumber: null,
      transitioned: false,
    };
  }

  const targetStatus = newStatus as ValidStatus;

  try {
    return await prisma.$transaction(async (tx) => {
      const current = await lockOrder(tx, orderId);

      if (!current) {
        return {
          success: false,
          errorMessage: "Order not found",
          trackingNumber: null,
          transitioned: false,
        };
      }

      if (current.status === targetStatus) {
        return {
          success: false,
          errorMessage: `Order is already ${current.status}`,
          trackingNumber: current.trackingNumber,
          transitioned: false,
        };
      }

      const allowed = ALLOWED_TRANSITIONS[current.status] ?? [];
      if (!allowed.includes(targetStatus)) {
        return {
          success: false,
          errorMessage: `Invalid status transition: ${current.status} -> ${targetStatus}`,
          trackingNumber: current.trackingNumber,
          transitioned: false,
        };
      }

      let finalTracking = current.trackingNumber;

      if (targetStatus === "shipped") {
        await shipOrderInTransaction(tx, orderId);

        const explicit = trackingNumber?.trim();
        if (explicit) {
          finalTracking = explicit;
        } else if (!current.trackingNumber?.trim()) {
          finalTracking = await generateTrackingNumber(tx);
        }

        await tx.order.update({
          where: { id: orderId },
          data: {
            status: "shipped",
            shippedAt: new Date(),
            trackingNumber:
              current.trackingNumber ?? finalTracking ?? undefined,
          },
        });
      } else if (targetStatus === "cancelled") {
        await cancelOrderInTransaction(tx, orderId);
        await tx.order.update({
          where: { id: orderId },
          data: { status: "cancelled" },
        });
      } else if (targetStatus === "delivered") {
        await tx.order.update({
          where: { id: orderId },
          data: { status: "delivered", deliveredAt: new Date() },
        });
      } else if (targetStatus === "out_for_delivery") {
        await tx.order.update({
          where: { id: orderId },
          data: { status: "out_for_delivery" },
        });
      } else if (targetStatus === "processing") {
        await tx.order.update({
          where: { id: orderId },
          data: { status: "processing" },
        });
      }

      return {
        success: true,
        errorMessage: null,
        trackingNumber: finalTracking,
        transitioned: true,
      };
    });
  } catch (error) {
    if (error instanceof OrderError) throw error;

    return {
      success: false,
      errorMessage:
        error instanceof InventoryTransactionError
          ? error.message
          : "Failed to transition order status.",
      trackingNumber: null,
      transitioned: false,
    };
  }
}

/**
 * Admin: transition multiple orders in one call.
 * Each order is processed independently so one failure does not abort others.
 */
export async function bulkTransitionOrderStatus(
  orderIds: string[],
  newStatus: string,
  trackingNumber?: string,
): Promise<BulkOrderTransitionResult[]> {
  if (!orderIds || orderIds.length === 0) {
    return [];
  }

  await requireStaffUserId();

  if (!VALID_STATUSES.includes(newStatus as ValidStatus)) {
    throw new OrderError("INVALID_STATUS", `Invalid status: ${newStatus}`);
  }

  const results: BulkOrderTransitionResult[] = [];

  for (const orderId of orderIds) {
    try {
      const result = await transitionOrderStatus(
        orderId,
        newStatus,
        trackingNumber,
      );
      results.push({
        orderId,
        success: result.success,
        errorMessage: result.errorMessage,
        trackingNumber: result.trackingNumber,
      });
    } catch (error) {
      results.push({
        orderId,
        success: false,
        errorMessage:
          error instanceof Error
            ? error.message
            : "Failed to transition order status.",
        trackingNumber: null,
      });
    }
  }

  return results;
}

/**
 * Server action: transition order status as admin/staff.
 */
export async function transitionOrderStatusAsAdmin(
  orderId: string,
  newStatus: string,
  trackingNumber?: string,
): Promise<OrderStatusTransitionResult> {
  return transitionOrderStatus(orderId, newStatus, trackingNumber);
}

/**
 * Server action: bulk transition order statuses as admin/staff.
 */
export async function bulkTransitionOrderStatusAsAdmin(
  orderIds: string[],
  newStatus: string,
  trackingNumber?: string,
): Promise<BulkOrderTransitionResult[]> {
  return bulkTransitionOrderStatus(orderIds, newStatus, trackingNumber);
}
