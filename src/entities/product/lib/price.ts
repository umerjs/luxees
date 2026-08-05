type SaleCandidate = {
  price: number;
  sale_price?: number | null;
  sale_ends_at?: string | null;
};

type VariantCandidate = {
  price_adjustment?: number | null;
};

export function isSaleActive(
  product: SaleCandidate | null | undefined,
): boolean {
  if (!product) return false;
  if (product.sale_price == null) return false;
  if (product.sale_ends_at == null) return true;
  return new Date(product.sale_ends_at).getTime() > Date.now();
}

export function getEffectivePrice(
  product: SaleCandidate | null | undefined,
): number {
  if (!product) return 0;
  return isSaleActive(product) ? product.sale_price! : product.price;
}

export function getEffectiveUnitPrice(
  product: SaleCandidate | null | undefined,
  variant?: VariantCandidate | null,
): number {
  return getEffectivePrice(product) + (variant?.price_adjustment || 0);
}
