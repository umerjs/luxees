import { prisma } from '../prisma';
import { createClient as createServerClient } from '../supabase/server';
import {
  ReviewError,
  type CreateReviewInput,
  type ModerationInput,
  type Review,
  type ReviewMutationResult,
  type UpdateReviewInput,
} from './types';
import {
  validateCreateReview,
  validateModeration,
  validateUpdateReview,
} from './validation';

type ReviewRow = {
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
};

function mapReview(row: ReviewRow): Review {
  return {
    id: row.id,
    user_id: row.userId,
    product_id: row.productId,
    rating: row.rating,
    review_text: row.reviewText,
    status: (row.status ?? 'pending') as Review["status"],
    is_featured: row.isFeatured ?? false,
    moderation_reason: row.moderationReason ?? null,
    moderated_at: row.moderatedAt ? row.moderatedAt.toISOString() : null,
    moderated_by: row.moderatedBy ?? null,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

async function requireUser() {
  const client = await createServerClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();

  if (error) throw error;
  if (!user) {
    throw new ReviewError(
      "UNAUTHENTICATED",
      "You must be signed in to manage reviews.",
    );
  }

  return user;
}

async function requireAdmin() {
  const user = await requireUser();
  const role = await prisma.userRole.findFirst({
    where: { userId: user.id, role: 'admin', active: true },
    select: { id: true },
  });

  if (!role) {
    throw new ReviewError("UNAUTHORIZED", "Admin access is required.");
  }

  return user;
}

export async function createReview(
  input: CreateReviewInput,
): Promise<ReviewMutationResult> {
  const user = await requireUser();
  const value = validateCreateReview(input);

  try {
    const row = await prisma.review.create({
      data: {
        productId: value.productId,
        userId: user.id,
        rating: value.rating,
        reviewText: value.reviewText,
      },
    });

    return { review: mapReview(row) };
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      throw new ReviewError(
        "DUPLICATE",
        "You have already reviewed this product.",
      );
    }
    throw error;
  }
}

export async function updateOwnReview(
  input: UpdateReviewInput,
): Promise<ReviewMutationResult> {
  const user = await requireUser();
  const value = validateUpdateReview(input);

  const existing = await prisma.review.findFirst({
    where: { id: value.reviewId, userId: user.id },
    select: { id: true },
  });

  if (!existing) {
    throw new ReviewError(
      "NOT_FOUND",
      "Review not found or access denied.",
    );
  }

  const row = await prisma.review.update({
    where: { id: value.reviewId },
    data: {
      ...(value.rating === undefined ? {} : { rating: value.rating }),
      ...(value.reviewText === undefined
        ? {}
        : { reviewText: value.reviewText }),
    },
  });

  return { review: mapReview(row) };
}

export async function deleteOwnReview(reviewId: string): Promise<void> {
  const user = await requireUser();
  const result = await prisma.review.deleteMany({
    where: { id: reviewId, userId: user.id },
  });

  if (!result.count) {
    throw new ReviewError(
      "NOT_FOUND",
      "Review not found or access denied.",
    );
  }
}

export async function moderateReview(
  input: ModerationInput,
): Promise<ReviewMutationResult> {
  const user = await requireAdmin();
  const value = validateModeration(input);

  const existing = await prisma.review.findUnique({
    where: { id: value.reviewId },
    select: { id: true },
  });

  if (!existing) {
    throw new ReviewError(
      "NOT_FOUND",
      "Review not found or access denied.",
    );
  }

  const row = await prisma.review.update({
    where: { id: value.reviewId },
    data: {
      status: value.status,
      moderatedBy: user.id,
      moderatedAt: new Date(),
      moderationReason: value.reason ?? null,
      ...(value.featured === undefined
        ? {}
        : { isFeatured: value.featured }),
    },
  });

  return { review: mapReview(row) };
}

export async function moderateReviewServer(input: ModerationInput) {
  return moderateReview(input);
}

export async function createReviewServer(input: CreateReviewInput) {
  return createReview(input);
}
