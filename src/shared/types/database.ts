import type { Product, ProductImage } from "@/entities/product/types";

export interface StorageUploadResult {
  publicUrl: string;
  storagePath: string;
}

export interface RealtimeProductPayload {
  eventType: "INSERT" | "UPDATE" | "DELETE";
  old: Product | null;
  new: Product | null;
}

export type ProductRow = Product;
export type ProductImageRow = ProductImage;
