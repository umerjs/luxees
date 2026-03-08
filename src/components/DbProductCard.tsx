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
    <Card
      className="border-0 overflow-hidden group h-full flex flex-col bg-card shadow-sm hover:shadow-md transition-shadow duration-300 rounded-xl"
      role="article"
      aria-label={`${name} product card`}
    >
      <Link
        to={`/product/${id}`}
        className="block relative"
        aria-label={`View details for ${name}`}
      >
        <div className="aspect-[3/4] overflow-hidden bg-muted/30 relative">
          {imageLoading && (
            <div className="absolute inset-0 bg-muted animate-pulse" />
          )}

          <img
            src={displayImage}
            alt={`${name} - ${category}`}
            loading="lazy"
            className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${imageLoading ? "opacity-0" : "opacity-100"}`}
            onLoad={() => setImageLoading(false)}
            onError={() => {
              setImageError(true);
              setImageLoading(false);
            }}
          />

          {/* Discount Badge */}
          {discountPercent > 0 && (
            <div className="absolute top-2 left-2 bg-destructive text-destructive-foreground text-[10px] font-bold px-2 py-0.5 rounded-md">
              -{discountPercent}%
            </div>
          )}

          {/* Stock Status Badge */}
          <div
            className={`absolute top-2 right-2 text-[10px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-0.5 ${
              !stockStatus.available
                ? "bg-destructive/90 text-destructive-foreground"
                : stock <= 5
                  ? "bg-amber-500 text-white"
                  : "bg-green-600/90 text-white"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${stockStatus.available ? "bg-white" : "bg-white/70"}`} />
            {!stockStatus.available ? "Out of Stock" : stock <= 5 ? `${stock} left` : "In Stock"}
          </div>

          {/* Favorite Button — 44px touch target */}
          <button
            onClick={handleToggleFavorite}
            disabled={loading}
            className="absolute bottom-2 right-2 p-2.5 rounded-full bg-background/80 backdrop-blur-sm hover:bg-background transition-all min-h-[44px] min-w-[44px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label={isFavorite(id) ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={isFavorite(id)}
          >
            <Heart
              className={`h-4 w-4 transition-all ${
                isFavorite(id) ? "fill-primary text-primary" : "text-foreground/70"
              }`}
            />
          </button>

          {/* Out of stock overlay */}
          {!stockStatus.available && (
            <div className="absolute inset-0 bg-background/50 backdrop-blur-[1px] flex items-center justify-center">
              <span className="bg-foreground text-background px-4 py-1.5 rounded-full font-semibold text-xs">
                Sold Out
              </span>
            </div>
          )}
        </div>
      </Link>

      {/* Product Info */}
      <div className="p-3 flex-1 flex flex-col gap-1">
        <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">
          {category}
        </p>
        <Link to={`/product/${id}`} className="focus:outline-none focus:ring-2 focus:ring-primary rounded-sm">
          <h3 className="font-medium text-sm leading-snug line-clamp-2 text-foreground hover:text-primary transition-colors" title={name}>
            {name}
          </h3>
        </Link>

        <div className="flex items-baseline gap-1.5 pt-1">
          <span className="font-bold text-sm text-foreground">
            {formatCurrency(price)}
          </span>
          {originalPrice && originalPrice > price && (
            <span className="text-[10px] text-muted-foreground line-through">
              {formatCurrency(originalPrice)}
            </span>
          )}
        </div>

        {/* Rating */}
        {rating !== undefined && rating > 0 && (
          <div className="flex items-center gap-1">
            <div className="flex">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`h-3 w-3 ${
                    n <= Math.round(rating)
                      ? "fill-amber-400 text-amber-400"
                      : "text-muted-foreground/20"
                  }`}
                />
              ))}
            </div>
            {reviewCount !== undefined && reviewCount > 0 && (
              <span className="text-[10px] text-muted-foreground">({reviewCount})</span>
            )}
          </div>
        )}

        {/* Stock Status */}
        <div className="flex items-center gap-1 mt-1">
          <span
            className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
              stockStatus.available
                ? "bg-green-500/10 text-green-600"
                : "bg-destructive/10 text-destructive"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${stockStatus.available ? "bg-green-500" : "bg-destructive"}`} />
            {stockStatus.available ? (stock <= 5 ? `Only ${stock} left` : "In Stock") : "Out of Stock"}
          </span>
        </div>

        {/* Add to Cart */}
        <Button
          size="sm"
          disabled={!stockStatus.available}
          onClick={(e) => {
            e.preventDefault();
            onAddToCart?.();
          }}
          className="w-full mt-2 h-9 text-xs font-semibold gradient-primary text-primary-foreground rounded-lg disabled:opacity-50"
        >
          <ShoppingCart className="h-3.5 w-3.5 mr-1.5" />
          {stockStatus.available ? "Add to Cart" : "Sold Out"}
        </Button>

        {/* Low stock urgency */}
        {stock > 0 && stock <= 5 && (
          <p className="text-[10px] text-amber-600 font-medium flex items-center gap-1 justify-center mt-0.5">
            <AlertCircle className="h-3 w-3 flex-shrink-0" />
            Hurry! Limited stock
          </p>
        )}
      </div>
    </Card>
  );
};
