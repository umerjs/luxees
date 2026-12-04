import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../prisma";
import { createClient as createServerClient } from "../supabase/server";
import type { OrderDetails, OrderStatus, OrderSummary } from "./types";
import { OrderError } from "./types";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type PrismaOrderWithItems = Prisma.OrderGetPayload<{
  include: { items: true };
}>;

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

async function getAuthenticatedUserId(): Promise<string> {
  const client = await createServerClient();
  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();
  if (authError) throw authError;
  if (!user) {
    throw new OrderError(
      "UNAUTHENTICATED",
      "You must be signed in to view orders.",
    );
  }
  return user.id;
}

/**
 * Server action: Get current user's orders.
 */
export async function getCurrentUserOrders(): Promise<OrderSummary[]> {
  const userId = await getAuthenticatedUserId();
  return getCustomerOrdersPrisma(userId);
}

/**
 * Server action: Get current user's order by ID.
 */
export async function getCurrentUserOrderById(
  orderId: string,
): Promise<OrderDetails> {
  const userId = await getAuthenticatedUserId();
  return getCustomerOrderByIdPrisma(userId, orderId);
}
