import { prisma } from "../prisma";
import { createClient as createServerClient } from "../supabase/server";

const STAFF_ROLES = [
  "admin",
  "employee",
  "delivery",
  "warehouse",
  "support",
  "product_manager",
  "content_creator",
] as const;

export interface OrderChatMessageRow {
  id: string;
  order_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

async function requireUser() {
  const client = await createServerClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();

  if (error) throw error;
  if (!user) throw new Error("Authentication is required.");
  return user;
}

async function assertOrderAccess(orderId: string, userId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { userId: true },
  });

  if (!order) throw new Error("Order not found.");
  if (order.userId === userId) return;

  const role = await prisma.userRole.findFirst({
    where: { userId, active: true, role: { in: [...STAFF_ROLES] } },
    select: { id: true },
  });

  if (!role) throw new Error("Order not found.");
}

function mapMessage(row: {
  id: string;
  orderId: string;
  senderId: string;
  content: string;
  isRead: boolean;
  createdAt: Date;
}): OrderChatMessageRow {
  return {
    id: row.id,
    order_id: row.orderId,
    sender_id: row.senderId,
    content: row.content,
    is_read: row.isRead,
    created_at: row.createdAt.toISOString(),
  };
}

export async function getOrderMessages(
  orderId: string,
): Promise<OrderChatMessageRow[]> {
  const user = await requireUser();
  await assertOrderAccess(orderId, user.id);

  const rows = await prisma.orderChatMessage.findMany({
    where: { orderId },
    orderBy: { createdAt: "asc" },
  });

  return rows.map(mapMessage);
}

export async function markOrderMessagesRead(orderId: string): Promise<void> {
  const user = await requireUser();
  await assertOrderAccess(orderId, user.id);

  await prisma.orderChatMessage.updateMany({
    where: { orderId, senderId: { not: user.id }, isRead: false },
    data: { isRead: true },
  });
}

export async function markOrderMessageRead(messageId: string): Promise<void> {
  const user = await requireUser();

  const message = await prisma.orderChatMessage.findUnique({
    where: { id: messageId },
    select: { orderId: true },
  });

  if (!message) throw new Error("Message not found.");
  await assertOrderAccess(message.orderId, user.id);

  await prisma.orderChatMessage.update({
    where: { id: messageId },
    data: { isRead: true },
  });
}

export async function sendOrderMessage(
  orderId: string,
  content: string,
): Promise<OrderChatMessageRow> {
  const user = await requireUser();
  await assertOrderAccess(orderId, user.id);

  const message = content.trim();
  if (!message || message.length > 2000) {
    throw new Error("Message must be between 1 and 2,000 characters.");
  }

  const row = await prisma.orderChatMessage.create({
    data: { orderId, senderId: user.id, content: message },
  });

  return mapMessage(row);
}
