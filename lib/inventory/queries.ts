import { prisma } from "../prisma";
import type {
  InventoryAvailability,
  InventoryStatus,
  ProductInventory,
  VariantInventory,
} from "./types";

const LOW_STOCK_THRESHOLD = 10;

function calculateAvailability(
  stock: number,
  reserved: number,
): InventoryAvailability {
  const available = Math.max(0, stock - reserved);
  const isOutOfStock = available === 0;
  const isLowStock = available > 0 && available <= LOW_STOCK_THRESHOLD;

  return {
    available,
    reserved,
    total: stock,
    isOutOfStock,
    isLowStock,
  };
}

function toInventoryStatus(stock: number, reserved: number): InventoryStatus {
  const availability = calculateAvailability(stock, reserved);

  return {
    status: availability.isOutOfStock
      ? "out_of_stock"
      : availability.isLowStock
        ? "low_stock"
        : "in_stock",
    available: availability.available,
    reserved: availability.reserved,
  };
}

/**
 * Get inventory for a single product by ID.
 * Server-only; does not expose reserved stock to the public.
 */
export async function getProductInventory(
  productId: string,
): Promise<ProductInventory | null> {
  return prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, stock: true, reserved: true },
  });
}

/**
 * Get inventory for a single variant by ID.
 * Server-only; does not expose reserved stock to the public.
 */
export async function getVariantInventory(
  variantId: string,
): Promise<VariantInventory | null> {
  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    select: {
      id: true,
      productId: true,
      stock: true,
      reserved: true,
      size: true,
      color: true,
    },
  });

  return variant ?? null;
}

/**
 * Get public-facing inventory status for a product.
 */
export async function getProductAvailability(
  productId: string,
): Promise<InventoryAvailability | null> {
  const inventory = await getProductInventory(productId);
  if (!inventory) return null;

  return calculateAvailability(inventory.stock, inventory.reserved);
}

/**
 * Get public-facing inventory status for a variant.
 */
export async function getVariantAvailability(
  variantId: string,
): Promise<InventoryAvailability | null> {
  const inventory = await getVariantInventory(variantId);
  if (!inventory) return null;

  return calculateAvailability(inventory.stock, inventory.reserved);
}

/**
 * Get detailed inventory status (in_stock | low_stock | out_of_stock).
 * Server-only; includes reserved data.
 */
export async function getProductInventoryStatus(
  productId: string,
): Promise<InventoryStatus | null> {
  const inventory = await getProductInventory(productId);
  if (!inventory) return null;

  return toInventoryStatus(inventory.stock, inventory.reserved);
}

/**
 * Get detailed inventory status for a variant.
 * Server-only; includes reserved data.
 */
export async function getVariantInventoryStatus(
  variantId: string,
): Promise<InventoryStatus | null> {
  const inventory = await getVariantInventory(variantId);
  if (!inventory) return null;

  return toInventoryStatus(inventory.stock, inventory.reserved);
}

/**
 * Check if a product has sufficient available inventory for a requested quantity.
 * Accounts for reserved stock.
 */
export async function checkProductAvailability(
  productId: string,
  requestedQuantity: number,
): Promise<{ available: boolean; message: string }> {
  if (requestedQuantity <= 0) {
    return { available: false, message: "Invalid quantity" };
  }

  const inventory = await getProductInventory(productId);
  if (!inventory) {
    return { available: false, message: "Product not found" };
  }

  const availableQuantity = Math.max(0, inventory.stock - inventory.reserved);

  if (availableQuantity < requestedQuantity) {
    return {
      available: false,
      message: `Only ${availableQuantity} available`,
    };
  }

  return { available: true, message: "OK" };
}

/**
 * Check if a variant has sufficient available inventory for a requested quantity.
 */
export async function checkVariantAvailability(
  variantId: string,
  requestedQuantity: number,
): Promise<{ available: boolean; message: string }> {
  if (requestedQuantity <= 0) {
    return { available: false, message: "Invalid quantity" };
  }

  const inventory = await getVariantInventory(variantId);
  if (!inventory) {
    return { available: false, message: "Variant not found" };
  }

  const availableQuantity = Math.max(0, inventory.stock - inventory.reserved);

  if (availableQuantity < requestedQuantity) {
    return {
      available: false,
      message: `Only ${availableQuantity} available`,
    };
  }

  return { available: true, message: "OK" };
}

/**
 * Get all variants for a product with their inventory.
 */
export async function getProductVariantsWithInventory(
  productId: string,
): Promise<VariantInventory[]> {
  return prisma.productVariant.findMany({
    where: { productId },
    select: {
      id: true,
      productId: true,
      stock: true,
      reserved: true,
      size: true,
      color: true,
    },
    orderBy: { createdAt: "asc" },
  });
}

/**
 * Get low-stock products (for admin dashboard).
 * Server-only.
 */
export async function getLowStockProducts(
  threshold: number = LOW_STOCK_THRESHOLD,
): Promise<ProductInventory[]> {
  return prisma.product.findMany({
    where: { stock: { lte: threshold } },
    select: { id: true, stock: true, reserved: true },
    orderBy: { stock: "asc" },
  });
}

/**
 * Get out-of-stock products (for admin dashboard).
 * Server-only.
 */
export async function getOutOfStockProducts(): Promise<ProductInventory[]> {
  return prisma.product.findMany({
    where: { stock: 0 },
    select: { id: true, stock: true, reserved: true },
    orderBy: { createdAt: "asc" },
  });
}
