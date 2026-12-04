import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../prisma";

export interface ReservationResult {
  success: boolean;
  message: string;
}

export interface OrderStockResult {
  success: boolean;
  errorMessage: string | null;
}

export class InventoryTransactionError extends Error {}

type TxClient = Prisma.TransactionClient;

/**
 * Ship an order inside an existing Prisma transaction.
 * Deducts physical stock, releases reservations and writes `sale`
 * inventory adjustments. Idempotent for shipped/delivered/cancelled orders.
 */
export async function shipOrderInTransaction(
  tx: TxClient,
  orderId: string,
): Promise<void> {
  const order = await tx.$queryRaw<
    Array<{ status: string }>
  >`SELECT status FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;

  if (!order.length) {
    throw new InventoryTransactionError("Order not found");
  }

  if (["shipped", "delivered", "cancelled"].includes(order[0].status)) {
    return;
  }

  const items = await tx.orderItem.findMany({
    where: { orderId },
    select: {
      productId: true,
      quantity: true,
      size: true,
      color: true,
    },
  });

  for (const item of items) {
    if (!item.productId) {
      throw new InventoryTransactionError(
        "Insufficient stock for shipped item",
      );
    }

    const variant = await tx.productVariant.findFirst({
      where: {
        productId: item.productId,
        size: item.size,
        color: item.color,
      },
      select: { id: true },
    });

    if (variant) {
      const updated = await tx.$executeRaw`
        UPDATE product_variants
           SET stock = stock - ${item.quantity},
               reserved = GREATEST(reserved - ${item.quantity}, 0)
         WHERE id = ${variant.id}::uuid
           AND stock >= ${item.quantity}
      `;

      if (!updated) {
        throw new InventoryTransactionError(
          "Insufficient stock for shipped item",
        );
      }

      await tx.inventoryAdjustment.create({
        data: {
          productId: item.productId,
          variantId: variant.id,
          quantityChange: -item.quantity,
          reason: "sale",
          notes: `Order ${orderId}`,
        },
      });
    } else {
      const updated = await tx.$executeRaw`
        UPDATE products
           SET stock = stock - ${item.quantity},
               reserved = GREATEST(reserved - ${item.quantity}, 0)
         WHERE id = ${item.productId}::uuid
           AND stock >= ${item.quantity}
      `;

      if (!updated) {
        throw new InventoryTransactionError(
          "Insufficient stock for shipped item",
        );
      }

      await tx.inventoryAdjustment.create({
        data: {
          productId: item.productId,
          quantityChange: -item.quantity,
          reason: "sale",
          notes: `Order ${orderId}`,
        },
      });
    }
  }
}

/**
 * Cancel an order inside an existing Prisma transaction.
 * Releases reservations or restores deducted stock and records a
 * `cancellation` adjustment per item. Idempotent for cancelled orders.
 */
export async function cancelOrderInTransaction(
  tx: TxClient,
  orderId: string,
): Promise<void> {
  const order = await tx.$queryRaw<
    Array<{ status: string }>
  >`SELECT status FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;

  if (!order.length) {
    throw new InventoryTransactionError("Order not found");
  }

  if (order[0].status === "cancelled") {
    return;
  }

  const items = await tx.orderItem.findMany({
    where: { orderId },
    select: {
      productId: true,
      quantity: true,
      size: true,
      color: true,
    },
  });

  for (const item of items) {
    if (!item.productId) continue;

    const variant = await tx.productVariant.findFirst({
      where: {
        productId: item.productId,
        size: item.size,
        color: item.color,
      },
      select: { id: true, reserved: true },
    });

    if (variant) {
      if (variant.reserved >= item.quantity) {
        await tx.productVariant.update({
          where: { id: variant.id },
          data: { reserved: { decrement: item.quantity } },
        });
      } else {
        await tx.$executeRaw`
          UPDATE product_variants
             SET stock = stock + ${item.quantity},
                 reserved = GREATEST(reserved - ${item.quantity}, 0)
           WHERE id = ${variant.id}::uuid
        `;
      }

      await tx.inventoryAdjustment.create({
        data: {
          productId: item.productId,
          variantId: variant.id,
          quantityChange: item.quantity,
          reason: "cancellation",
          notes: `Order ${orderId}`,
        },
      });
    } else {
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        select: { reserved: true },
      });

      if (product && product.reserved >= item.quantity) {
        await tx.product.update({
          where: { id: item.productId },
          data: { reserved: { decrement: item.quantity } },
        });
      } else {
        await tx.$executeRaw`
          UPDATE products
             SET stock = stock + ${item.quantity},
                 reserved = GREATEST(reserved - ${item.quantity}, 0)
           WHERE id = ${item.productId}::uuid
        `;
      }

      await tx.inventoryAdjustment.create({
        data: {
          productId: item.productId,
          quantityChange: item.quantity,
          reason: "cancellation",
          notes: `Order ${orderId}`,
        },
      });
    }
  }
}

/**
 * Reserve product stock during checkout.
 * Atomic: only succeeds when `stock - reserved` covers the requested quantity.
 * Server-only.
 */
export async function reserveProductStock(
  productId: string,
  quantity: number,
): Promise<ReservationResult> {
  if (quantity <= 0) {
    return { success: false, message: "Invalid quantity" };
  }

  try {
    const updated = await prisma.$executeRaw`
      UPDATE products
         SET reserved = reserved + ${quantity}
       WHERE id = ${productId}::uuid
         AND (stock - reserved) >= ${quantity}
    `;

    if (!updated) {
      return { success: false, message: "Insufficient stock" };
    }

    return { success: true, message: "Stock reserved" };
  } catch {
    return { success: false, message: "Reservation failed" };
  }
}

/**
 * Reserve variant stock during checkout.
 * Atomic: only succeeds when `stock - reserved` covers the requested quantity.
 * Server-only.
 */
export async function reserveVariantStock(
  variantId: string,
  quantity: number,
): Promise<ReservationResult> {
  if (quantity <= 0) {
    return { success: false, message: "Invalid quantity" };
  }

  try {
    const updated = await prisma.$executeRaw`
      UPDATE product_variants
         SET reserved = reserved + ${quantity}
       WHERE id = ${variantId}::uuid
         AND (stock - reserved) >= ${quantity}
    `;

    if (!updated) {
      return { success: false, message: "Insufficient stock" };
    }

    return { success: true, message: "Stock reserved" };
  } catch {
    return { success: false, message: "Reservation failed" };
  }
}

/**
 * Ship an order: deduct physical stock, release reservations and write the
 * matching `sale` inventory adjustments. Idempotent.
 *
 * Server-only; callers must authorize the actor as staff/admin.
 */
export async function shipOrder(orderId: string): Promise<OrderStockResult> {
  try {
    await prisma.$transaction((tx) => shipOrderInTransaction(tx, orderId));
    return { success: true, errorMessage: null };
  } catch (error) {
    return {
      success: false,
      errorMessage:
        error instanceof InventoryTransactionError
          ? error.message
          : "Ship operation failed",
    };
  }
}

/**
 * Cancel or refund an order: release reservations or restore deducted stock
 * and record a `cancellation` inventory adjustment per item. Idempotent.
 *
 * Server-only; callers must authorize the actor as staff/admin.
 */
export async function cancelOrder(orderId: string): Promise<OrderStockResult> {
  try {
    await prisma.$transaction((tx) => cancelOrderInTransaction(tx, orderId));
    return { success: true, errorMessage: null };
  } catch (error) {
    return {
      success: false,
      errorMessage:
        error instanceof InventoryTransactionError
          ? error.message
          : "Cancel operation failed",
    };
  }
}
