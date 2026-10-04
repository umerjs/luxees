import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/shared/lib/supabase/types";
import { createClient as createServerClient } from "../supabase/server";
import { ReviewError, type CreateReviewInput, type ModerationInput, type Review, type ReviewMutationResult, type UpdateReviewInput } from "./types";
import { validateCreateReview, validateModeration, validateUpdateReview } from "./validation";

export type ReviewMutationClient = SupabaseClient<Database>;
type MutationRow = Review;

async function requireUser(client: ReviewMutationClient) { const { data: { user }, error } = await client.auth.getUser(); if (error) throw error; if (!user) throw new ReviewError("UNAUTHENTICATED", "You must be signed in to manage reviews."); return user; }

export async function createReview(client: ReviewMutationClient, input: CreateReviewInput): Promise<ReviewMutationResult> {
  const user = await requireUser(client); const value = validateCreateReview(input);
  const { data, error } = await client.from("reviews").insert({ product_id: value.productId, user_id: user.id, rating: value.rating, review_text: value.reviewText }).select("*").single();
  if (error) { if (error.code === "23505") throw new ReviewError("DUPLICATE", "You have already reviewed this product."); throw error; }
  return { review: data as unknown as MutationRow };
}

export async function updateOwnReview(client: ReviewMutationClient, input: UpdateReviewInput): Promise<ReviewMutationResult> { const user = await requireUser(client); const value = validateUpdateReview(input); const update = { ...(value.rating === undefined ? {} : { rating: value.rating }), ...(value.reviewText === undefined ? {} : { review_text: value.reviewText }) }; const { data, error } = await client.from("reviews").update(update).eq("id", value.reviewId).eq("user_id", user.id).select("*").maybeSingle(); if (error) throw error; if (!data) throw new ReviewError("NOT_FOUND", "Review not found or access denied."); return { review: data as unknown as MutationRow }; }

export async function deleteOwnReview(client: ReviewMutationClient, reviewId: string) { const user = await requireUser(client); const { error, count } = await client.from("reviews").delete({ count: "exact" }).eq("id", reviewId).eq("user_id", user.id); if (error) throw error; if (!count) throw new ReviewError("NOT_FOUND", "Review not found or access denied."); }

async function requireAdmin(client: ReviewMutationClient) { const user = await requireUser(client); const { data, error } = await client.from("user_roles").select("role, active").eq("user_id", user.id).eq("role", "admin").eq("active", true).maybeSingle(); if (error) throw error; if (!data) throw new ReviewError("UNAUTHORIZED", "Admin access is required."); return user; }

export async function moderateReview(client: ReviewMutationClient, input: ModerationInput): Promise<ReviewMutationResult> { const user = await requireAdmin(client); const value = validateModeration(input); const { data, error } = await client.from("reviews").update({ status: value.status, moderated_by: user.id, moderated_at: new Date().toISOString(), moderation_reason: value.reason ?? null, ...(value.featured === undefined ? {} : { is_featured: value.featured }) }).eq("id", value.reviewId).select("*").maybeSingle(); if (error) throw error; if (!data) throw new ReviewError("NOT_FOUND", "Review not found or access denied."); return { review: data as unknown as MutationRow }; }

export async function moderateReviewServer(input: ModerationInput) { return moderateReview(await createServerClient(), input); }
export async function createReviewServer(input: CreateReviewInput) { return createReview(await createServerClient(), input); }
