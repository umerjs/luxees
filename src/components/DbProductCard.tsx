import { Link } from "react-router-dom";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { useState } from "react";
import { AlertCircle, Package, ShoppingCart, Heart, Star } from "lucide-react";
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

const FALLBACK_IMAGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='533' viewBox='0 0 400 533'%3E%3Crect fill='%23e5e7eb' width='400' height='533'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='24' fill='%239ca3af'%3ENo Image%3C/text%3E%3C/svg%3E";

const getStockStatus = (stock: number) => {
  if (stock === 0) {
    return { label: "Out of Stock", color: "bg-red-500/90 text-white", available: false };
  }
  if (stock <= 5) {
    return { label: `Only ${stock} left`, color: "bg-amber-500/90 text-white", available: true };
  }
  return { label: "In Stock", color: "bg-green-500/90 text-white", available: true };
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
    <Card
      className="card-modern border-0 overflow-hidden group gradient-card h-full flex flex-col transition-all duration-300 hover:shadow-md"
      role="article"
      aria-label={`${name} product card`}
    >
      <Link
        to={`/product/${id}`}
        className="block relative"
        aria-label={`View details for ${name}`}
      >
        <div className="aspect-[3/4] overflow-hidden bg-muted/50 relative">
          {imageLoading && (
            <div className="absolute inset-0 bg-gradient-to-r from-muted via-muted/50 to-muted animate-pulse" />
          )}

          <img
            src={displayImage}
            alt={`${name} - ${category}`}
            loading="lazy"
            className={`h-full w-full object-cover transition-all duration-700 group-hover:scale-110 ${imageLoading ? "opacity-0" : "opacity-100"}`}
            onLoad={() => setImageLoading(false)}
            onError={() => {
              setImageError(true);
              setImageLoading(false);
            }}
          />

          <div
            className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            aria-hidden="true"
          />

          {/* Discount Badge */}
          {discountPercent > 0 && (
            <div className="absolute top-2 sm:top-3 right-2 sm:right-3 bg-rose-500 text-white text-[10px] sm:text-xs font-bold px-2 py-1 rounded-full shadow-lg z-10">
              -{discountPercent}%
            </div>
          )}

          {/* Stock Badge - only show low/out */}
          {stock <= 5 && (
            <div
              className={`absolute top-2 sm:top-3 ${discountPercent > 0 ? "right-16 sm:right-20" : "right-2 sm:right-3"} text-[10px] sm:text-xs px-2 sm:px-3 py-1 rounded-full font-semibold ${stockStatus.color} backdrop-blur-md shadow-lg flex items-center gap-1`}
              aria-label={`Stock status: ${stockStatus.label}`}
            >
              {stock === 0 ? (
                <AlertCircle className="h-3 w-3 flex-shrink-0" aria-hidden="true" />
              ) : (
                <Package className="h-3 w-3 flex-shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">{stock === 0 ? "Sold" : stock}</span>
            </div>
          )}

          {/* Favorite Button */}
          <button
            onClick={handleToggleFavorite}
            disabled={loading}
            className="absolute top-2 sm:top-3 left-2 sm:left-3 p-1.5 sm:p-2.5 rounded-full glass-card hover:scale-110 transition-all disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
            aria-label={isFavorite(id) ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={isFavorite(id)}
          >
            <Heart
              className={`h-4 w-4 sm:h-5 sm:w-5 transition-all ${
                isFavorite(id) ? "fill-primary text-primary scale-110" : "text-foreground"
              }`}
              aria-hidden="true"
            />
          </button>

          {/* Hover Add to Cart */}
          {stockStatus.available && onAddToCart && (
            <div className="absolute bottom-2 sm:bottom-4 left-2 sm:left-4 right-2 sm:right-4 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-4 group-hover:translate-y-0">
              <Button
                size="sm"
                onClick={(e) => {
                  e.preventDefault();
                  onAddToCart();
                }}
                className="w-full gradient-primary btn-glow text-xs sm:text-sm h-8 sm:h-10"
              >
                <ShoppingCart className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                <span className="hidden sm:inline">Add to Cart</span>
                <span className="sm:hidden">Add</span>
              </Button>
            </div>
          )}

          {/* Out of stock overlay */}
          {!stockStatus.available && (
            <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center" aria-hidden="true">
              <span className="bg-red-500 text-white px-3 sm:px-6 py-2 sm:py-3 rounded-full font-bold text-xs sm:text-sm shadow-xl">
                Out of Stock
              </span>
            </div>
          )}
        </div>
      </Link>

      {/* Product Info */}
      <div className="p-3 sm:p-4 space-y-1.5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2 flex-1">
          <div className="flex-1 min-w-0">
            <p className="text-[10px] sm:text-xs text-muted-foreground uppercase tracking-widest font-medium mb-0.5">
              {category}
            </p>
            <Link to={`/product/${id}`} className="focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-sm">
              <h3 className="font-semibold text-sm sm:text-base hover:text-primary transition-colors line-clamp-2 leading-tight" title={name}>
                {name}
              </h3>
            </Link>
          </div>

          <div className="flex-shrink-0 text-right">
            <p className="font-bold text-sm sm:text-base text-gradient whitespace-nowrap">
              {formatCurrency(price)}
            </p>
            {originalPrice && originalPrice > price && (
              <p className="text-[10px] sm:text-xs text-muted-foreground line-through whitespace-nowrap">
                {formatCurrency(originalPrice)}
              </p>
            )}
          </div>
        </div>

        {/* Rating Stars */}
        {rating !== undefined && rating > 0 && (
          <div className="flex items-center gap-1 pt-0.5">
            <div className="flex">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`h-3 w-3 ${
                    n <= Math.round(rating)
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-muted-foreground/30"
                  }`}
                />
              ))}
            </div>
            {reviewCount !== undefined && reviewCount > 0 && (
              <span className="text-[10px] text-muted-foreground">({reviewCount})</span>
            )}
          </div>
        )}

        {/* Low stock urgency */}
        {stock > 0 && stock <= 5 && (
          <div className="pt-1 border-t border-border/50">
            <p className="text-[10px] sm:text-xs text-amber-600 font-medium flex items-center gap-1">
              <AlertCircle className="h-3 w-3 flex-shrink-0" />
              <span className="truncate">Hurry! Limited stock</span>
            </p>
          </div>
        )}
      </div>
    </Card>
  );
};
