/**
 * Smart product recommendation scoring engine.
 * Scores products based on category match, price similarity,
 * popularity, and user browsing history.
 */

import { localStorage, STORAGE_KEYS } from "@/shared/lib/storage";

interface ScoringProduct {
  id: string;
  name: string;
  price: number;
  category: string;
  stock: number;
  is_featured?: boolean | null;
  image_url?: string | null;
  created_at?: string;
  sale_price?: number | null;
}

interface ScoringContext {
  /** Current product being viewed (for related products) */
  currentProduct?: ScoringProduct;
  /** Categories the user has recently browsed */
  recentCategories?: string[];
  /** Product IDs tracked as trending (with click counts) */
  trendingIds?: string[];
}

interface ScoredProduct extends ScoringProduct {
  score: number;
}

const WEIGHTS = {
  SAME_CATEGORY: 5,
  SIMILAR_PRICE: 2,
  POPULAR: 4,
  RECENTLY_VIEWED_CATEGORY: 3,
} as const;

const PRICE_TOLERANCE = 0.2; // ±20%

/**
 * Score a candidate product against a context.
 * Higher score = more relevant recommendation.
 */
function scoreProduct(
  candidate: ScoringProduct,
  context: ScoringContext,
): number {
  let score = 0;

  // +5 same category as current product
  if (context.currentProduct && candidate.category === context.currentProduct.category) {
    score += WEIGHTS.SAME_CATEGORY;
  }

  // +2 similar price (±20%) to current product
  if (context.currentProduct) {
    const priceDiff = Math.abs(candidate.price - context.currentProduct.price);
    const threshold = context.currentProduct.price * PRICE_TOLERANCE;
    if (priceDiff <= threshold) {
      score += WEIGHTS.SIMILAR_PRICE;
    }
  }

  // +4 popular / featured products
  if (candidate.is_featured) {
    score += WEIGHTS.POPULAR;
  }

  // +4 if in trending list
  if (context.trendingIds?.includes(candidate.id)) {
    score += WEIGHTS.POPULAR;
  }

  // +3 matches a recently viewed category
  if (context.recentCategories?.includes(candidate.category)) {
    score += WEIGHTS.RECENTLY_VIEWED_CATEGORY;
  }

  return score;
}

/**
 * Rank a list of candidate products by recommendation score.
 * Excludes the current product if provided.
 */
export function rankProducts(
  candidates: ScoringProduct[],
  context: ScoringContext,
  limit = 6,
): ScoredProduct[] {
  const excludeId = context.currentProduct?.id;

  return candidates
    .filter((p) => p.id !== excludeId && p.stock > 0)
    .map((p) => ({ ...p, score: scoreProduct(p, context) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

// ── Recently Viewed helpers (localStorage-based, real product IDs) ──

const RECENTLY_VIEWED_KEY = "recently_viewed_products";
const MAX_RECENTLY_VIEWED = 12;

export interface RecentlyViewedItem {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  category: string;
  stock: number;
  viewedAt: number;
}

export function addRecentlyViewedProduct(product: Omit<RecentlyViewedItem, "viewedAt">): void {
  const existing = getRecentlyViewedProducts();
  const filtered = existing.filter((p) => p.id !== product.id);
  const updated: RecentlyViewedItem[] = [
    { ...product, viewedAt: Date.now() },
    ...filtered,
  ].slice(0, MAX_RECENTLY_VIEWED);
  localStorage.setJSON(RECENTLY_VIEWED_KEY, updated);
}

export function getRecentlyViewedProducts(): RecentlyViewedItem[] {
  return localStorage.getJSON<RecentlyViewedItem[]>(RECENTLY_VIEWED_KEY, []);
}

export function getRecentlyViewedCategories(): string[] {
  const items = getRecentlyViewedProducts();
  return [...new Set(items.map((p) => p.category))];
}

// ── Trending / Click tracking helpers ──

const TRENDING_KEY = "product_click_counts";

export function trackProductClick(productId: string): void {
  const counts = localStorage.getJSON<Record<string, number>>(TRENDING_KEY, {});
  counts[productId] = (counts[productId] || 0) + 1;
  localStorage.setJSON(TRENDING_KEY, counts);
}

export function getProductClickCounts(): Record<string, number> {
  return localStorage.getJSON<Record<string, number>>(TRENDING_KEY, {});
}

export function getTrendingProductIds(limit = 10): string[] {
  const counts = getProductClickCounts();
  return Object.entries(counts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit)
    .map(([id]) => id);
}
