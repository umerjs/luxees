import { useState, type MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Heart, ShoppingCart } from "lucide-react";
import { useFavorites } from "@/hooks/useFavorites";
import { useCart } from "@/hooks/useCart";
import { logger } from "@/lib/logger";
import { formatCurrency } from "@/lib/utils";
import { Button } from "./ui/button";
import { toast } from "sonner";

interface ProductCardProps {
  id: string | number;
  name: string;
  price: number;
  image: string;
  category: string;
  stock?: number;
  originalPrice?: number;
  isNew?: boolean;
  onAddToCart?: (productId: string | number) => void;
  useBuiltInCart?: boolean;
}

const FALLBACK_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='533' viewBox='0 0 400 533'%3E%3Crect fill='%23e5e7eb' width='400' height='533'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='24' fill='%239ca3af'%3ENo Image%3C/text%3E%3C/svg%3E";

const getStockStatus = (stock: number) => {
  if (stock <= 0) {
    return { label: "Sold Out", available: false, lowStock: false };
  }
  if (stock <= 5) {
    return { label: `Only ${stock} left`, available: true, lowStock: true };
  }
  return { label: "In Stock", available: true, lowStock: false };
};

export const ProductCard = ({
  id,
  name,
  price,
  image,
  category,
  stock = 10,
  originalPrice,
  isNew = false,
  onAddToCart,
  useBuiltInCart = true,
}: ProductCardProps) => {
  const { isFavorite, toggleFavorite, loading } = useFavorites();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [isTogglingFavorite, setIsTogglingFavorite] = useState(false);

  const isValidPrice = !isNaN(Number(price)) && Number(price) >= 0;
  if (!isValidPrice) {
    logger.error(`Invalid price for product ${id}: ${price}`);
  }

  const stockStatus = getStockStatus(Number(stock));
  const displayImage = imageError || !image ? FALLBACK_IMAGE : image;
  const productUrl = `/products/${id}`;
  const favoriteActive = isFavorite(String(id));
  const hasDiscount = originalPrice && originalPrice > price;

  const handleToggleFavorite = async (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (loading || isTogglingFavorite) return;

    setIsTogglingFavorite(true);
    try {
      await toggleFavorite(String(id));
    } finally {
      setIsTogglingFavorite(false);
    }
  };

  const handleQuickAdd = async (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!stockStatus.available || isAddingToCart) return;

    setIsAddingToCart(true);
    try {
      if (onAddToCart) {
        await onAddToCart(id);
      } else if (useBuiltInCart) {
        const success = await addToCart(String(id), null, 1);
        if (success) {
          toast.success("Added to cart!", {
            description: `${name} has been added to your cart`,
            action: {
              label: "View Cart",
              onClick: () => navigate("/cart"),
            },
          });
        }
      }
    } finally {
      setIsAddingToCart(false);
    }
  };

  return (
    <div
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-card text-card-foreground shadow-sm ring-1 ring-border/50 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:hover:shadow-primary/5 gpu-accelerated"
      role="article"
      aria-label={`${name} product card`}
    >
      {/* Top Badges & Actions */}
      <div className="absolute inset-x-3 top-3 z-10 flex items-start justify-between gap-2 pointer-events-none">
        <div className="flex flex-col gap-1.5 pointer-events-auto">
          {hasDiscount && (
            <span className="badge-sale" aria-label="On sale">
              SALE
            </span>
          )}
          {isNew && !hasDiscount && (
            <span className="badge-new" aria-label="New arrival">
              NEW
            </span>
          )}
        </div>

        <button
          onClick={handleToggleFavorite}
          disabled={loading || isTogglingFavorite}
          className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-card/90 backdrop-blur-sm text-muted-foreground transition-all duration-300 hover:text-primary hover:scale-105 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          aria-label={favoriteActive ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={favoriteActive}
        >
          <Heart
            className={`h-4 w-4 transition-all ${
              favoriteActive ? "fill-primary text-primary scale-110" : ""
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Image Container with Hover Effects */}
      <Link
        to={productUrl}
        className="block relative aspect-[4/5] w-full overflow-hidden bg-muted/30"
        aria-label={`View details for ${name}`}
      >
        {imageLoading && (
          <div className="absolute inset-0 skeleton" />
        )}

        <img
          src={displayImage}
          alt={`${name} - ${category}`}
          loading="lazy"
          className={`h-full w-full object-cover transition-all duration-500 ease-out group-hover:scale-95 group-hover:rounded-xl ${
            imageLoading ? "opacity-0" : "opacity-100"
          }`}
          onLoad={() => setImageLoading(false)}
          onError={() => {
            setImageError(true);
            setImageLoading(false);
          }}
        />

        {/* Subtle dark gradient overlay on hover to make button pop */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 hidden lg:block pointer-events-none" />

        {/* Desktop Hover Add-to-Cart CTA */}
        {stockStatus.available && (
          <div className="absolute bottom-4 left-4 right-4 hidden translate-y-4 opacity-0 transition-all duration-300 ease-out group-hover:translate-y-0 group-hover:opacity-100 lg:block pointer-events-auto">
            <Button
              className="w-full rounded-full font-medium shadow-md"
              onClick={handleQuickAdd}
              disabled={isAddingToCart}
            >
              {isAddingToCart ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
              ) : (
                <>
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  Add to Cart
                </>
              )}
            </Button>
          </div>
        )}

        {!stockStatus.available && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm pointer-events-none">
            <span className="badge-promo uppercase tracking-wider">
              Sold Out
            </span>
          </div>
        )}
      </Link>

      {/* Content Section */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="font-sans text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
            {category}
          </p>

          <Link
            to={productUrl}
            className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <h3
              className="font-display text-lg font-semibold text-foreground line-clamp-2 min-h-[3.5rem] transition-colors duration-200 group-hover:text-primary"
              title={name}
            >
              {name}
            </h3>
          </Link>

          {stockStatus.lowStock && (
            <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-sans font-semibold text-amber-400">
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {stockStatus.label}
            </div>
          )}
        </div>

        <div className="mt-4 flex items-end justify-between">
          <div className="flex flex-col">
            <div className="flex items-baseline gap-2">
              <p className="font-sans text-base font-bold text-primary">
                {formatCurrency(price)}
              </p>
              {hasDiscount && (
               <p className="font-sans text-sm text-muted-foreground line-through">
                  {formatCurrency(originalPrice)}
                </p>
              )}
            </div>
          </div>

          {/* Mobile/Tablet Quick Add (Always visible, hidden on desktop) */}
          {stockStatus.available && (
            <Button
              size="icon"
              className="h-11 w-11 rounded-full lg:hidden shrink-0 shadow-sm transition-transform active:scale-95"
              onClick={handleQuickAdd}
              disabled={isAddingToCart}
              aria-label="Add to Cart"
            >
              {isAddingToCart ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
              ) : (
                <ShoppingCart className="h-4 w-4" />
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
