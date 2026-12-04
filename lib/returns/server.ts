import { prisma } from "../prisma";

export interface ReturnRequestInput {
  orderNumber: string;
  email: string;
  reason: string;
  description?: string;
  items: Array<{ order_item_id: string; quantity: number }>;
}

export interface ReturnOrderItem {
  id: string;
  product_name: string;
  quantity: number;
  price: number;
  size: string | null;
  color: string | null;
}

export interface ReturnOrder {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  subtotal: number | null;
  shipping_cost: number | null;
  tax_amount: number | null;
  discount_amount: number | null;
  tracking_number: string | null;
  shipping_address_line1: string;
  shipping_address_line2: string | null;
  shipping_city: string;
  shipping_state: string;
  shipping_postal_code: string;
  shipping_country: string;
  created_at: string;
  updated_at: string;
  shipped_at: string | null;
  delivered_at: string | null;
  order_items: ReturnOrderItem[];
  shipment: {
    id: string;
    tracking_number: string | null;
    carrier: string | null;
    status: string;
    shipped_at: string | null;
    delivered_at: string | null;
  } | null;
}

function toIso(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

async function findOrderForCredentials(
  orderNumber: string,
  email: string,
): Promise<ReturnOrder | null> {
  const profile = await prisma.profile.findFirst({
    where: { email: { equals: email.trim(), mode: "insensitive" } },
    select: { id: true },
  });

  if (!profile) return null;

  const order = await prisma.order.findFirst({
    where: {
      orderNumber: orderNumber.trim(),
      userId: profile.id,
    },
    include: {
      items: {
        select: {
          id: true,
          productName: true,
          quantity: true,
          price: true,
          size: true,
          color: true,
        },
      },
      shipments: {
        take: 1,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          trackingNumber: true,
          carrier: true,
          status: true,
          shippedAt: true,
          deliveredAt: true,
        },
      },
    },
  });

  if (!order) return null;

  const shipment = order.shipments[0] ?? null;

  return {
    id: order.id,
    order_number: order.orderNumber,
    status: order.status,
    total_amount: Number(order.totalAmount),
    subtotal: order.subtotal === null ? null : Number(order.subtotal),
    shipping_cost:
      order.shippingCost === null ? null : Number(order.shippingCost),
    tax_amount: order.taxAmount === null ? null : Number(order.taxAmount),
    discount_amount:
      order.discountAmount === null ? null : Number(order.discountAmount),
    tracking_number: order.trackingNumber,
    shipping_address_line1: order.shippingAddressLine1,
    shipping_address_line2: order.shippingAddressLine2,
    shipping_city: order.shippingCity,
    shipping_state: order.shippingState,
    shipping_postal_code: order.shippingPostalCode,
    shipping_country: order.shippingCountry,
    created_at: order.createdAt.toISOString(),
    updated_at: order.updatedAt.toISOString(),
    shipped_at: toIso(order.shippedAt),
    delivered_at: toIso(order.deliveredAt),
    order_items: order.items.map((item) => ({
      id: item.id,
      product_name: item.productName,
      quantity: item.quantity,
      price: Number(item.price),
      size: item.size,
      color: item.color,
    })),
    shipment: shipment
      ? {
          id: shipment.id,
          tracking_number: shipment.trackingNumber,
          carrier: shipment.carrier,
          status: shipment.status,
          shipped_at: toIso(shipment.shippedAt),
          delivered_at: toIso(shipment.deliveredAt),
        }
      : null,
  };
}

export async function findReturnOrderByCredentials(
  orderNumber: string,
  email: string,
): Promise<ReturnOrder | null> {
  if (!orderNumber?.trim() || !email?.trim()) return null;
  return findOrderForCredentials(orderNumber, email);
}

export async function submitReturnRequest(input: ReturnRequestInput) {
  const order = await findOrderForCredentials(input.orderNumber, input.email);

  if (!order) {
    throw new Error("Order not found or email mismatch");
  }

  const reason = input.reason?.trim();
  if (!reason) {
    throw new Error("A return reason is required.");
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new Error("Select at least one item to return.");
  }

  const validItems = new Map(order.order_items.map((item) => [item.id, item]));

  for (const item of input.items) {
    const orderItem = validItems.get(item.order_item_id);
    if (!orderItem) {
      throw new Error(
        "One of the selected items does not belong to this order.",
      );
    }
    if (
      !Number.isInteger(item.quantity) ||
      item.quantity <= 0 ||
      item.quantity > orderItem.quantity
    ) {
      throw new Error("One of the selected quantities is invalid.");
    }
  }

  return prisma.returnRequest.create({
    data: {
      orderId: order.id,
      userId: (
        await prisma.order.findUniqueOrThrow({
          where: { id: order.id },
          select: { userId: true },
        })
      ).userId,
      reason,
      adminNotes: input.description?.trim() || null,
      status: "pending",
      items: {
        create: input.items.map((item) => ({
          orderItemId: item.order_item_id,
          quantity: item.quantity,
        })),
      },
    },
    include: { items: true },
  });
}

export async function getCustomerReturns(userId: string) {
  return prisma.returnRequest.findMany({
    where: { userId },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });
}
