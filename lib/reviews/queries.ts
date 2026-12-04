import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/shared/lib/supabase/types";
import { isPrismaConfigured, prisma } from "../prisma";
import { createClient as createServerClient } from "../supabase/server";
import {
  EMPTY_REVIEW_SUMMARY,
  ReviewError,
  type Review,
  type ReviewListOptions,
  type ReviewStatus,
  type ReviewSummary,
} from "./types";

export type ReviewQueryClient = SupabaseClient<Database>;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RawReview = Omit<
  Review,
  | "status"
  | "moderated_by"
  | "moderated_at"
  | "moderation_reason"
  | "is_featured"
> &
  Partial<
    Pick<
      Review,
      | "status"
      | "moderated_by"
      | "moderated_at"
      | "moderation_reason"
      | "is_featured"
    >
  >;

function normalizeReview(row: RawReview): Review {
  return {
    ...row,
    status: row.status ?? "approved",
    moderated_by: row.moderated_by ?? null,
    moderated_at: row.moderated_at ?? null,
    moderation_reason: row.moderation_reason ?? null,
    is_featured: row.is_featured ?? false,
  };
}

function normalizeRows(rows: unknown): Review[] {
  return (rows as RawReview[]).map(normalizeReview);
}

export async function getProductReviews(
  client: ReviewQueryClient,
  productId: string,
  options: { page?: number; pageSize?: number } = {},
) {
  const pageSize = Math.min(Math.max(options.pageSize ?? 20, 1), 100);
  const page = Math.max(options.page ?? 0, 0);
  const { data, error, count } = await client
    .from("reviews")
    .select("*", { count: "exact" })
    .eq("product_id", productId)
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .range(page * pageSize, page * pageSize + pageSize - 1);
  if (error) throw error;
  return { reviews: normalizeRows(data ?? []), total: count ?? 0, page, pageSize };
}

export async function getReviewSummary(
  client: ReviewQueryClient,
  productId: string,
): Promise<ReviewSummary> {
  const { data, error } = await client
    .from("reviews")
    .select("rating")
    .eq("product_id", productId)
    .eq("status", "approved");
  if (error) throw error;
  if (!data?.length) return EMPTY_REVIEW_SUMMARY;
  const distribution: ReviewSummary["distribution"] = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };
  let total = 0;
  for (const row of data) {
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
    averageRating: Math.round((total / data.length) * 10) / 10,
    totalReviews: data.length,
    distribution,
  };
}

export async function getCustomerReviews(
  client: ReviewQueryClient,
  options: { productId?: string } = {},
) {
  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();
  if (authError) throw authError;
  if (!user)
    throw new ReviewError(
      "UNAUTHENTICATED",
      "You must be signed in to view your reviews.",
    );
  let query = client
    .from("reviews")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (options.productId) query = query.eq("product_id", options.productId);
  const { data, error } = await query;
  if (error) throw error;
  return normalizeRows(data ?? []);
}

export async function getCustomerReviewForProduct(
  client: ReviewQueryClient,
  productId: string,
) {
  const reviews = await getCustomerReviews(client, { productId });
  return reviews[0] ?? null;
}

export async function getAdminReviews(
  client: ReviewQueryClient,
  options: ReviewListOptions = {},
) {
  const filters = options.filters ?? {};
  const sort = options.sort ?? {
    field: "created_at" as const,
    ascending: false,
  };
  const pageSize = Math.min(Math.max(options.pageSize ?? 50, 1), 500);
  const page = Math.max(options.page ?? 0, 0);
  let query = client
    .from("reviews")
    .select("*", { count: "exact" })
    .order(sort.field, { ascending: sort.ascending ?? false });
  if (filters.productId) query = query.eq("product_id", filters.productId);
  if (filters.customerId) query = query.eq("user_id", filters.customerId);
  if (filters.status && filters.status !== "all")
    query = query.eq("status", filters.status);
  if (filters.rating) query = query.eq("rating", filters.rating);
  if (filters.search)
    query = query.ilike("review_text", `%${filters.search}%`);
  const { data, error, count } = await query.range(
    page * pageSize,
    page * pageSize + pageSize - 1,
  );
  if (error) throw error;
  return { reviews: normalizeRows(data ?? []), total: count ?? 0, page, pageSize };
}

export async function getProductReviewsServer(
  productId: string,
  options?: { page?: number; pageSize?: number },
) {
  if (!isPrismaConfigured()) {
    return getProductReviews(await createServerClient(), productId, options);
  }

  const rawPageSize = Number.isFinite(options?.pageSize)
    ? Math.trunc(options!.pageSize!)
    : 20;
  const rawPage = Number.isFinite(options?.page)
    ? Math.trunc(options!.page!)
    : 0;
  const pageSize = Math.min(Math.max(rawPageSize, 1), 100);
  const page = Math.max(rawPage, 0);
  if (!UUID_RE.test(productId)) {
    return { reviews: [], total: 0, page, pageSize };
  }

  const [rows, total] = await Promise.all([
    prisma.review.findMany({
      where: { productId, status: "approved" },
      orderBy: { createdAt: "desc" },
      skip: page * pageSize,
      take: pageSize,
    }),
    prisma.review.count({ where: { productId, status: "approved" } }),
  ]);

  const reviews: Review[] = rows.map((row) => ({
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
  }));

  return { reviews, total, page, pageSize };
}

export async function getReviewSummaryServer(
  productId: string,
): Promise<ReviewSummary> {
  if (!isPrismaConfigured()) {
    return getReviewSummary(await createServerClient(), productId);
  }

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
