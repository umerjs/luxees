"use client";

import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { ProductRecommendations } from "@/features/products/components/ProductRecommendations";
import { ReviewForm } from "@/features/products/components/ReviewForm";
import { ReviewsList } from "@/features/products/components/ReviewsList";
import { Breadcrumbs } from "@/shared/ui/Breadcrumbs";
import { SocialShare } from "@/shared/ui/SocialShare";
import { StockIndicator } from "@/entities/product/ui/StockIndicator";
import { StickyAddToCart } from "@/features/products/components/StickyAddToCart";
import { ViewingIndicator } from "@/shared/ui/ViewingIndicator";
import { SaleCountdown } from "@/shared/ui/SaleCountdown";
import { TrustBadges } from "@/shared/ui/TrustBadges";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import {
  ShoppingCart,
  Heart,
  Minus,
  Plus,
  ZoomIn,
  X,
  Star,
  Check,
  Package,
} from "lucide-react";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  useParams,
  useRouter,
  usePathname,
  useSearchParams,
} from "next/navigation";
import { toast } from "sonner";
import { useCart } from "@/app/providers/CartContext";
import { useFavorites } from "@/features/cart/hooks/useFavorites";
import { useAuth } from "@/app/providers/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import { createStructuredDataScript } from "@/shared/lib/structuredData";
import { formatCurrency } from "@/shared/lib/utils";
import {
  isSaleActive,
  getEffectivePrice,
  getEffectiveUnitPrice,
} from "@/entities/product/lib/price";
import {
  SEOHead,
  generateProductSchema,
  generateBreadcrumbSchema,
} from "@/shared/ui/SEOHead";
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { useProductView } from "@/features/products/hooks/useProductView";
import {
  addRecentlyViewedProduct,
  trackProductClick,
} from "@/shared/lib/recommendationEngine";
import { trackAddToCart, formatProduct } from "@/shared/lib/analytics";
import { useProductDetails } from "@/features/products/hooks/useProductDetails";
import { ProductDetailSkeleton } from "@/entities/product/ui/ProductSkeleton";
import { EmptyState } from "@/shared/ui/EmptyState";
import { useStoreSettings } from "@/app/providers/StoreSettingsContext";

const ProductDetail = () => {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const router = useRouter();
  const pathname = usePathname() || `/products/${id ?? ""}`;
  const searchParams = useSearchParams();
  const navigate = useCallback((path: string) => router.push(path), [router]);
  const { addToCart: addToCartDb } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { settings } = useStoreSettings();

  const [quantity, setQuantity] = useState(1);
  type ProductVariant = { id: string; stock: number; [key: string]: unknown };
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    null,
  );
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const { user: authUser } = useAuth();
  const isAuthenticated = !!authUser;
  const [reviewRefreshTrigger, setReviewRefreshTrigger] = useState(0);

  // Hook handles all data fetching
  const {
    data: productData,
    isLoading,
    isError,
    refetch,
  } = useProductDetails(id);

  useProductView(id);

  // Track in locally-stored recently viewed & click counts
  useEffect(() => {
    if (productData?.product) {
      const p = productData.product;
      addRecentlyViewedProduct({
        id: p.id,
        name: p.name,
        price: Number(p.price),
        image_url: p.image_url,
        category: p.category,
        stock: p.stock,
      });
      trackProductClick(p.id);
    }
  }, [productData?.product]);

  // Sync variant selection when data loads (respect URL variant param)
  useEffect(() => {
    if (productData?.variants?.length) {
      const variantParam = searchParams?.get("variant");
      let target: ProductVariant | undefined;

      if (variantParam) {
        target = (productData.variants as ProductVariant[]).find(
          (v) => v.id === variantParam,
        );
      }

      if (!target || target.stock <= 0) {
        target = (productData.variants as ProductVariant[]).find(
          (v) => v.stock > 0,
        );
      }

      target = target || (productData.variants[0] as ProductVariant);

      const timer = setTimeout(() => {
        setSelectedVariant((prev) => (prev?.id === target?.id ? prev : target));
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [productData?.variants, searchParams]);

  // Sync variant selection to URL
  useEffect(() => {
    if (selectedVariant) {
      const current = searchParams?.get("variant");
      if (current !== selectedVariant.id) {
        const next = new URLSearchParams(searchParams?.toString() ?? "");
        next.set("variant", selectedVariant.id);
        router.replace(`${pathname}?${next.toString()}`, { scroll: false });
      }
    }
  }, [selectedVariant, searchParams, pathname, router]);

  // Structured Data Effect
  useEffect(() => {
    if (!productData?.product) return;
    const { product, images, rating } = productData;
    const baseUrl = window.location.origin;

    const effectivePrice = getEffectivePrice(product);

    const schema = generateProductSchema({
      name: product.name,
      description: product.description || "",
      image: images[0] || `${baseUrl}/placeholder.svg`,
      price: effectivePrice,
      salePrice:
        isSaleActive(product) && product.sale_price != null
          ? product.sale_price
          : undefined,
      currency: "PKR",
      sku: product.id,
      brand: settings.store_name,
      availability: (product.stock || 0) > 0 ? "InStock" : "OutOfStock",
      category: product.category,
      rating: rating.average,
      reviewCount: rating.count,
      url: `${baseUrl}/products/${product.id}`,
    });

    const breadcrumb = generateBreadcrumbSchema([
      { name: "Home", url: baseUrl },
      { name: "Products", url: `${baseUrl}/products` },
      {
        name: product.category,
        url: `${baseUrl}/products?category=${product.category}`,
      },
      { name: product.name, url: `${baseUrl}/products/${product.id}` },
    ]);

    const productScript = createStructuredDataScript(schema, "product-schema");
    const breadcrumbScript = createStructuredDataScript(
      breadcrumb,
      "breadcrumb-schema",
    );

    document.head.appendChild(productScript);
    document.head.appendChild(breadcrumbScript);

    return () => {
      document.getElementById("product-schema")?.remove();
      document.getElementById("breadcrumb-schema")?.remove();
    };
  }, [productData, settings.store_name]);

  const product = productData?.product;
  const variants = productData?.variants || [];
  const productImages = productData?.images || [];
  const aggregateRating = productData?.rating;

  const hasDiscount =
    product?.sale_price != null &&
    isSaleActive(product) &&
    product.sale_price < product.price;
  const discountPercent =
    hasDiscount && product
      ? Math.round((1 - (product.sale_price || 0) / product.price) * 100)
      : 0;

  const finalPrice = useMemo(() => {
    if (!product) return 0;
    return getEffectiveUnitPrice(
      product,
      selectedVariant?.price_adjustment
        ? { price_adjustment: Number(selectedVariant.price_adjustment) }
        : undefined,
    );
  }, [product, selectedVariant]);

  const displayStock = useMemo(() => {
    if (!product) return 0;
    return selectedVariant ? selectedVariant.stock : product.stock;
  }, [product, selectedVariant]);

  const handleAddToCart = async () => {
    if (!product) return;
    if (variants.length > 0 && !selectedVariant)
      return toast.error("Please select a variant");
    if (quantity > displayStock)
      return toast.error(`Only ${displayStock} available`);

    try {
      const success = await addToCartDb(
        product.id,
        selectedVariant?.id || null,
        quantity,
      );
      if (success) {
        trackAddToCart(
          formatProduct(
            {
              ...product,
              sale_price:
                isSaleActive(product) && product.sale_price != null
                  ? product.sale_price
                  : undefined,
            },
            quantity,
          ),
          finalPrice * quantity,
        );
        toast.success(`${quantity} item(s) added to cart!`, {
          description: "View your cart to proceed to checkout",
          action: {
            label: "View Cart",
            onClick: () => navigate("/cart"),
          },
        });
      }
    } catch (err) {
      toast.error("Failed to add to cart");
    }
  };

  const mainImage = productImages[selectedImageIndex] || "";

  if (isLoading)
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <ProductDetailSkeleton />
        <Footer />
      </div>
    );

  if (isError || !product)
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center p-4">
          <EmptyState
            icon={Package}
            title="Product not found"
            description="We couldn't locate this piece in our collection. It may have been moved or removed."
            action={{
              label: "Browse Collection",
              onClick: () => navigate("/products"),
            }}
          />
        </main>
        <Footer />
      </div>
    );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEOHead
        title={`${product.name} | ${settings.store_name} Premium Fashion`}
        description={
          product.description ||
          `Shop ${product.name} at ${settings.store_name}.`
        }
        ogImage={mainImage}
        ogType="product"
      />
      <Navigation />

      <main className="flex-1">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 pt-6 md:pt-8">
          <Breadcrumbs productName={product.name} category={product.category} />
        </div>

        <section className="container mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 md:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 xl:gap-16 items-start">
            {/* Gallery Section */}
            <div className="space-y-4 md:space-y-6 w-full">
              {/* Mobile Swipeable Gallery */}
              <div className="lg:hidden relative aspect-4/5 rounded-2xl md:rounded-3xl overflow-hidden bg-card border border-border shadow-sm group">
                <div
                  className="absolute inset-0 flex w-full h-full overflow-x-auto snap-x snap-mandatory scrollbar-hide"
                  onScroll={(e) => {
                    const scrollLeft = (e.target as HTMLElement).scrollLeft;
                    const width = (e.target as HTMLElement).clientWidth;
                    const newIndex = Math.round(scrollLeft / width);
                    if (newIndex !== selectedImageIndex) {
                      setSelectedImageIndex(newIndex);
                    }
                  }}
                >
                  {productImages.length > 0 ? (
                    productImages.map((img, idx) => (
                      <div
                        key={idx}
                        className="w-full h-full shrink-0 snap-center relative"
                        onClick={() => setIsZoomOpen(true)}
                      >
                        <img
                          src={img || "/placeholder.svg"}
                          alt={`${product.name} - Image ${idx + 1}`}
                          className="absolute inset-0 w-full h-full object-cover"
                          loading={idx === 0 ? "eager" : "lazy"}
                          fetchPriority={idx === 0 ? "high" : "low"}
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            if (!target.src.includes("placeholder.svg")) {
                              target.src = "/placeholder.svg";
                            } else {
                              target.style.display = "none";
                              target.parentElement?.classList.add(
                                "flex",
                                "items-center",
                                "justify-center",
                                "bg-muted",
                              );
                              const fallback = document.createElement("span");
                              fallback.className =
                                "text-muted-foreground text-sm font-medium";
                              fallback.textContent = `${product.name}`;
                              target.parentElement?.appendChild(fallback);
                            }
                          }}
                        />
                      </div>
                    ))
                  ) : (
                    <div className="w-full h-full shrink-0 snap-center relative">
                      <img
                        src="/placeholder.svg"
                        alt="Placeholder"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>

                {/* Mobile Pagination Dots */}
                {productImages.length > 1 && (
                  <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2 pointer-events-none">
                    {productImages.map((_, idx) => (
                      <div
                        key={idx}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          idx === selectedImageIndex
                            ? "w-4 bg-white shadow-sm"
                            : "w-1.5 bg-white/50"
                        }`}
                      />
                    ))}
                  </div>
                )}

                {/* Mobile Favorite Button */}
                <div className="absolute top-3 right-3 z-10">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(product.id);
                    }}
                    className={`rounded-full shadow-lg backdrop-blur-md h-10 w-10 ${isFavorite(product.id) ? "bg-primary text-primary-foreground" : "bg-card/90 text-foreground"}`}
                  >
                    <Heart
                      className={`h-5 w-5 ${isFavorite(product.id) ? "fill-current" : ""}`}
                    />
                  </Button>
                </div>
              </div>

              {/* Desktop Gallery */}
              <div
                className="hidden lg:block relative aspect-4/5 rounded-3xl overflow-hidden bg-card border border-border shadow-sm group cursor-zoom-in"
                onMouseEnter={() => setIsHovering(true)}
                onMouseLeave={() => setIsHovering(false)}
                onClick={() => setIsZoomOpen(true)}
              >
                <motion.img
                  src={mainImage || "/placeholder.svg"}
                  alt={product.name}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700"
                  style={{ transform: isHovering ? `scale(1.15)` : "scale(1)" }}
                  loading="eager"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    if (!target.src.includes("placeholder.svg")) {
                      target.src = "/placeholder.svg";
                    } else {
                      target.style.display = "none";
                      const container = target.parentElement;
                      if (container) {
                        container.classList.add(
                          "flex",
                          "items-center",
                          "justify-center",
                          "bg-muted",
                        );
                        const fallback = document.createElement("span");
                        fallback.className =
                          "text-muted-foreground text-sm font-medium";
                        fallback.textContent = product?.name || "Product Image";
                        container.appendChild(fallback);
                      }
                    }
                  }}
                />

                <div className="absolute top-4 right-4">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(product.id);
                    }}
                    className={`rounded-full shadow-lg backdrop-blur-md h-11 w-11 transition-colors ${isFavorite(product.id) ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-card/80 hover:bg-card"}`}
                  >
                    <Heart
                      className={`h-5 w-5 ${isFavorite(product.id) ? "fill-current" : ""}`}
                    />
                  </Button>
                </div>
              </div>

              {/* Desktop Thumbnails */}
              {productImages.length > 1 && (
                <div className="hidden lg:flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
                  {productImages.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`shrink-0 w-24 h-32 rounded-2xl overflow-hidden border-2 transition-all ${
                        idx === selectedImageIndex
                          ? "border-primary ring-4 ring-primary/10"
                          : "border-transparent opacity-60 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={img || "/placeholder.svg"}
                        alt=""
                        className="w-full h-full object-cover"
                        loading="lazy"
                        fetchPriority="low"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          if (!target.src.includes("placeholder.svg")) {
                            target.src = "/placeholder.svg";
                          }
                        }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Info Section */}
            <div className="lg:sticky lg:top-28 space-y-8 md:space-y-10 w-full h-max">
              {/* Header Info */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Badge
                    variant="secondary"
                    className="bg-primary/15 text-primary rounded-full px-4 py-1 border border-primary/20 text-xs font-semibold tracking-widest uppercase"
                  >
                    {product.category}
                  </Badge>
                  {aggregateRating && aggregateRating.count > 0 && (
                    <div className="flex items-center gap-2 bg-muted px-3 py-1.5 rounded-full border border-border">
                      <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      <span className="text-sm font-bold text-foreground">
                        {aggregateRating.average.toFixed(1)}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        ({aggregateRating.count})
                      </span>
                    </div>
                  )}
                </div>

                <h1 className="text-3xl md:text-4xl lg:text-5xl font-display font-bold text-foreground leading-tight md:leading-snug">
                  {product.name}
                </h1>

                <div className="flex items-baseline gap-3 pt-2 flex-wrap">
                  <span className="text-3xl md:text-4xl font-bold text-foreground">
                    {formatCurrency(finalPrice)}
                  </span>
                  {hasDiscount && (
                    <div className="flex items-center gap-2">
                      <span className="text-xl text-muted-foreground line-through font-light">
                        {formatCurrency(product.price)}
                      </span>
                      <Badge className="bg-rose-500/15 text-rose-400 rounded-full px-2 py-0.5">
                        -{discountPercent}% OFF
                      </Badge>
                    </div>
                  )}
                </div>
              </div>

              {/* Metadata Grouping */}
              <div className="space-y-3 p-5 w-fit rounded-2xl bg-muted border border-border">
                <StockIndicator stock={displayStock} />
                <ViewingIndicator productId={product.id} />
                {product.sale_ends_at && isSaleActive(product) && (
                  <SaleCountdown endsAt={product.sale_ends_at} />
                )}
              </div>

              <div className="pt-2">
                <SocialShare
                  productName={product.name}
                  productUrl={`/products/${product.id}`}
                />
              </div>

              {/* Variants Selector */}
              {variants.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                    Select Size
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    {variants.map((v) => (
                      <Button
                        key={v.id}
                        variant={
                          selectedVariant?.id === v.id ? "default" : "outline"
                        }
                        size="lg"
                        className={`min-w-4rem px-6 rounded-full h-12 font-bold border-2 transition-all ${
                          selectedVariant?.id === v.id
                            ? "bg-foreground text-background border-foreground shadow-md scale-[1.02]"
                            : "bg-card border-border hover:border-foreground/30 text-muted-foreground"
                        }`}
                        onClick={() => setSelectedVariant(v)}
                        disabled={v.stock <= 0}
                      >
                        {v.size || v.color || "Standard"}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {/* Controls */}
              <div
                className="flex flex-col sm:flex-row gap-4 items-stretch pb-4"
                id="main-add-to-cart"
              >
                <div className="flex items-center justify-between bg-card border-2 border-border rounded-full h-14 p-1 w-full sm:w-36">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="rounded-full h-10 w-10 hover:bg-accent"
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <div className="w-10 text-center font-bold text-lg">
                    {quantity}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setQuantity((q) => Math.min(displayStock, q + 1))
                    }
                    className="rounded-full h-10 w-10 hover:bg-accent"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>

                <Button
                  size="lg"
                  className="flex-1 h-14 rounded-full text-base font-bold bg-foreground hover:bg-foreground/90 text-background shadow-lg transition-all active:scale-[0.98]"
                  onClick={handleAddToCart}
                  disabled={displayStock <= 0}
                >
                  {displayStock <= 0 ? (
                    "Join Waiting List"
                  ) : (
                    <span className="flex items-center justify-center gap-2 w-full">
                      <ShoppingCart className="h-5 w-5" /> Add to Collection
                    </span>
                  )}
                </Button>
              </div>

              <TrustBadges />

              <Tabs defaultValue="details" className="mt-12">
                <TabsList className="w-full justify-start bg-transparent border-b border-border h-auto p-0 gap-6 overflow-x-auto overflow-y-hidden snap-x scrollbar-hide">
                  <TabsTrigger
                    value="details"
                    className="text-base font-bold pb-4 data-[state=active]:border-foreground data-[state=active]:text-foreground border-b-2 border-transparent rounded-none bg-transparent text-muted-foreground px-1 snap-start"
                  >
                    Story
                  </TabsTrigger>
                  <TabsTrigger
                    value="shipping"
                    className="text-base font-bold pb-4 data-[state=active]:border-foreground data-[state=active]:text-foreground border-b-2 border-transparent rounded-none bg-transparent text-muted-foreground px-1 snap-start"
                  >
                    Shipping
                  </TabsTrigger>
                  <TabsTrigger
                    value="reviews"
                    className="text-base font-bold pb-4 data-[state=active]:border-foreground data-[state=active]:text-foreground border-b-2 border-transparent rounded-none bg-transparent text-muted-foreground px-1 snap-start"
                  >
                    Reviews
                  </TabsTrigger>
                </TabsList>
                <TabsContent
                  value="details"
                  className="py-8 text-muted-foreground leading-relaxed list-disc"
                >
                  <div className="whitespace-pre-line">
                    {product.description ||
                      "Every stitch is a promise of quality and luxury..."}
                  </div>
                </TabsContent>
                <TabsContent
                  value="shipping"
                  className="py-8 text-muted-foreground"
                >
                  <div className="flex gap-4 items-center mb-4">
                    <Package className="h-5 w-5 text-foreground" />
                    <span>
                      Free shipping in Pakistan on orders over PKR 5,000
                    </span>
                  </div>
                  <p>Estimated delivery: 2-4 business days.</p>
                </TabsContent>
                <TabsContent value="reviews" className="py-8">
                  {isAuthenticated ? (
                    <ReviewForm
                      productId={product.id}
                      onReviewSubmitted={() =>
                        setReviewRefreshTrigger((t) => t + 1)
                      }
                    />
                  ) : (
                    <p className="text-center py-6 text-muted-foreground">
                      Please sign in to share your experience.
                    </p>
                  )}
                  <ReviewsList
                    productId={product.id}
                    refreshTrigger={reviewRefreshTrigger}
                  />
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </section>

        <ProductRecommendations
          type="frequently-bought-together"
          currentProductId={product.id}
          category={product.category}
          price={Number(product.price)}
        />
        <ProductRecommendations
          type="smart-related"
          currentProductId={product.id}
          category={product.category}
          price={Number(product.price)}
        />
        <ProductRecommendations
          type="recently-viewed"
          excludeProductId={product.id}
        />
      </main>

      <StickyAddToCart
        productName={product.name}
        price={finalPrice}
        onAddToCart={handleAddToCart}
      />
      <Footer />

      <Dialog open={isZoomOpen} onOpenChange={setIsZoomOpen}>
        <DialogContent className="max-w-4xl p-0 border-none bg-transparent shadow-none [&>button]:text-white">
          <VisuallyHidden>
            <DialogTitle>Product Image Zoom</DialogTitle>
          </VisuallyHidden>
          <img
            src={mainImage || "/placeholder.svg"}
            alt={product.name}
            className="w-full h-auto rounded-3xl"
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProductDetail;
