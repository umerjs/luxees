"use client";

import { useState, memo, useCallback, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, ShoppingBag, Star } from "lucide-react";
import { useFavorites } from "@/features/cart/hooks/useFavorites";
import { useCart } from "@/app/providers/CartContext";
import { logger } from "@/shared/lib/logger";
import { cn, formatCurrency } from "@/shared/lib/utils";
import { OptimizedImage } from "@/shared/ui/OptimizedImage";
import { toast } from "sonner";

interface DbProductCardProps {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  imageUrl?: string | null;
  category: string;
  stock?: number;
  rating?: number;
  reviewCount?: number;
  isNew?: boolean;
  priority?: boolean;
  onAddToCart?: () => void;
  useBuiltInCart?: boolean;
}

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='533' viewBox='0 0 400 533'%3E%3Crect fill='%23262420' width='400' height='533'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='16' fill='%23807a70'%3ENo image%3C/text%3E%3C/svg%3E";

export const ProductCard = memo(
  ({
    id,
    name,
    price,
    originalPrice,
    imageUrl,
    category,
    stock = 10,
    rating,
    reviewCount,
    isNew = false,
    priority = false,
    onAddToCart,
    useBuiltInCart = false,
  }: DbProductCardProps) => {
    const [imageError, setImageError] = useState(false);
    const [imageLoading, setImageLoading] = useState(true);
    const [isAddingToCart, setIsAddingToCart] = useState(false);
    const [isTogglingFavorite, setIsTogglingFavorite] = useState(false);

    const { addToCart } = useCart();
    const router = useRouter();

    const isValidPrice = !isNaN(Number(price)) && Number(price) >= 0;
    if (!isValidPrice) {
      logger.error(`Invalid price for product ${id}: ${price}`);
    }

    const { isFavorite, toggleFavorite, loading } = useFavorites();
    const displayImage = imageError || !imageUrl ? FALLBACK_IMAGE : imageUrl;
    const productUrl = `/products/${id}`;
    const favoriteActive = isFavorite(id);

    const isSoldOut = stock <= 0;
    const isLowStock = stock > 0 && stock <= 5;
    const discountPercent =
      originalPrice && originalPrice > price
        ? Math.round((1 - price / originalPrice) * 100)
        : 0;

    const handleToggleFavorite = useCallback(
      async (e: MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (loading || isTogglingFavorite) return;
        setIsTogglingFavorite(true);
        try {
          await toggleFavorite(id);
        } finally {
          setIsTogglingFavorite(false);
        }
      },
      [id, loading, isTogglingFavorite, toggleFavorite],
    );

    const handleAddToCart = useCallback(
      async (e: MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (isSoldOut || isAddingToCart) return;
        setIsAddingToCart(true);
        try {
          if (onAddToCart) {
            await onAddToCart();
          } else if (useBuiltInCart) {
            const success = await addToCart(String(id), null, 1);
            if (success) {
              toast.success("Added to bag", {
                description: name,
                action: {
                  label: "View bag",
                  onClick: () => router.push("/cart"),
                },
              });
            }
          }
        } finally {
          setIsAddingToCart(false);
        }
      },
      [
        isSoldOut,
        isAddingToCart,
        onAddToCart,
        useBuiltInCart,
        addToCart,
        id,
        name,
        router,
      ],
    );

    const imgClass = cn(
      "h-full w-full object-cover transition-opacity duration-[var(--dur-long)] ease-[var(--ease-out)]",
      imageLoading ? "opacity-0" : "opacity-100",
      isSoldOut && "grayscale-[60%]",
    );
    const onImgError = () => {
      setImageError(true);
      setImageLoading(false);
    };
    const tag = isSoldOut
      ? "Sold out"
      : discountPercent > 0
        ? `${discountPercent}% off`
        : isNew
          ? "New"
          : isLowStock
            ? `Only ${stock} left`
            : null;

    return (
      <article
        className="group relative flex h-full flex-col"
        aria-label={`${name} product card`}
      >
        <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-muted">
          <Link
            href={productUrl}
            className="relative block aspect-[4/5] overflow-hidden"
            aria-label={`View details for ${name}`}
          >
            {imageLoading && (
              <div className="absolute inset-0 animate-pulse bg-muted" />
            )}
            {priority ? (
              <OptimizedImage
                src={displayImage}
                alt={`${name} - ${category}`}
                priority
                className={imgClass}
                onLoad={() => setImageLoading(false)}
                onError={onImgError}
              />
            ) : (
              <img
                src={displayImage}
                alt={`${name} - ${category}`}
                loading="lazy"
                decoding="async"
                className={imgClass}
                onLoad={() => setImageLoading(false)}
                onError={onImgError}
              />
            )}
          </Link>

          {tag && (
            <span
              className={cn(
                "pointer-events-none absolute left-3 top-3 z-10 rounded-sm px-2 py-1 text-xs font-medium",
                isSoldOut || isLowStock
                  ? "bg-background text-foreground"
                  : "bg-primary text-primary-foreground",
              )}
            >
              {tag}
            </span>
          )}

          <button
            type="button"
            onClick={handleToggleFavorite}
            disabled={loading || isTogglingFavorite}
            className={cn(
              "absolute right-1.5 top-1.5 z-10 flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-[var(--dur-short)] disabled:cursor-not-allowed disabled:opacity-60",
              favoriteActive
                ? "text-primary"
                : "text-[var(--color-on-image)] [filter:drop-shadow(0_1px_2px_var(--color-scrim))] hover:text-primary",
            )}
            aria-label={
              favoriteActive ? "Remove from wishlist" : "Add to wishlist"
            }
            aria-pressed={favoriteActive}
          >
            <Heart
              className={cn(
                "h-[18px] w-[18px]",
                favoriteActive && "fill-current",
                isTogglingFavorite && "animate-pulse",
              )}
              aria-hidden="true"
            />
          </button>

          {(onAddToCart || useBuiltInCart) && !isSoldOut && (
            <div className="absolute inset-x-3 bottom-3 z-10 transition-[transform,opacity] duration-[var(--dur-short)] ease-[var(--ease-out)] lg:translate-y-2 lg:opacity-0 lg:group-focus-within:translate-y-0 lg:group-focus-within:opacity-100 lg:group-hover:translate-y-0 lg:group-hover:opacity-100">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isAddingToCart}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-background text-sm font-medium text-foreground transition-colors duration-[var(--dur-short)] hover:bg-primary hover:text-primary-foreground disabled:opacity-60"
              >
                {isAddingToCart ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    Add to bag
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col pt-3 sm:pt-4">
          <div className="flex items-start justify-between gap-3">
            <Link
              href={productUrl}
              className="min-w-0 text-[0.9375rem] leading-snug text-foreground decoration-primary underline-offset-4 hover:underline"
            >
              <h3
                className="line-clamp-2 font-sans text-[0.9375rem] font-normal leading-snug tracking-normal"
                title={name}
              >
                {name}
              </h3>
            </Link>
            <div className="shrink-0 text-right tabular-nums">
              <p className="text-[0.9375rem] font-medium text-foreground">
                {formatCurrency(price)}
              </p>
              {originalPrice && originalPrice > price && (
                <p className="text-sm text-muted-foreground line-through">
                  {formatCurrency(originalPrice)}
                </p>
              )}
            </div>
          </div>
          <div className="mt-1 flex items-center gap-3 text-sm text-muted-foreground">
            <span className="truncate capitalize">{category}</span>
            {rating !== undefined && rating > 0 && (
              <span className="flex shrink-0 items-center gap-1">
                <Star
                  className="h-3 w-3 fill-primary text-primary"
                  aria-hidden="true"
                />
                <span className="tabular-nums">{rating.toFixed(1)}</span>
                {reviewCount !== undefined && reviewCount > 0 && (
                  <span className="tabular-nums">({reviewCount})</span>
                )}
              </span>
            )}
          </div>
        </div>
      </article>
    );
  },
  (prevProps, nextProps) => {
    return (
      prevProps.id === nextProps.id &&
      prevProps.name === nextProps.name &&
      prevProps.price === nextProps.price &&
      prevProps.originalPrice === nextProps.originalPrice &&
      prevProps.imageUrl === nextProps.imageUrl &&
      prevProps.category === nextProps.category &&
      prevProps.stock === nextProps.stock &&
      prevProps.rating === nextProps.rating &&
      prevProps.reviewCount === nextProps.reviewCount &&
      prevProps.isNew === nextProps.isNew &&
      prevProps.priority === nextProps.priority
    );
  },
);

ProductCard.displayName = "DbProductCard";
