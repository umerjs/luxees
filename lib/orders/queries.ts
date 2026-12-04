import type { SupabaseClient } from "@supabase/supabase-js";
import type { Prisma } from "../../generated/prisma/client";
import { isPrismaConfigured, prisma } from "../prisma";
import { createClient as createServerClient } from "../supabase/server";
import type { Database } from "@/shared/lib/supabase/types";
import type {
  OrderDetails,
  OrderItem,
  OrderItemRow,
  OrderRow,
  OrderStatus,
  OrderSummary,
  AdminOrderView,
} from "./types";
import { OrderError } from "./types";

export type OrderQueryClient = SupabaseClient<Database>;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type PrismaOrderWithItems = Prisma.OrderGetPayload<{
  include: { items: true };
}>;

/**
 * Transform raw order row to domain model.
 */
function transformOrder(row: OrderRow): Omit<OrderDetails, "items"> {
  return {
    id: row.id,
    orderNumber: row.order_number,
    userId: row.user_id,
    status: row.status as OrderStatus,
    paymentStatus: row.payment_status,
    paymentMethod: row.payment_method,
    subtotal: row.subtotal,
    discountAmount: row.discount_amount,
    discountCodeId: row.discount_code_id,
    shippingCost: row.shipping_cost,
    taxAmount: row.tax_amount,
    totalAmount: row.total_amount,
    shippingMethodId: row.shipping_method_id,
    shippingAddressLine1: row.shipping_address_line1,
    shippingAddressLine2: row.shipping_address_line2,
    shippingCity: row.shipping_city,
    shippingState: row.shipping_state,
    shippingPostalCode: row.shipping_postal_code,
    shippingCountry: row.shipping_country,
    trackingNumber: row.tracking_number,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    shippedAt: row.shipped_at,
    deliveredAt: row.delivered_at,
  };
}

/**
 * Transform raw order item row to domain model.
 */
function transformOrderItem(row: OrderItemRow): OrderItem {
  return {
    id: row.id,
    orderId: row.order_id,
    productId: row.product_id,
    productName: row.product_name,
    quantity: row.quantity,
    price: row.price,
    size: row.size,
    color: row.color,
    createdAt: row.created_at,
  };
}

function mapPrismaOrderWithItems(order: PrismaOrderWithItems): OrderDetails {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    status: order.status as OrderStatus,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    subtotal: order.subtotal === null ? null : Number(order.subtotal),
    discountAmount:
      order.discountAmount === null ? null : Number(order.discountAmount),
    discountCodeId: order.discountCodeId,
    shippingCost:
      order.shippingCost === null ? null : Number(order.shippingCost),
    taxAmount: order.taxAmount === null ? null : Number(order.taxAmount),
    totalAmount: Number(order.totalAmount),
    shippingMethodId: order.shippingMethodId,
    shippingAddressLine1: order.shippingAddressLine1,
    shippingAddressLine2: order.shippingAddressLine2,
    shippingCity: order.shippingCity,
    shippingState: order.shippingState,
    shippingPostalCode: order.shippingPostalCode,
    shippingCountry: order.shippingCountry,
    trackingNumber: order.trackingNumber,
    notes: order.notes,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    shippedAt: order.shippedAt ? order.shippedAt.toISOString() : null,
    deliveredAt: order.deliveredAt ? order.deliveredAt.toISOString() : null,
    items: order.items.map((item) => ({
      id: item.id,
      orderId: item.orderId,
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      price: Number(item.price),
      size: item.size,
      color: item.color,
      createdAt: item.createdAt.toISOString(),
    })),
  };
}

/**
 * Get customer's own orders (authenticated only).
 * Returns summary data for list display.
 */
export async function getCustomerOrders(
  client: OrderQueryClient,
): Promise<OrderSummary[]> {
  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();
  if (authError) throw authError;
  if (!user)
    throw new OrderError(
      "UNAUTHENTICATED",
      "You must be signed in to view orders.",
    );

  const { data, error } = await client
    .from("orders")
    .select("id, order_number, status, total_amount, created_at, user_id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data || []).map((row) => ({
    id: row.id,
    orderNumber: row.order_number,
    status: row.status as OrderStatus,
    totalAmount: row.total_amount,
    createdAt: row.created_at,
    userId: row.user_id,
  }));
}

/**
 * Get customer's specific order with full details (authenticated only).
 * Ownership verified both at query and application level.
 */
export async function getCustomerOrderById(
  client: OrderQueryClient,
  orderId: string,
): Promise<OrderDetails> {
  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();
  if (authError) throw authError;
  if (!user)
    throw new OrderError(
      "UNAUTHENTICATED",
      "You must be signed in to view orders.",
    );

  const { data: order, error: orderError } = await client
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (orderError) throw orderError;
  if (!order)
    throw new OrderError("NOT_FOUND", "Order not found or access denied.");

  const { data: items, error: itemsError } = await client
    .from("order_items")
    .select("*")
    .eq("order_id", orderId);

  if (itemsError) throw itemsError;

  return {
    ...transformOrder(order),
    items: (items || []).map(transformOrderItem),
  };
}

/**
 * Get order items for a specific order.
 */
export async function getOrderItems(
  client: OrderQueryClient,
  orderId: string,
): Promise<OrderItem[]> {
  const { data, error } = await client
    .from("order_items")
    .select("*")
    .eq("order_id", orderId);

  if (error) throw error;
  return (data || []).map(transformOrderItem);
}

/**
 * Admin: Get orders with denormalized view.
 */
export async function getAdminOrders(
  client: OrderQueryClient,
  status?: string,
  limit = 100,
  offset = 0,
): Promise<AdminOrderView[]> {
  let query = client.from("admin_order_list").select("*");

  if (status && status !== "all") {
    query = query.eq("status", status);
  }

  query = query
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  const { data, error } = await query;
  if (error) throw error;
  return (data || []) as AdminOrderView[];
}

/**
 * Admin: Get single order with full details.
 */
export async function getAdminOrderById(
  client: OrderQueryClient,
  orderId: string,
): Promise<OrderDetails> {
  const { data: order, error: orderError } = await client
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (orderError) throw orderError;
  if (!order) throw new OrderError("NOT_FOUND", "Order not found.");

  const { data: items, error: itemsError } = await client
    .from("order_items")
    .select("*")
    .eq("order_id", orderId);

  if (itemsError) throw itemsError;

  return {
    ...transformOrder(order),
    items: (items || []).map(transformOrderItem),
  };
}

export async function getCustomerOrdersPrisma(
  userId: string,
): Promise<OrderSummary[]> {
  if (!UUID_RE.test(userId)) {
    return [];
  }

  const rows = await prisma.order.findMany({
    where: { userId },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      totalAmount: true,
      createdAt: true,
      userId: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return rows.map((row) => ({
    id: row.id,
    orderNumber: row.orderNumber,
    status: row.status as OrderStatus,
    totalAmount: Number(row.totalAmount),
    createdAt: row.createdAt.toISOString(),
    userId: row.userId,
  }));
}

export async function getCustomerOrderByIdPrisma(
  userId: string,
  orderId: string,
): Promise<OrderDetails> {
  if (!UUID_RE.test(userId) || !UUID_RE.test(orderId)) {
    throw new OrderError("NOT_FOUND", "Order not found or access denied.");
  }

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: { items: { orderBy: { createdAt: "asc" } } },
  });

  if (!order) {
    throw new OrderError("NOT_FOUND", "Order not found or access denied.");
  }

  return mapPrismaOrderWithItems(order);
}

/**
 * Server action: Get current user's orders.
 */
export async function getCurrentUserOrders(): Promise<OrderSummary[]> {
  const client = await createServerClient();
  if (!isPrismaConfigured()) {
    return getCustomerOrders(client);
  }

  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();
  if (authError) throw authError;
  if (!user)
    throw new OrderError(
      "UNAUTHENTICATED",
      "You must be signed in to view orders.",
    );

  return getCustomerOrdersPrisma(user.id);
}

/**
 * Server action: Get current user's order by ID.
 */
export async function getCurrentUserOrderById(
  orderId: string,
): Promise<OrderDetails> {
  const client = await createServerClient();
  if (!isPrismaConfigured()) {
    return getCustomerOrderById(client, orderId);
  }

  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();
  if (authError) throw authError;
  if (!user)
    throw new OrderError(
      "UNAUTHENTICATED",
      "You must be signed in to view orders.",
    );

  return getCustomerOrderByIdPrisma(user.id, orderId);
}
