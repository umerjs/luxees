import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/shared/lib/supabase/types';
import type {
  InventoryAvailability,
  InventoryStatus,
  ProductInventory,
  VariantInventory,
} from './types';

export type DatabaseClient = SupabaseClient<Database>;

const LOW_STOCK_THRESHOLD = 10;

function calculateAvailability(stock: number, reserved: number): InventoryAvailability {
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
      ? 'out_of_stock'
      : availability.isLowStock
        ? 'low_stock'
        : 'in_stock',
    available: availability.available,
    reserved: availability.reserved,
  };
}

/**
 * Get inventory for a single product by ID
 * Server-only; does not expose reserved stock to public
 */
export async function getProductInventory(
  client: DatabaseClient,
  productId: string,
): Promise<ProductInventory | null> {
  const { data, error } = await client
    .from('products')
    .select('id, stock, reserved')
    .eq('id', productId)
    .maybeSingle();

  if (error) throw error;
  return data as ProductInventory | null;
}

/**
 * Get inventory for a single variant by ID
 * Server-only; does not expose reserved stock to public
 */
export async function getVariantInventory(
  client: DatabaseClient,
  variantId: string,
): Promise<VariantInventory | null> {
  const { data, error } = await client
    .from('product_variants')
    .select('id, product_id, stock, reserved, size, color')
    .eq('id', variantId)
    .maybeSingle();

  if (error) throw error;

  return data
    ? {
        id: data.id,
        productId: data.product_id,
        stock: data.stock,
        reserved: data.reserved,
        size: data.size,
        color: data.color,
      }
    : null;
}

/**
 * Get public-facing inventory status for a product
 * Safe for client-side display; only shows available/out-of-stock
 */
export async function getProductAvailability(
  client: DatabaseClient,
  productId: string,
): Promise<InventoryAvailability | null> {
  const inventory = await getProductInventory(client, productId);
  if (!inventory) return null;

  return calculateAvailability(inventory.stock, inventory.reserved);
}

/**
 * Get public-facing inventory status for a variant
 */
export async function getVariantAvailability(
  client: DatabaseClient,
  variantId: string,
): Promise<InventoryAvailability | null> {
  const inventory = await getVariantInventory(client, variantId);
  if (!inventory) return null;

  return calculateAvailability(inventory.stock, inventory.reserved);
}

/**
 * Get detailed inventory status (in_stock | low_stock | out_of_stock)
 * Server-only; includes reserved data
 */
export async function getProductInventoryStatus(
  client: DatabaseClient,
  productId: string,
): Promise<InventoryStatus | null> {
  const inventory = await getProductInventory(client, productId);
  if (!inventory) return null;

  return toInventoryStatus(inventory.stock, inventory.reserved);
}

/**
 * Get detailed inventory status for a variant
 * Server-only; includes reserved data
 */
export async function getVariantInventoryStatus(
  client: DatabaseClient,
  variantId: string,
): Promise<InventoryStatus | null> {
  const inventory = await getVariantInventory(client, variantId);
  if (!inventory) return null;

  return toInventoryStatus(inventory.stock, inventory.reserved);
}

/**
 * Check if a product has sufficient available inventory for a requested quantity
 * Accounts for reserved stock
 */
export async function checkProductAvailability(
  client: DatabaseClient,
  productId: string,
  requestedQuantity: number,
): Promise<{ available: boolean; message: string }> {
  if (requestedQuantity <= 0) {
    return { available: false, message: 'Invalid quantity' };
  }

  const inventory = await getProductInventory(client, productId);
  if (!inventory) {
    return { available: false, message: 'Product not found' };
  }

  const availableQuantity = Math.max(0, inventory.stock - inventory.reserved);

  if (availableQuantity < requestedQuantity) {
    return {
      available: false,
      message: `Only ${availableQuantity} available`,
    };
  }

  return { available: true, message: 'OK' };
}

/**
 * Check if a variant has sufficient available inventory for a requested quantity
 */
export async function checkVariantAvailability(
  client: DatabaseClient,
  variantId: string,
  requestedQuantity: number,
): Promise<{ available: boolean; message: string }> {
  if (requestedQuantity <= 0) {
    return { available: false, message: 'Invalid quantity' };
  }

  const inventory = await getVariantInventory(client, variantId);
  if (!inventory) {
    return { available: false, message: 'Variant not found' };
  }

  const availableQuantity = Math.max(0, inventory.stock - inventory.reserved);

  if (availableQuantity < requestedQuantity) {
    return {
      available: false,
      message: `Only ${availableQuantity} available`,
    };
  }

  return { available: true, message: 'OK' };
}

/**
 * Get all variants for a product with their inventory
 */
export async function getProductVariantsWithInventory(
  client: DatabaseClient,
  productId: string,
): Promise<VariantInventory[]> {
  const { data, error } = await client
    .from('product_variants')
    .select('id, product_id, stock, reserved, size, color')
    .eq('product_id', productId)
    .order('created_at', { ascending: true });

  if (error) throw error;

  return (data ?? []).map((v) => ({
    id: v.id,
    productId: v.product_id,
    stock: v.stock,
    reserved: v.reserved,
    size: v.size,
    color: v.color,
  }));
}

/**
 * Get low-stock products (for admin dashboard)
 * Server-only
 */
export async function getLowStockProducts(
  client: DatabaseClient,
  threshold: number = LOW_STOCK_THRESHOLD,
): Promise<ProductInventory[]> {
  const { data, error } = await client
    .from('products')
    .select('id, stock, reserved')
    .lte('stock', threshold)
    .order('stock', { ascending: true });

  if (error) throw error;

  return data ?? [];
}

/**
 * Get out-of-stock products (for admin dashboard)
 * Server-only
 */
export async function getOutOfStockProducts(
  client: DatabaseClient,
): Promise<ProductInventory[]> {
  const { data, error } = await client
    .from('products')
    .select('id, stock, reserved')
    .eq('stock', 0)
    .order('created_at', { ascending: true });

  if (error) throw error;

  return data ?? [];
}

