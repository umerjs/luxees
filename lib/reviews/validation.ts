import { z } from "zod";
import type {
  CreateReviewInput,
  ModerationInput,
  ReviewRating,
  UpdateReviewInput,
} from "./types";

const productId = z.string().uuid("A valid product is required.");
const reviewId = z.string().uuid("A valid review is required.");
const rating = z.number().int().min(1).max(5) as z.ZodType<ReviewRating>;
const reviewText = z
  .string()
  .trim()
  .min(10, "Review must be at least 10 characters.")
  .max(2000, "Review must be 2000 characters or fewer.");

export const createReviewSchema = z.object({ productId, rating, reviewText });
export const updateReviewSchema = z
  .object({
    reviewId,
    rating: rating.optional(),
    reviewText: reviewText.optional(),
  })
  .refine(
    (value) => value.rating !== undefined || value.reviewText !== undefined,
    "At least one field is required.",
  );
export const moderationSchema = z.object({
  reviewId,
  status: z.enum(["approved", "rejected"]),
  reason: z.string().trim().max(1000).optional(),
  featured: z.boolean().optional(),
});

export function validateCreateReview(input: CreateReviewInput) {
  return createReviewSchema.parse(input);
}
export function validateUpdateReview(input: UpdateReviewInput) {
  return updateReviewSchema.parse(input);
}
export function validateModeration(input: ModerationInput) {
  return moderationSchema.parse(input);
}
