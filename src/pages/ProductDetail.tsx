import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { SmartRelatedProducts } from "@/components/SmartRelatedProducts";
import { FrequentlyBoughtTogether } from "@/components/FrequentlyBoughtTogether";
import { ReviewForm } from "@/components/ReviewForm";
import { ReviewsList } from "@/components/ReviewsList";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SocialShare } from "@/components/SocialShare";
import { StockIndicator } from "@/components/StockIndicator";
import { StickyAddToCart } from "@/components/StickyAddToCart";
import { RecentlyViewedProducts } from "@/components/RecentlyViewedProducts";
import { ViewingIndicator } from "@/components/ViewingIndicator";
import { SaleCountdown } from "@/components/SaleCountdown";
import { TrustBadges } from "@/components/TrustBadges";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useCart } from "@/hooks/useCart";
import { useFavorites } from "@/hooks/useFavorites";
import { motion, AnimatePresence } from "framer-motion";
import { createStructuredDataScript } from "@/lib/structuredData";
import { formatCurrency } from "@/lib/utils";
import {
  SEOHead,
  generateProductSchema,
  generateBreadcrumbSchema,
} from "@/components/SEOHead";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useProductView } from "@/hooks/useProductView";
import { addRecentlyViewedProduct, trackProductClick } from "@/lib/recommendationEngine";
import { trackAddToCart, formatProduct } from "@/lib/analytics";
import { useProductDetails } from "@/hooks/useProductDetails";
import { ProductDetailSkeleton } from "@/components/ProductSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { useStoreSettings } from "@/contexts/StoreSettingsContext";

const ProductDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart: addToCartDb } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { settings } = useStoreSettings();

  const [quantity, setQuantity] = useState(1);
  type ProductVariant = { id: string; stock: number; [key: string]: unknown };
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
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

  // Sync variant selection when data loads
  useEffect(() => {
    if (productData?.variants?.length) {
      const inStock = (productData.variants as ProductVariant[]).find((v) => v.stock > 0);
      const target = inStock || (productData.variants[0] as ProductVariant);
      const timer = setTimeout(() => {
        setSelectedVariant((prev) => prev?.id === target.id ? prev : target);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [productData?.variants]);

  // Auth state
  useEffect(() => {
    const checkAuth = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      setIsAuthenticated(!!session);
    };
    checkAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_, session) => {
      setIsAuthenticated(!!session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Structured Data Effect
  useEffect(() => {
    if (!productData?.product) return;
    const { product, images, rating } = productData;
    const baseUrl = window.location.origin;

    const schema = generateProductSchema({
      name: product.name,
      description: product.description || "",
      image: images[0],
      price: product.price,
      salePrice: product.sale_price || undefined,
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

  const hasDiscount = product?.sale_price && product.sale_price < product.price;
  const discountPercent =
    hasDiscount && product
      ? Math.round((1 - (product.sale_price || 0) / product.price) * 100)
      : 0;

  const finalPrice = useMemo(() => {
    if (!product) return 0;
    const base = selectedVariant?.price_adjustment
      ? Number(product.price) + Number(selectedVariant.price_adjustment)
      : Number(product.price);
    return hasDiscount ? Number(product.sale_price) : base;
  }, [product, selectedVariant, hasDiscount]);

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
      const success = await addToCartDb(product.id, selectedVariant?.id || null, quantity);
      if (success) {
        trackAddToCart(formatProduct({ ...product, sale_price: product.sale_price ?? undefined }, quantity), finalPrice * quantity);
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
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <Navigation />
        <ProductDetailSkeleton />
        <Footer />
      </div>
    );

  if (isError || !product)
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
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
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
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
        <div className="container mx-auto px-4 pt-4 md:pt-8">
          <Breadcrumbs productName={product.name} category={product.category} />
        </div>

        <section className="container mx-auto px-4 py-6 md:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16">
            {/* Gallery Section */}
            <div className="space-y-4 md:space-y-6">
              <div
                className="relative aspect-square md:aspect-[3/4] rounded-2xl md:rounded-3xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm group cursor-zoom-in"
                onMouseEnter={() => setIsHovering(true)}
                onMouseLeave={() => setIsHovering(false)}
                onClick={() => setIsZoomOpen(true)}
              >
                <motion.img
                  layoutId="product-main-image"
                  src={mainImage}
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform duration-700"
                  style={{ transform: isHovering ? `scale(1.15)` : "scale(1)" }}
                  loading="eager"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = "/placeholder.svg";
                  }}
                />

                <div className="absolute top-3 md:top-4 right-3 md:right-4">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(product.id);
                    }}
                    className={`rounded-full shadow-lg backdrop-blur-md h-10 w-10 md:h-11 md:w-11 ${isFavorite(product.id) ? "bg-amber-600 text-white" : "bg-white/80 dark:bg-slate-900/80"}`}
                  >
                    <Heart
                      className={`h-5 w-5 ${isFavorite(product.id) ? "fill-current" : ""}`}
                    />
                  </Button>
                </div>
              </div>

              {productImages.length > 1 && (
                <div className="flex gap-2 md:gap-4 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory">
                  {productImages.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`flex-shrink-0 w-16 h-20 md:w-24 md:h-32 rounded-xl md:rounded-2xl overflow-hidden border-2 transition-all snap-start ${
                        idx === selectedImageIndex
                          ? "border-amber-600 ring-4 ring-amber-600/5"
                          : "border-transparent opacity-60 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={img}
                        alt=""
                        className="w-full h-full object-cover"
                        loading="lazy"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = "/placeholder.svg";
                        }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Info Section */}
            <div className="space-y-6 md:space-y-10">
              <div className="space-y-4">
                <Badge
                  variant="secondary"
                  className="bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded-full px-4 py-1 border-amber-100 dark:border-amber-800"
                >
                  {product.category}
                </Badge>
                <h1 className="text-2xl md:text-4xl lg:text-5xl font-display font-bold text-slate-900 dark:text-white leading-tight">
                  {product.name}
                </h1>

                {aggregateRating && aggregateRating.count > 0 && (
                  <div className="flex items-center gap-3">
                    <div className="flex bg-yellow-400/10 px-2 py-1 rounded-lg">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-4 h-4 ${n <= Math.round(aggregateRating.average) ? "fill-yellow-400 text-yellow-400" : "text-slate-200 dark:text-slate-700"}`}
                        />
                      ))}
                    </div>
                    <span className="text-sm font-medium text-slate-500">
                      {aggregateRating.average.toFixed(1)} / 5.0 (
                      {aggregateRating.count} reviews)
                    </span>
                  </div>
                )}

                <div className="flex items-baseline gap-3 md:gap-4 pt-2 flex-wrap">
                  <span className="text-2xl md:text-4xl font-bold text-slate-900 dark:text-white">
                    {formatCurrency(finalPrice)}
                  </span>
                  {hasDiscount && (
                    <div className="flex items-center gap-2">
                      <span className="text-xl text-slate-400 line-through font-light">
                        {formatCurrency(product.price)}
                      </span>
                      <Badge className="bg-rose-500 text-white rounded-full">
                        -{discountPercent}% OFF
                      </Badge>
                    </div>
                  )}
                </div>

                <StockIndicator stock={displayStock} />
                <ViewingIndicator productId={product.id} />
                {product.sale_ends_at && (
                  <SaleCountdown endsAt={product.sale_ends_at} />
                )}
                <SocialShare
                  productName={product.name}
                  productUrl={`/products/${product.id}`}
                />
              </div>

              {/* Variants Selector */}
              {variants.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">
                    Select Signature Size
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    {variants.map((v) => (
                      <Button
                        key={v.id}
                        variant={
                          selectedVariant?.id === v.id ? "default" : "outline"
                        }
                        size="lg"
                        className={`min-w-[80px] rounded-2xl h-14 font-bold border-2 transition-all ${
                          selectedVariant?.id === v.id
                            ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-xl scale-105"
                            : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-400"
                        }`}
                        onClick={() => setSelectedVariant(v)}
                        disabled={v.stock <= 0}
                      >
                        {v.size || v.color || "Standard"}
                        {v.stock <= 0 && (
                          <span className="ml-2 opacity-50 text-[10px] italic">
                            Sold
                          </span>
                        )}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {/* Controls */}
              <div className="flex flex-col sm:flex-row gap-4 md:gap-6 items-stretch sm:items-end" id="main-add-to-cart">
                <div className="space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">
                    Quantity
                  </h3>
                  <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl h-14 p-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="rounded-xl h-12 w-12 hover:bg-slate-50"
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <div className="w-12 text-center font-bold text-lg">
                      {quantity}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        setQuantity((q) => Math.min(displayStock, q + 1))
                      }
                      className="rounded-xl h-12 w-12 hover:bg-slate-50"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <Button
                  size="lg"
                  className="flex-1 h-14 md:h-16 rounded-2xl text-base md:text-lg font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-lg shadow-amber-600/20 transition-all active:scale-[0.98]"
                  onClick={handleAddToCart}
                  disabled={displayStock <= 0}
                >
                  {displayStock <= 0 ? (
                    "Join Waiting List"
                  ) : (
                    <span className="flex items-center gap-3">
                      <ShoppingCart className="h-6 w-6" /> Add to Collection
                    </span>
                  )}
                </Button>
              </div>

              <TrustBadges />

              <Tabs defaultValue="details" className="mt-12">
                <TabsList className="w-full justify-start bg-transparent border-b border-slate-200 dark:border-slate-800 h-auto p-0 gap-8">
                  <TabsTrigger
                    value="details"
                    className="text-base font-bold pb-4 data-[state=active]:border-amber-600 data-[state=active]:text-amber-600 border-b-2 border-transparent rounded-none bg-transparent"
                  >
                    Story
                  </TabsTrigger>
                  <TabsTrigger
                    value="shipping"
                    className="text-base font-bold pb-4 data-[state=active]:border-amber-600 data-[state=active]:text-amber-600 border-b-2 border-transparent rounded-none bg-transparent"
                  >
                    Shipping
                  </TabsTrigger>
                  <TabsTrigger
                    value="reviews"
                    className="text-base font-bold pb-4 data-[state=active]:border-amber-600 data-[state=active]:text-amber-600 border-b-2 border-transparent rounded-none bg-transparent"
                  >
                    Reviews
                  </TabsTrigger>
                </TabsList>
                <TabsContent
                  value="details"
                  className="py-8 text-slate-500 dark:text-slate-400 leading-relaxed list-disc"
                >
                  {product.description ||
                    "Every stitch is a promise of quality and luxury..."}
                </TabsContent>
                <TabsContent
                  value="shipping"
                  className="py-8 text-slate-500 dark:text-slate-400"
                >
                  <div className="flex gap-4 items-center mb-4">
                    <Package className="h-5 w-5 text-amber-500" />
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
                    <p className="text-center py-6 text-slate-500">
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

        <FrequentlyBoughtTogether
          currentProductId={product.id}
          category={product.category}
          price={Number(product.price)}
        />
        <SmartRelatedProducts
          currentProductId={product.id}
          category={product.category}
          price={Number(product.price)}
        />
        <RecentlyViewedProducts excludeProductId={product.id} />
      </main>

      <StickyAddToCart
        productName={product.name}
        price={finalPrice}
        onAddToCart={handleAddToCart}
      />
      <Footer />

      <Dialog open={isZoomOpen} onOpenChange={setIsZoomOpen}>
        <DialogContent className="max-w-4xl p-0 border-none bg-transparent shadow-none [&>button]:text-white">
          <img
            src={mainImage}
            alt={product.name}
            className="w-full h-auto rounded-3xl"
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProductDetail;
