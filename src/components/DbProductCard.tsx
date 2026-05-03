import { useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { Eye, Heart, ShoppingBag, Star } from "lucide-react";
import { useFavorites } from "@/hooks/useFavorites";
import { logger } from "@/lib/logger";
import { cn, formatCurrency } from "@/lib/utils";
import { Button } from "./ui/button";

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
  onAddToCart?: () => void;
}

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='533' viewBox='0 0 400 533'%3E%3Crect fill='%23f1f5f9' width='400' height='533'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='20' fill='%2394a3b8'%3ENo Image%3C/text%3E%3C/svg%3E";

export const DbProductCard = ({
  id,
  name,
  price,
  originalPrice,
  imageUrl,
  category,
  stock = 10,
  rating,
  reviewCount,
  onAddToCart,
}: DbProductCardProps) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [isTogglingFavorite, setIsTogglingFavorite] = useState(false);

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

  const handleToggleFavorite = async (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (loading || isTogglingFavorite) return;
    setIsTogglingFavorite(true);
    try {
      await toggleFavorite(id);
    } finally {
      setIsTogglingFavorite(false);
    }
  };

  const handleAddToCart = async (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onAddToCart || isSoldOut || isAddingToCart) return;
    setIsAddingToCart(true);
    try {
      await onAddToCart();
    } finally {
      setIsAddingToCart(false);
    }
  };

  return (
    <article
      className="group relative flex h-full flex-col"
      aria-label={`${name} product card`}
    >
      {/* IMAGE */}
      <Link
        to={productUrl}
        className="relative block overflow-hidden rounded-2xl bg-muted/40 ring-1 ring-border/50 transition-all duration-500 group-hover:ring-foreground/20 group-hover:shadow-[0_20px_50px_-20px_hsl(var(--foreground)/0.25)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        aria-label={`View details for ${name}`}
      >
        <div className="relative aspect-[4/5] overflow-hidden">
          {imageLoading && (
            <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-muted/60 to-muted/30" />
          )}

          <img
            src={displayImage}
            alt={`${name} - ${category}`}
            loading="lazy"
            decoding="async"
            className={cn(
              "h-full w-full object-cover transition-all duration-[900ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)]",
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

          {/* Subtle bottom vignette only on hover for CTA contrast */}
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            aria-hidden="true"
          />
        </div>

        {/* Top-left badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {discountPercent > 0 && (
            <span className="rounded-md bg-foreground px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-background shadow-sm">
              −{discountPercent}%
            </span>
          )}
          {isLowStock && !isSoldOut && (
            <span className="rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
              Only {stock} left
            </span>
          )}
        </div>

        {/* Wishlist (top-right, always visible) */}
        <button
          onClick={handleToggleFavorite}
          disabled={loading || isTogglingFavorite}
          className={cn(
            "absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-all duration-300",
            "shadow-md hover:scale-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60",
            "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
            favoriteActive
              ? "bg-rose-500 text-white"
              : "bg-background/85 text-foreground hover:bg-background",
          )}
          aria-label={favoriteActive ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={favoriteActive}
        >
          <Heart
            className={cn(
              "h-[17px] w-[17px] transition-all",
              favoriteActive && "fill-current",
              isTogglingFavorite && "animate-pulse",
            )}
            aria-hidden="true"
          />
        </button>

        {/* Quick action bar — slides up on hover */}
        <div className="absolute inset-x-3 bottom-3 flex translate-y-3 items-center gap-2 opacity-0 transition-all duration-400 ease-out group-hover:translate-y-0 group-hover:opacity-100">
          {onAddToCart && !isSoldOut && (
            <Button
              onClick={handleAddToCart}
              disabled={isAddingToCart}
              size="sm"
              className="h-10 flex-1 rounded-xl bg-foreground text-background shadow-lg backdrop-blur-sm hover:bg-foreground/90 disabled:opacity-60"
            >
              {isAddingToCart ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
              ) : (
                <>
                  <ShoppingBag className="mr-1.5 h-4 w-4" strokeWidth={2.25} />
                  Add to Cart
                </>
              )}
            </Button>
          )}
          <Link
            to={productUrl}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Quick view ${name}`}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-background/95 text-foreground shadow-lg backdrop-blur-sm transition-colors hover:bg-background"
          >
            <Eye className="h-4 w-4" strokeWidth={2.25} />
          </Link>
        </div>

        {/* Sold-out overlay */}
        {isSoldOut && (
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center bg-background/40 backdrop-blur-[2px]"
            aria-hidden="true"
          >
            <span className="rounded-full bg-foreground px-5 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-background shadow-lg">
              Sold Out
            </span>
          </div>
        )}
      </Link>

      {/* INFO */}
      <div className="flex flex-1 flex-col px-1 pt-4">
        {/* Category + rating row */}
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {category}
          </p>
          {rating !== undefined && rating > 0 && (
            <span className="flex shrink-0 items-center gap-1 text-[11px] font-semibold text-foreground">
              <Star
                className="h-3 w-3 fill-amber-400 text-amber-400"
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

        {/* Title */}
        <Link
          to={productUrl}
          className="rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <h3
            className="line-clamp-2 min-h-[2.6rem] font-display text-[15px] font-semibold leading-[1.3] tracking-tight text-foreground transition-colors duration-300 group-hover:text-primary"
            title={name}
          >
            {name}
          </h3>
        </Link>

        {/* Price */}
        <div className="mt-2 flex items-baseline gap-2">
          <p className="text-[17px] font-bold leading-none tracking-tight text-foreground">
            {formatCurrency(price)}
          </p>
          {originalPrice && originalPrice > price && (
            <p className="text-xs font-medium text-muted-foreground line-through">
              {formatCurrency(originalPrice)}
            </p>
          )}
        </div>
      </div>
    </article>
  );
};
