import { prisma } from "../prisma";
import {
  EMPTY_REVIEW_SUMMARY,
  type Review,
  type ReviewStatus,
  type ReviewSummary,
} from "./types";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function mapPrismaReview(row: {
  id: string;
  userId: string;
  productId: string;
  rating: number;
  reviewText: string | null;
  status: string | null;
  isFeatured: boolean | null;
  moderationReason: string | null;
  moderatedAt: Date | null;
  moderatedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}): Review {
  return {
    id: row.id,
    user_id: row.userId,
    product_id: row.productId,
    rating: row.rating,
    review_text: row.reviewText,
    status: (row.status ?? "approved") as ReviewStatus,
    is_featured: row.isFeatured ?? false,
    moderation_reason: row.moderationReason ?? null,
    moderated_at: row.moderatedAt ? row.moderatedAt.toISOString() : null,
    moderated_by: row.moderatedBy ?? null,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

export async function getProductReviewsServer(
  productId: string,
  options?: { page?: number; pageSize?: number },
) {
  if (!UUID_RE.test(productId)) {
    return {
      reviews: [] as Review[],
      total: 0,
      page: Math.max(Number.isFinite(options?.page) ? Math.trunc(options!.page!) : 0, 0),
      pageSize: 20,
    };
  }

  const rawPageSize = Number.isFinite(options?.pageSize)
    ? Math.trunc(options!.pageSize!)
    : 20;
  const rawPage = Number.isFinite(options?.page)
    ? Math.trunc(options!.page!)
    : 0;
  const pageSize = Math.min(Math.max(rawPageSize, 1), 100);
  const page = Math.max(rawPage, 0);

  const [rows, total] = await Promise.all([
    prisma.review.findMany({
      where: { productId, status: "approved" },
      orderBy: { createdAt: "desc" },
      skip: page * pageSize,
      take: pageSize,
    }),
    prisma.review.count({ where: { productId, status: "approved" } }),
  ]);

  return { reviews: rows.map(mapPrismaReview), total, page, pageSize };
}

export async function getReviewSummaryServer(
  productId: string,
): Promise<ReviewSummary> {
  if (!UUID_RE.test(productId)) {
    return EMPTY_REVIEW_SUMMARY;
  }

  const rows = await prisma.review.findMany({
    where: { productId, status: "approved" },
    select: { rating: true },
  });

  if (!rows.length) return EMPTY_REVIEW_SUMMARY;

  const distribution: ReviewSummary["distribution"] = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };
  let total = 0;
  for (const row of rows) {
    const value = Math.min(5, Math.max(1, Math.round(row.rating))) as
      | 1
      | 2
      | 3
      | 4
      | 5;
    distribution[value] += 1;
    total += row.rating;
  }

  return {
    averageRating: Math.round((total / rows.length) * 10) / 10,
    totalReviews: rows.length,
    distribution,
  };
}
