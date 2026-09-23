import { z } from "zod";

/**
 * Valid order statuses per the database schema and business rules.
 */
export const OrderStatusSchema = z.enum([
  "pending",
  "paid",
  "processing",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "refunded",
]);

/**
 * Valid payment statuses.
 */
export const PaymentStatusSchema = z.string();

/**
 * Schema for transitioning order status.
 */
export const TransitionOrderStatusSchema = z.object({
  orderId: z.string().uuid("Invalid order ID"),
  newStatus: OrderStatusSchema,
  trackingNumber: z.string().optional(),
});

/**
 * Schema for bulk transitioning order statuses.
 */
export const BulkTransitionOrderStatusSchema = z.object({
  orderIds: z.array(z.string().uuid("Invalid order ID")),
  newStatus: OrderStatusSchema,
  trackingNumber: z.string().optional(),
});

/**
 * Valid status transitions (canonical state machine).
 * Key = current status, Value = allowed next statuses
 */
export const VALID_STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ["processing", "shipped", "cancelled"],
  paid: ["processing", "shipped", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["out_for_delivery", "delivered", "cancelled"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
  refunded: [],
};

/**
 * Check if a status transition is valid.
 */
export function isValidTransition(
  currentStatus: string,
  nextStatus: string,
): boolean {
  const allowed = VALID_STATUS_TRANSITIONS[currentStatus];
  return allowed ? allowed.includes(nextStatus) : false;
}
