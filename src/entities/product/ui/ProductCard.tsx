"use client";

import { useState, memo, useCallback, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Heart, ShoppingBag, Star, AlertCircle } from "lucide-react";
import { useFavorites } from "@/features/cart/hooks/useFavorites";
import { useCart } from "@/app/providers/CartContext";
import { logger } from "@/shared/lib/logger";
import { cn, formatCurrency } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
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
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='533' viewBox='0 0 400 533'%3E%3Crect fill='%231a1a1a' width='400' height='533'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='16' fill='%23555555'%3ENo Image%3C/text%3E%3C/svg%3E";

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
              toast.success("Added to cart!", {
                description: `${name} is now in your collection`,
                action: {
                  label: "View Cart",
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

    return (
      <article
        className="group relative flex h-full flex-col"
        aria-label={`${name} product card`}
      >
        <div className="relative block overflow-hidden rounded-2xl bg-muted/40 ring-1 ring-border/50 transition-all duration-500 group-hover:ring-foreground/20 group-hover:shadow-[0_20px_50px_-20px_hsl(var(--foreground)/0.25)]">
          <Link
            href={productUrl}
            className="relative block aspect-[4/5] overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={`View details for ${name}`}
          >
            {imageLoading && (
              <div className="absolute inset-0 animate-pulse bg-linear-to-br from-muted/60 to-muted/30" />
            )}

            {priority ? (
              <OptimizedImage
                src={displayImage}
                alt={`${name} - ${category}`}
                priority
                className={cn(
                  "h-full w-full object-cover transition-all [transition-duration:900ms] [transition-timing-function:cubic-bezier(0.25,0.46,0.45,0.94)]",
                  "group-hover:scale-[1.06]",
                  imageLoading ? "opacity-0" : "opacity-100",
                  isSoldOut && "grayscale-[60%]",
                )}
                onLoad={() => setImageLoading(false)}
                onError={() => {
                  setImageError(true);
                  setImageLoading(false);
                }}
              />
            ) : (
              <img
                src={displayImage}
                alt={`${name} - ${category}`}
                loading="lazy"
                decoding="async"
                className={cn(
                  "h-full w-full object-cover transition-all [transition-duration:900ms] [transition-timing-function:cubic-bezier(0.25,0.46,0.45,0.94)]",
                  "group-hover:scale-[1.06]",
                  imageLoading ? "opacity-0" : "opacity-100",
                  isSoldOut && "grayscale-[60%]",
                )}
                onLoad={() => setImageLoading(false)}
                onError={() => {
                  setImageError(true);
                  setImageLoading(false);
                }}
              />
            )}

            <div
              className="absolute inset-0 bg-linear-to-t from-black/40 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              aria-hidden="true"
            />
          </Link>

          <div className="pointer-events-none absolute left-2 top-2 z-10 flex flex-col items-start gap-1 sm:left-3 sm:top-3 sm:gap-1.5">
            {discountPercent > 0 && (
              <span className="rounded-md bg-foreground px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-background shadow-sm sm:px-2 sm:text-[10px]">
                −{discountPercent}%
              </span>
            )}
            {isNew && discountPercent === 0 && (
              <span className="rounded-md bg-primary px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary-foreground shadow-sm sm:px-2 sm:text-[10px]">
                NEW
              </span>
            )}
            {isLowStock && !isSoldOut && (
              <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-400 shadow-sm sm:px-2 sm:text-[10px]">
                Only {stock} left
              </span>
            )}
          </div>

          <button
            onClick={handleToggleFavorite}
            disabled={loading || isTogglingFavorite}
            className={cn(
              "absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-all duration-300 sm:right-3 sm:top-3 sm:h-9 sm:w-9",
              "shadow-md hover:scale-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              favoriteActive
                ? "bg-rose-500/15 text-rose-400"
                : "bg-background/85 text-foreground hover:bg-background",
            )}
            aria-label={
              favoriteActive ? "Remove from wishlist" : "Add to wishlist"
            }
            aria-pressed={favoriteActive}
          >
            <Heart
              className={cn(
                "h-4 w-4 transition-all sm:h-[17px] sm:w-[17px]",
                favoriteActive && "fill-current",
                isTogglingFavorite && "animate-pulse",
              )}
              aria-hidden="true"
            />
          </button>

          <div className="absolute inset-x-2 bottom-2 z-10 flex items-center gap-1.5 opacity-100 transition-all duration-300 ease-out sm:inset-x-3 sm:bottom-3 sm:gap-2 lg:translate-y-3 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100">
            {(onAddToCart || useBuiltInCart) && !isSoldOut && (
              <Button
                onClick={handleAddToCart}
                disabled={isAddingToCart}
                size="sm"
                className="h-9 flex-1 rounded-lg bg-foreground text-[12px] text-background shadow-lg backdrop-blur-sm hover:bg-foreground/90 disabled:opacity-60 sm:h-10 sm:rounded-xl sm:text-sm"
              >
                {isAddingToCart ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                ) : (
                  <>
                    <ShoppingBag
                      className="mr-1 h-3.5 w-3.5 sm:mr-1.5 sm:h-4 sm:w-4"
                      strokeWidth={2.25}
                    />
                    <span className="hidden xs:inline sm:inline">
                      Add to Cart
                    </span>
                    <span className="xs:hidden sm:hidden">Add</span>
                  </>
                )}
              </Button>
            )}
            <Link
              href={productUrl}
              onClick={(e) => e.stopPropagation()}
              aria-label={`Quick view ${name}`}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background/95 text-foreground shadow-lg backdrop-blur-sm transition-colors hover:bg-background sm:h-10 sm:w-10 sm:rounded-xl"
            >
              <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.25} />
            </Link>
          </div>

          {isSoldOut && (
            <div
              className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-background/40 backdrop-blur-[2px]"
              aria-hidden="true"
            >
              <span className="rounded-full bg-foreground px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-background shadow-lg sm:px-5 sm:py-2 sm:text-[11px]">
                Sold Out
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col px-0.5 pt-3 sm:px-1 sm:pt-4">
          <div className="mb-1 flex items-center justify-between gap-2 sm:mb-1.5">
            <p className="truncate text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground sm:text-[10px] sm:tracking-[0.16em]">
              {category}
            </p>
            {rating !== undefined && rating > 0 && (
              <span className="flex shrink-0 items-center gap-0.5 text-[10px] font-semibold text-foreground sm:gap-1 sm:text-[11px]">
                <Star
                  className="h-2.5 w-2.5 fill-amber-400 text-amber-400 sm:h-3 sm:w-3"
                  strokeWidth={1.5}
                />
                {rating.toFixed(1)}
                {reviewCount !== undefined && reviewCount > 0 && (
                  <span className="font-normal text-muted-foreground">
                    ({reviewCount})
                  </span>
                )}
              </span>
            )}
          </div>

          <Link
            href={productUrl}
            className="rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <h3
              className="line-clamp-2 min-h-[2.4rem] font-display text-[13px] font-semibold leading-[1.3] tracking-tight text-foreground transition-colors duration-300 group-hover:text-primary sm:min-h-[2.6rem] sm:text-[15px]"
              title={name}
            >
              {name}
            </h3>
          </Link>

          <div className="mt-1.5 flex items-baseline gap-1.5 sm:mt-2 sm:gap-2">
            <p className="text-[15px] font-bold leading-none tracking-tight text-foreground sm:text-[17px]">
              {formatCurrency(price)}
            </p>
            {originalPrice && originalPrice > price && (
              <p className="text-[11px] font-medium text-muted-foreground line-through sm:text-xs">
                {formatCurrency(originalPrice)}
              </p>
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
