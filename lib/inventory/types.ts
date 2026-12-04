import type { Database } from "@/shared/lib/supabase/types";

export type InventoryAdjustment =
  Database["public"]["Tables"]["inventory_adjustments"]["Row"];

export interface InventoryAvailability {
  available: number;
  reserved: number;
  total: number;
  isOutOfStock: boolean;
  isLowStock: boolean;
}

export interface InventoryStatus {
  status: "in_stock" | "low_stock" | "out_of_stock";
  available: number;
  reserved: number;
}

export interface ProductInventory {
  id: string;
  stock: number;
  reserved: number;
}

export interface VariantInventory extends ProductInventory {
  productId: string;
  size: string | null;
  color: string | null;
}
