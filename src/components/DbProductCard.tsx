import { Link } from "react-router-dom";
import { useState } from "react";
import { ShoppingCart, Heart, Star } from "lucide-react";
import { useFavorites } from "@/hooks/useFavorites";
import { logger } from "@/lib/logger";
import { formatCurrency } from "@/lib/utils";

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
  if (stock === 0) return { label: "Out of Stock", available: false };
  if (stock <= 5) return { label: `Only ${stock} left`, available: true };
  return { label: "In Stock", available: true };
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

  const isValidPrice = !isNaN(Number(price)) && Number(price) >= 0;
  if (!isValidPrice) {
    logger.error(`Invalid price for product ${id}: ${price}`);
  }

  const stockStatus = getStockStatus(stock);
  const { isFavorite, toggleFavorite, loading } = useFavorites();
  const displayImage = imageError || !imageUrl ? FALLBACK_IMAGE : imageUrl;

  const discountPercent =
    originalPrice && originalPrice > price
      ? Math.round((1 - price / originalPrice) * 100)
      : 0;

  const handleToggleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (loading) return;
    await toggleFavorite(id);
  };

  return (
    <article
      className="group h-full flex flex-col bg-card rounded-2xl overflow-hidden border border-border/40 hover:border-border transition-all duration-300 hover:shadow-lg"
      aria-label={`${name} product card`}
    >
      <Link
        to={`/product/${id}`}
        className="block relative"
        aria-label={`View details for ${name}`}
      >
        <div className="aspect-[3/4] overflow-hidden bg-muted/20 relative">
          {imageLoading && (
            <div className="absolute inset-0 bg-muted animate-pulse" />
          )}

          <img
            src={displayImage}
            alt={`${name} - ${category}`}
            loading="lazy"
            decoding="async"
            className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] ${imageLoading ? "opacity-0" : "opacity-100"}`}
            onLoad={() => setImageLoading(false)}
            onError={() => {
              setImageError(true);
              setImageLoading(false);
            }}
          />

          {/* Top overlay — badges */}
          <div className="absolute top-0 inset-x-0 p-3 flex justify-between items-start pointer-events-none">
            {/* Left: Discount badge */}
            <div>
              {discountPercent > 0 && (
                <span className="inline-block bg-destructive text-destructive-foreground text-[11px] font-bold px-2.5 py-1 rounded-lg shadow-sm">
                  -{discountPercent}%
                </span>
              )}
            </div>

            {/* Right: Wishlist button */}
            <button
              onClick={handleToggleFavorite}
              disabled={loading}
              className="pointer-events-auto p-2 rounded-full bg-card/90 shadow-sm hover:bg-card hover:shadow-md transition-all min-h-[36px] min-w-[36px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-primary"
              aria-label={isFavorite(id) ? "Remove from wishlist" : "Add to wishlist"}
              aria-pressed={isFavorite(id)}
            >
              <Heart
                className={`h-4 w-4 transition-all ${
                  isFavorite(id) ? "fill-primary text-primary scale-110" : "text-muted-foreground"
                }`}
              />
            </button>
          </div>

          {/* Bottom overlay — rating + stock */}
          <div className="absolute bottom-0 inset-x-0 p-3 flex justify-between items-end pointer-events-none">
            {/* Rating */}
            {rating !== undefined && rating > 0 ? (
              <span className="inline-flex items-center gap-1 bg-card/90 shadow-sm text-[11px] font-semibold px-2.5 py-1 rounded-lg">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                <span className="text-foreground">{rating.toFixed(1)}</span>
                {reviewCount !== undefined && reviewCount > 0 && (
                  <span className="text-muted-foreground">({reviewCount})</span>
                )}
              </span>
            ) : (
              <span />
            )}

            {/* Stock */}
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg shadow-sm ${
                !stockStatus.available
                  ? "bg-destructive/90 text-destructive-foreground"
                  : stock <= 5
                    ? "bg-amber-500/90 text-white"
                    : "bg-emerald-600/90 text-white"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${stockStatus.available ? "bg-white animate-pulse" : "bg-white/60"}`}
              />
              {!stockStatus.available
                ? "Sold Out"
                : stock <= 5
                  ? `${stock} left`
                  : "In Stock"}
            </span>
          </div>

          {/* Out of stock overlay */}
          {!stockStatus.available && (
            <div className="absolute inset-0 bg-background/40 backdrop-blur-[2px] flex items-center justify-center">
              <span className="bg-foreground text-background px-5 py-2 rounded-full font-bold text-xs tracking-wide uppercase">
                Sold Out
              </span>
            </div>
          )}
        </div>
      </Link>

      {/* Product Info */}
      <div className="p-3.5 sm:p-4 flex-1 flex flex-col">
        <p className="text-[10px] sm:text-[11px] text-primary/70 uppercase tracking-widest font-semibold mb-1">
          {category}
        </p>

        <Link
          to={`/product/${id}`}
          className="focus:outline-none focus:ring-2 focus:ring-primary rounded-sm"
        >
          <h3
            className="font-semibold text-sm sm:text-[15px] leading-snug line-clamp-2 text-foreground group-hover:text-primary transition-colors"
            title={name}
          >
            {name}
          </h3>
        </Link>

        <div className="flex items-baseline gap-2 mt-2">
          <span className="font-bold text-base sm:text-lg text-foreground">
            {formatCurrency(price)}
          </span>
          {originalPrice && originalPrice > price && (
            <span className="text-xs text-muted-foreground line-through">
              {formatCurrency(originalPrice)}
            </span>
          )}
        </div>

        {/* Spacer */}
        <div className="flex-1 min-h-2" />

        {/* Add to Cart */}
        <button
          disabled={!stockStatus.available}
          onClick={(e) => {
            e.preventDefault();
            onAddToCart?.();
          }}
          className="w-full mt-3 h-10 sm:h-11 text-xs sm:text-sm font-bold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed gradient-primary text-primary-foreground shadow-sm hover:shadow-md active:scale-[0.98]"
        >
          <ShoppingCart className="h-4 w-4" />
          {stockStatus.available ? "Add to Cart" : "Sold Out"}
        </button>
      </div>
    </article>
  );
};
