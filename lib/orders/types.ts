import type { Database } from "@/shared/lib/supabase/types";

/**
 * Domain order statuses used by Luxee.
 * These are strings in the database; typed here for clarity.
 */
export type OrderStatus = 
  | "pending"
  | "paid"
  | "processing"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "refunded";

/**
 * Domain payment statuses used by Luxee.
 */
export type PaymentStatus = string;

/**
 * Raw database order row.
 */
export type OrderRow = Database["public"]["Tables"]["orders"]["Row"];

/**
 * Raw database order item row.
 */
export type OrderItemRow = Database["public"]["Tables"]["order_items"]["Row"];

/**
 * Admin order list view (denormalized for admin dashboards).
 */
export type AdminOrderView = Database["public"]["Views"]["admin_order_list"]["Row"];

/**
 * Single order item with product details.
 */
export interface OrderItem {
  id: string;
  orderId: string;
  productId: string | null;
  productName: string;
  quantity: number;
  price: number;
  size: string | null;
  color: string | null;
  createdAt: string;
}

/**
 * Order summary (lightweight, for lists).
 */
export interface OrderSummary {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  totalAmount: number;
  createdAt: string;
  userId: string;
}

/**
 * Full order details (includes customer, items, shipping, payment).
 * Used for order detail views.
 */
export interface OrderDetails {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string | null;
  
  subtotal: number | null;
  discountAmount: number | null;
  discountCodeId: string | null;
  shippingCost: number | null;
  taxAmount: number | null;
  totalAmount: number;
  
  shippingMethodId: string | null;
  shippingAddressLine1: string;
  shippingAddressLine2: string | null;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  shippingCountry: string;
  
  trackingNumber: string | null;
  notes: string | null;
  
  createdAt: string;
  updatedAt: string;
  shippedAt: string | null;
  deliveredAt: string | null;
  
  items: OrderItem[];
}

/**
 * Customer-facing order (excludes internal fields).
 */
export interface CustomerOrder {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  totalAmount: number;
  createdAt: string;
  trackingNumber: string | null;
  items: OrderItem[];
}

/**
 * RPC result for order status transition.
 */
export interface OrderStatusTransitionResult {
  success: boolean;
  errorMessage: string | null;
  trackingNumber: string | null;
  transitioned: boolean;
}

/**
 * RPC result for bulk order status transitions.
 */
export interface BulkOrderTransitionResult {
  orderId: string;
  success: boolean;
  errorMessage: string | null;
  trackingNumber: string | null;
}

/**
 * Error type for order operations.
 */
export class OrderError extends Error {
  constructor(
    public code: 
      | "UNAUTHENTICATED"
      | "NOT_FOUND"
      | "UNAUTHORIZED"
      | "INVALID_STATUS"
      | "INVALID_TRANSITION"
      | "DATABASE_ERROR",
    message: string,
  ) {
    super(message);
    this.name = "OrderError";
  }
}
