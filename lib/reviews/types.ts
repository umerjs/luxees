import type { Database } from "../../src/shared/lib/supabase/types";

export type ReviewStatus = "pending" | "approved" | "rejected";
export type ReviewRating = 1 | 2 | 3 | 4 | 5;

export type Review = Database["public"]["Tables"]["reviews"]["Row"] & {
  status: ReviewStatus;
  moderated_by: string | null;
  moderated_at: string | null;
  moderation_reason: string | null;
  is_featured: boolean;
};

export interface ReviewWithCustomer extends Review {
  customer: { id: string; full_name: string | null } | null;
}

export interface ReviewWithProduct extends Review {
  product: { id: string; name: string } | null;
}

export interface ReviewSummary {
  averageRating: number;
  totalReviews: number;
  distribution: Record<ReviewRating, number>;
}

export interface CreateReviewInput {
  productId: string;
  rating: ReviewRating;
  reviewText: string;
}

export interface UpdateReviewInput {
  reviewId: string;
  rating?: ReviewRating;
  reviewText?: string;
}

export interface ReviewFilters {
  productId?: string;
  customerId?: string;
  status?: ReviewStatus | "all";
  rating?: ReviewRating;
  search?: string;
}

export interface ReviewSortOptions {
  field: "created_at" | "updated_at" | "rating";
  ascending?: boolean;
}

export interface ReviewListOptions {
  filters?: ReviewFilters;
  sort?: ReviewSortOptions;
  page?: number;
  pageSize?: number;
}

export interface ReviewMutationResult {
  review: Review;
}

export interface ModerationInput {
  reviewId: string;
  status: Exclude<ReviewStatus, "pending">;
  reason?: string;
  featured?: boolean;
}

export type ReviewRow = Review;
export type ReviewInsert = Database["public"]["Tables"]["reviews"]["Insert"];
export type ReviewUpdate = Database["public"]["Tables"]["reviews"]["Update"];

export class ReviewError extends Error {
  constructor(
    public readonly code:
      | "UNAUTHENTICATED"
      | "UNAUTHORIZED"
      | "NOT_FOUND"
      | "VALIDATION"
      | "DUPLICATE"
      | "DATABASE",
    message: string,
  ) {
    super(message);
    this.name = "ReviewError";
  }
}

export const EMPTY_REVIEW_SUMMARY: ReviewSummary = {
  averageRating: 0,
  totalReviews: 0,
  distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
};
