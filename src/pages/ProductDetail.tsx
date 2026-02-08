import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { logger } from "@/lib/logger";
import { RelatedProducts } from "@/components/RelatedProducts";
import { ReviewForm } from "@/components/ReviewForm";
import { ReviewsList } from "@/components/ReviewsList";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SocialShare } from "@/components/SocialShare";
import { StockIndicator } from "@/components/StockIndicator";
import { StickyAddToCart } from "@/components/StickyAddToCart";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { TrustBadges } from "@/components/TrustBadges";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ShoppingCart,
  Heart,
  Minus,
  Plus,
  Ruler,
  ZoomIn,
  X,
  ChevronLeft,
  ChevronRight,
  Truck,
  Shield,
  RotateCcw,
  Star,
  Check,
  Package,
  Sparkles,
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useCart } from "@/hooks/useCart";
import { useFavorites } from "@/hooks/useFavorites";
import { motion, AnimatePresence } from "framer-motion";
import { createStructuredDataScript } from "@/lib/structuredData";
import { formatCurrency } from "@/lib/utils";
import { SEOHead, generateProductSchema, generateBreadcrumbSchema } from "@/components/SEOHead";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ProductRecommendations } from "@/components/ProductRecommendations";
import { useProductView } from "@/hooks/useProductView";
import { trackViewItem, trackAddToCart, formatProduct } from "@/lib/analytics";

const ProductDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart: addToCartDb } = useCart();
  const { isFavorite, toggleFavorite, loading: favoritesLoading } = useFavorites();

  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [aggregateRating, setAggregateRating] = useState<{ rating: number; count: number }>();
  const [variants, setVariants] = useState<any[]>([]);
  const [productImages, setProductImages] = useState<string[]>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [reviewRefreshTrigger, setReviewRefreshTrigger] = useState(0);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  useProductView(id);

  // Fetch product, images, variants
  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        // Product
        const { data: productData, error: productError } = await supabase
          .from("products")
          .select("*")
          .eq("id", id)
          .maybeSingle();

        if (productError) throw productError;
        if (!productData) {
          toast.error("Product not found");
          setProduct(null);
          setLoading(false);
          return;
        }

        setProduct(productData);

        // Images
        const { data: imagesData } = await supabase
          .from("product_images")
          .select("image_url")
          .eq("product_id", id)
          .order("position", { ascending: true });

        const images = imagesData?.map((img) => img.image_url) ?? [];
        setProductImages(images.length > 0 ? images : [productData.image_url || ""]);

        // Variants
        const { data: variantsData } = await supabase
          .from("product_variants")
          .select("*")
          .eq("product_id", id);

        if (variantsData && variantsData.length > 0) {
          setVariants(variantsData);
          // Auto-select first in-stock variant
          const inStock = variantsData.find((v) => v.stock > 0);
          setSelectedVariant(inStock || variantsData[0]);
        }

        // Analytics
        const productForAnalytics = formatProduct(productData, 1);
        trackViewItem(productForAnalytics, productData.sale_price || productData.price);
      } catch (error) {
        logger.error("Error fetching product data", error);
        toast.error("Failed to load product");
        setProduct(null);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    // Auth state
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setIsAuthenticated(!!session);
    };
    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setIsAuthenticated(!!session);
    });

    return () => subscription.unsubscribe();
  }, [id]);

  // Aggregate rating
  useEffect(() => {
    if (!product?.id) return;

    const fetchRating = async () => {
      const { data: reviews } = await supabase
        .from("reviews")
        .select("rating")
        .eq("product_id", product.id);

      if (reviews?.length) {
        const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
        setAggregateRating({ rating: avg, count: reviews.length });
      }
    };

    fetchRating();
  }, [product?.id]);

  // Structured data
  useEffect(() => {
    if (!product) return;

    const baseUrl = "https://luxee-store.vercel.app";

    // Build product structured data object compatible with generateProductSchema
    const stockStatus: "InStock" | "OutOfStock" = (product.stock && product.stock > 0) ? "InStock" : "OutOfStock";
    
    const productSchemaObject = {
      name: String(product.name),
      description: String(product.description || ""),
      image: String(productImages[0] || product.image_url || ""),
      price: Number(product.price || 0),
      salePrice: product.sale_price ? Number(product.sale_price) : undefined,
      currency: String(product.currency || "PKR"),
      sku: String(product.sku || product.id),
      brand: String(product.brand || "LUXEES"),
      availability: stockStatus,
      category: String(product.category),
      rating: aggregateRating?.rating,
      reviewCount: aggregateRating?.count,
      url: `${baseUrl}/products/${product.id}`,
    };

    const schema = generateProductSchema(productSchemaObject);
    const breadcrumb = generateBreadcrumbSchema([
      { name: "Home", url: baseUrl },
      { name: "Products", url: `${baseUrl}/products` },
      { name: product.category, url: `${baseUrl}/products?category=${product.category}` },
      { name: product.name, url: `${baseUrl}/products/${product.id}` },
    ]);

    const productScript = createStructuredDataScript(schema, "product-schema");
    const breadcrumbScript = createStructuredDataScript(breadcrumb, "breadcrumb-schema");

    document.head.appendChild(productScript);
    document.head.appendChild(breadcrumbScript);

    return () => {
      document.getElementById("product-schema")?.remove();
      document.getElementById("breadcrumb-schema")?.remove();
    };
  }, [product, productImages, aggregateRating]);

  const hasDiscount = product && product.sale_price && product.sale_price < product.price;
  const discountPercent = hasDiscount ? Math.round((1 - product.sale_price / product.price) * 100) : 0;

  const finalPrice = useMemo(() => {
    if (!product) return 0;
    const base = selectedVariant?.price_adjustment
      ? product.price + Number(selectedVariant.price_adjustment)
      : product.price;
    return hasDiscount ? product.sale_price : base;
  }, [product, selectedVariant, hasDiscount]);

  const displayStock = useMemo(() => {
    if (!product) return 0;
    return selectedVariant ? selectedVariant.stock : product.stock;
  }, [product, selectedVariant]);

  const handleAddToCart = async () => {
    if (!product) return toast.error("Product not available");
    if (variants.length > 0 && !selectedVariant) return toast.error("Please select a variant");
    if (quantity > displayStock) return toast.error(`Only ${displayStock} available`);
    if (displayStock <= 0) return toast.error("Out of stock");

    setAddingToCart(true);

    try {
      await addToCartDb(product.id, selectedVariant?.id || null, quantity);

      trackAddToCart(formatProduct(product, quantity), finalPrice * quantity);
      setAddedToCart(true);
      toast.success(`Added ${quantity} item(s) to cart`);
      setTimeout(() => setAddedToCart(false), 2000);
    } catch (err) {
      logger.error("Add to cart failed", err);
      toast.error("Failed to add to cart");
    } finally {
      setAddingToCart(false);
    }
  };

  const handleQuantityChange = (delta: number) => {
    setQuantity((prev) => {
      const next = prev + delta;
      if (next < 1) return 1;
      if (next > displayStock) {
        toast.error(`Only ${displayStock} available`);
        return displayStock;
      }
      return next;
    });
  };

  const handleVariantChange = (variant: any) => {
    setSelectedVariant(variant);
  };

  const availableVariants = useMemo(() => {
    // Group by size or show all if no common attribute
    return variants;
  }, [variants]);

  const mainImage = productImages[selectedImageIndex] || "https://via.placeholder.com/400x533?text=No+Image";

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navigation />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-muted-foreground">Loading product...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navigation />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-6">
            <Package className="w-24 h-24 mx-auto text-muted-foreground" />
            <h2 className="text-2xl font-bold">Product Not Found</h2>
            <Button onClick={() => navigate("/products")}>Browse Products</Button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEOHead
        title={`${product.name} | LUXE Premium Fashion`}
        description={product.description || `Shop ${product.name} at LUXE.`}
        keywords={`${product.name}, ${product.category}, luxury fashion`}
        canonicalUrl={`/products/${product.id}`}
        ogImage={mainImage}
        ogType="product"
      />

      <Navigation />

      <main className="flex-1">
        <div className="container mx-auto px-4 pt-6">
          <Breadcrumbs productName={product.name} category={product.category} />
        </div>

        <section className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">
            {/* Images */}
            <div className="space-y-4">
              {/* Main Image - Desktop */}
              <div className="hidden md:block relative aspect-[3/4] rounded-2xl overflow-hidden bg-muted shadow-lg group cursor-zoom-in"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = ((e.clientX - rect.left) / rect.width) * 100;
                  const y = ((e.clientY - rect.top) / rect.height) * 100;
                  setMousePosition({ x, y });
                }}
                onMouseEnter={() => setIsHovering(true)}
                onMouseLeave={() => setIsHovering(false)}
                onClick={() => setIsZoomOpen(true)}
              >
                <img
                  src={mainImage}
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform duration-700"
                  style={{ transform: isHovering ? `scale(1.6)` : 'scale(1)' }}
                />

                <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="bg-white/90 px-5 py-3 rounded-full flex items-center gap-2 shadow-lg">
                    <ZoomIn className="w-5 h-5" /> Click to zoom
                  </div>
                </div>
              </div>

              {/* Thumbnails */}
              {productImages.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {productImages.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`flex-shrink-0 w-20 h-24 rounded-xl overflow-hidden border-2 transition-all ${
                        idx === selectedImageIndex ? "border-primary" : "border-transparent hover:border-primary/60"
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {/* Zoom Dialog */}
              <Dialog open={isZoomOpen} onOpenChange={setIsZoomOpen}>
                <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 bg-black">
                  <button
                    className="absolute top-4 right-4 z-10 text-white bg-black/40 p-2 rounded-full"
                    onClick={() => setIsZoomOpen(false)}
                  >
                    <X className="w-6 h-6" />
                  </button>
                  <img
                    src={productImages[selectedImageIndex] || mainImage}
                    alt={product.name}
                    className="w-full h-full object-contain"
                  />
                </DialogContent>
              </Dialog>
            </div>

            {/* Info */}
            <div className="space-y-8">
              <div>
                <p className="text-sm uppercase tracking-wider text-primary font-medium">{product.category}</p>
                <h1 className="text-3xl md:text-4xl font-bold mt-2">{product.name}</h1>

                {aggregateRating && (
                  <div className="flex items-center gap-2 mt-3">
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-5 h-5 ${n <= Math.round(aggregateRating.rating) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`}
                        />
                      ))}
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {aggregateRating.rating.toFixed(1)} ({aggregateRating.count})
                    </span>
                  </div>
                )}

                <div className="mt-4 flex items-baseline gap-3">
                  <span className="text-3xl md:text-4xl font-bold">
                    {formatCurrency(finalPrice)}
                  </span>
                  {hasDiscount && (
                    <>
                      <span className="text-xl text-muted-foreground line-through">
                        {formatCurrency(product.price)}
                      </span>
                      <Badge variant="destructive">-{discountPercent}%</Badge>
                    </>
                  )}
                </div>

                <div className="mt-2">
                  <StockIndicator stock={displayStock} />
                </div>
              </div>

              {/* Variants */}
              {variants.length > 0 && (
                <div className="space-y-6">
                  <h3 className="font-semibold text-lg">Select Variant</h3>
                  <div className="flex flex-wrap gap-3">
                    {availableVariants.map((variant) => (
                      <Button
                        key={variant.id}
                        variant={selectedVariant?.id === variant.id ? "default" : "outline"}
                        size="lg"
                        className={`min-w-[80px] ${selectedVariant?.id === variant.id ? "ring-2 ring-primary" : ""}`}
                        onClick={() => handleVariantChange(variant)}
                        disabled={variant.stock <= 0}
                      >
                        {variant.size || variant.color || variant.name || "Default"}
                        {variant.stock <= 0 && <span className="ml-2 text-xs">(Out)</span>}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity */}
              <div className="space-y-3">
                <h3 className="font-semibold text-lg">Quantity</h3>
                <div className="flex items-center gap-6">
                  <div className="flex border rounded-lg overflow-hidden">
                    <Button variant="ghost" size="icon" onClick={() => handleQuantityChange(-1)} disabled={quantity <= 1}>
                      <Minus className="h-4 w-4" />
                    </Button>
                    <div className="w-16 flex items-center justify-center font-medium text-lg">
                      {quantity}
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => handleQuantityChange(1)} disabled={quantity >= displayStock}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  {displayStock < 10 && displayStock > 0 && (
                    <span className="text-red-600 font-medium">Only {displayStock} left!</span>
                  )}
                </div>
              </div>

              {/* CTA */}
              <Button
                size="lg"
                className="w-full h-14 text-lg font-semibold"
                onClick={handleAddToCart}
                disabled={addingToCart || displayStock <= 0 || (variants.length > 0 && !selectedVariant)}
              >
                {addingToCart ? (
                  <span className="flex items-center gap-2">
                    <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
                    Adding...
                  </span>
                ) : addedToCart ? (
                  <span className="flex items-center gap-2">
                    <Check className="h-5 w-5" /> Added!
                  </span>
                ) : displayStock <= 0 ? (
                  "Out of Stock"
                ) : (
                  <span className="flex items-center gap-2">
                    <ShoppingCart className="h-5 w-5" /> Add to Cart
                  </span>
                )}
              </Button>

              <SocialShare productName={product.name} productUrl={`/products/${product.id}`} />

              {/* Trust */}
              <TrustBadges />

              {/* Tabs */}
              <Tabs defaultValue="details" className="mt-10">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="shipping">Shipping</TabsTrigger>
                  <TabsTrigger value="reviews">Reviews</TabsTrigger>
                </TabsList>

                <TabsContent value="details" className="mt-6">
                  <p className="text-muted-foreground leading-relaxed">
                    {product.description || "Premium quality product description..."}
                  </p>
                </TabsContent>

                <TabsContent value="shipping" className="mt-6">
                  <p className="text-muted-foreground">Free shipping on orders over $100. 30-day returns.</p>
                </TabsContent>

                <TabsContent value="reviews" className="mt-6">
                  {isAuthenticated ? (
                    <ReviewForm
                      productId={product.id}
                      onReviewSubmitted={() => setReviewRefreshTrigger((p) => p + 1)}
                    />
                  ) : (
                    <p className="text-center text-muted-foreground">Log in to write a review</p>
                  )}
                  <ReviewsList productId={product.id} refreshTrigger={reviewRefreshTrigger} />
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </section>

        <ProductRecommendations currentProductId={product.id} />
        <RelatedProducts currentProductId={product.id} category={product.category} price={finalPrice} />
        <RecentlyViewed />
      </main>

      <StickyAddToCart
        productName={product.name}
        price={finalPrice}
        onAddToCart={handleAddToCart}
      />

      <Footer />
    </div>
  );
};

export default ProductDetail;