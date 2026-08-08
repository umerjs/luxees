export const ORDER_STATUSES = [
  "pending",
  "paid",
  "processing",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "refunded",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

const TRANSITION_MAP: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["processing", "shipped", "cancelled"],
  paid: ["processing", "shipped", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["out_for_delivery", "delivered", "cancelled"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
  refunded: [],
};

export function isOrderStatus(value: unknown): value is OrderStatus {
  return (
    typeof value === "string" &&
    (ORDER_STATUSES as readonly string[]).includes(value)
  );
}

export function canTransitionOrder(
  currentStatus: string,
  targetStatus: string,
): boolean {
  if (!isOrderStatus(currentStatus) || !isOrderStatus(targetStatus)) {
    return false;
  }
  if (currentStatus === targetStatus) {
    return false;
  }
  return TRANSITION_MAP[currentStatus].includes(targetStatus);
}

export function getAllowedOrderTransitions(status: string): OrderStatus[] {
  if (!isOrderStatus(status)) {
    return [];
  }
  return [...TRANSITION_MAP[status]];
}
