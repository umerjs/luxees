import { useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Heart, ShoppingCart, Star } from "lucide-react";
import { useFavorites } from "@/hooks/useFavorites";
import { logger } from "@/lib/logger";
import { formatCurrency } from "@/lib/utils";
import { Button } from "./ui/button";
import { Card } from "./ui/card";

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
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='533' viewBox='0 0 400 533'%3E%3Crect fill='%23e5e7eb' width='400' height='533'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='24' fill='%239ca3af'%3ENo Image%3C/text%3E%3C/svg%3E";

const getStockStatus = (stock: number) => {
  if (stock <= 0) {
    return {
      label: "Sold Out",
      available: false,
      lowStock: false,
      badgeClass: "bg-red-600/95 text-white",
    };
  }

  if (stock <= 5) {
    return {
      label: `Only ${stock} left`,
      available: true,
      lowStock: true,
      badgeClass: "bg-amber-500/95 text-white",
    };
  }

  return {
    label: "In Stock",
    available: true,
    lowStock: false,
    badgeClass: "bg-emerald-600/95 text-white",
  };
};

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

  const stockStatus = getStockStatus(stock);
  const { isFavorite, toggleFavorite, loading } = useFavorites();
  const displayImage = imageError || !imageUrl ? FALLBACK_IMAGE : imageUrl;
  const productUrl = `/products/${id}`;

  const discountPercent =
    originalPrice && originalPrice > price
      ? Math.round((1 - price / originalPrice) * 100)
      : 0;
  const favoriteActive = isFavorite(id);

  const handleToggleFavorite = async (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (loading || isTogglingFavorite) return;

    setIsTogglingFavorite(true);
    try {
      await toggleFavorite(id);
    } finally {
      setIsTogglingFavorite(false);
    }
  };

  const handleAddToCart = async () => {
    if (!onAddToCart || !stockStatus.available || isAddingToCart) return;

    setIsAddingToCart(true);
    try {
      await onAddToCart();
    } finally {
      setIsAddingToCart(false);
    }
  };

  return (
    <Card
      className="card-modern group relative h-full overflow-hidden rounded-2xl border border-border/60 bg-card/95 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
      role="article"
      aria-label={`${name} product card`}
    >
      <div className="relative">
        <Link
          to={productUrl}
          className="block"
          aria-label={`View details for ${name}`}
        >
          <div className="relative aspect-[3/4] overflow-hidden bg-muted/30">
            {imageLoading && (
              <div className="absolute inset-0 animate-pulse bg-muted/70" />
            )}

            <img
              src={displayImage}
              alt={`${name} - ${category}`}
              loading="lazy"
              decoding="async"
              className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
                imageLoading ? "opacity-0" : "opacity-100"
              }`}
              onLoad={() => setImageLoading(false)}
              onError={() => {
                setImageError(true);
                setImageLoading(false);
              }}
            />

            <div
              className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent"
              aria-hidden="true"
            />
          </div>
        </Link>

        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {discountPercent > 0 && (
              <span className="pointer-events-auto inline-flex items-center rounded-full bg-destructive px-2.5 py-1 text-[11px] font-bold text-destructive-foreground shadow-sm">
                -{discountPercent}%
              </span>
            )}
            <span
              className={`pointer-events-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm ${stockStatus.badgeClass}`}
            >
              {stockStatus.lowStock && (
                <AlertCircle className="h-3 w-3" aria-hidden="true" />
              )}
              {stockStatus.label}
            </span>
          </div>

          <button
            onClick={handleToggleFavorite}
            disabled={loading || isTogglingFavorite}
            className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-card/90 text-foreground shadow-md transition-all duration-300 hover:scale-105 hover:bg-card disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label={
              favoriteActive ? "Remove from wishlist" : "Add to wishlist"
            }
            aria-pressed={favoriteActive}
          >
            <Heart
              className={`h-4 w-4 transition-all ${
                favoriteActive
                  ? "fill-primary text-primary scale-110"
                  : "text-foreground/70"
              } ${isTogglingFavorite ? "animate-pulse" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>

        {rating !== undefined && rating > 0 && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-start">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm backdrop-blur-sm">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {rating.toFixed(1)}
              {reviewCount !== undefined && reviewCount > 0 && (
                <span className="text-white/75">({reviewCount})</span>
              )}
            </span>
          </div>
        )}

        {!stockStatus.available && (
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/45 backdrop-blur-[1px]"
            aria-hidden="true"
          >
            <span className="rounded-full bg-black/75 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-white">
              Sold Out
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {category}
        </p>

        <Link
          to={productUrl}
          className="rounded-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        >
          <h3
            className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary sm:text-base"
            title={name}
          >
            {name}
          </h3>
        </Link>

        <div className="mt-3 flex items-end gap-2">
          <p className="text-lg font-bold leading-none text-foreground">
            {formatCurrency(price)}
          </p>
          {originalPrice && originalPrice > price && (
            <p className="text-xs text-muted-foreground line-through">
              {formatCurrency(originalPrice)}
            </p>
          )}
        </div>

        {stockStatus.lowStock && (
          <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
            <AlertCircle className="h-3 w-3" aria-hidden="true" />
            Limited stock available
          </div>
        )}

        <div className="mt-4 flex-1" />

        {onAddToCart ? (
          <Button
            onClick={handleAddToCart}
            disabled={!stockStatus.available || isAddingToCart}
            className="h-10 w-full rounded-xl gradient-primary text-primary-foreground shadow-lg transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isAddingToCart ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <>
                <ShoppingCart className="mr-1.5 h-4 w-4" />
                {stockStatus.available ? "Add to Cart" : "Sold Out"}
              </>
            )}
          </Button>
        ) : (
          <Button
            asChild
            variant="outline"
            className="h-10 w-full rounded-xl border-border/60 bg-background/70 text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <Link to={productUrl}>View Details</Link>
          </Button>
        )}
      </div>
    </Card>
  );
};
