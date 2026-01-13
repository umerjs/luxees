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
import { RecentlyViewed, addToRecentlyViewed } from "@/components/RecentlyViewed";
import { TrustBadges } from "@/components/TrustBadges";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ShoppingCart, Heart, Minus, Plus, Ruler, ZoomIn, X, ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useCart } from "@/hooks/useCart";
import { useFavorites } from "@/hooks/useFavorites";
import { 
  generateProductSchema, 
  generateBreadcrumbSchema,
  createStructuredDataScript 
} from "@/lib/structuredData";
import { SEOHead } from "@/components/SEOHead";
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

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart: addToCartDb } = useCart();
  const { isFavorite, toggleFavorite, loading: favoritesLoading } = useFavorites();
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState("M");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [reviewRefreshTrigger, setReviewRefreshTrigger] = useState(0);
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);
  const [aggregateRating, setAggregateRating] = useState<{ rating: number; count: number } | undefined>();
  const [variants, setVariants] = useState<any[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [productImages, setProductImages] = useState<string[]>([]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  
  // Track product view for recommendations
  useProductView(id);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) {
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .eq("id", id)
          .maybeSingle();

        if (error) throw error;
        
        if (!data) {
          toast.error("Product not found");
          setProduct(null);
        } else {
          setProduct(data);
          
          // Fetch product images from product_images table
          const { data: imagesData, error: imagesError } = await supabase
            .from("product_images")
            .select("image_url")
            .eq("product_id", id)
            .order("position", { ascending: true });
          
          if (!imagesError && imagesData && imagesData.length > 0) {
            const imageUrls = imagesData.map(img => img.image_url);
            setProductImages(imageUrls);
          } else {
            // Fallback to main product image if no additional images
            setProductImages(data.image_url ? [data.image_url] : []);
          }
          
          // Fetch variants for this product
          const { data: variantsData, error: variantsError } = await supabase
            .from("product_variants")
            .select("*")
            .eq("product_id", id);
          
          if (!variantsError && variantsData) {
            setVariants(variantsData);
            const defaultVariant = variantsData.find(v => v.stock > 0) || variantsData[0];
            if (defaultVariant) {
              setSelectedVariant(defaultVariant);
              setSelectedSize(defaultVariant.size || "M");
            }
          }
        }
      } catch (error) {
        logger.error("Error fetching product", error);
        toast.error("Failed to load product");
        setProduct(null);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();

    // Check authentication
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setIsAuthenticated(!!session);
    };
    
    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAuthenticated(!!session);
    });

    return () => subscription.unsubscribe();
  }, [id]);

  // Fetch aggregate rating for structured data
  useEffect(() => {
    if (!product) return;

    const fetchStructuredData = async () => {
      try {
        const { data: reviews } = await supabase
          .from("reviews")
          .select("rating")
          .eq("product_id", product.id);

        if (reviews && reviews.length > 0) {
          const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
          setAggregateRating({ rating: avgRating, count: reviews.length });
        }
      } catch (error) {
        logger.error("Error fetching structured data", error);
      }
    };

    fetchStructuredData();
  }, [product]);

  // Inject structured data into page head
  useEffect(() => {
    if (!product) return;

    const baseUrl = "https://luxurious-store.vercel.app";
    
    const productSchema = generateProductSchema(
      product,
      productImages,
      aggregateRating
    );
    
    const breadcrumbSchema = generateBreadcrumbSchema([
      { name: "Home", url: baseUrl },
      { name: "Products", url: `${baseUrl}/products` },
      { name: product.category, url: `${baseUrl}/products?category=${product.category}` },
      { name: product.name }
    ]);

    const productScript = createStructuredDataScript(productSchema, "product-schema");
    const breadcrumbScript = createStructuredDataScript(breadcrumbSchema, "breadcrumb-schema");
    
    document.head.appendChild(productScript);
    document.head.appendChild(breadcrumbScript);

    return () => {
      document.getElementById("product-schema")?.remove();
      document.getElementById("breadcrumb-schema")?.remove();
    };
  }, [product, productImages, aggregateRating]);

  const handleAddToCart = async () => {
    if (!product) {
      toast.error("Product not available");
      return;
    }

    // Get stock from selected variant if available, otherwise use product stock
    const availableStock = selectedVariant ? selectedVariant.stock : product.stock;

    // Validate stock
    if (availableStock <= 0) {
      toast.error("This product is out of stock");
      return;
    }

    // Validate quantity against stock
    if (quantity > availableStock) {
      toast.error(`Only ${availableStock} items available in stock`);
      return;
    }

    // Validate variant selection for products with variants
    if (variants.length > 0 && !selectedVariant) {
      toast.error("Please select size and color");
      return;
    }

    setAddingToCart(true);
    
    try {
      await addToCartDb(product.id, selectedVariant?.id || null, quantity);
      toast.success(`Added ${quantity} item(s) to cart`);
    } catch (error) {
      logger.error("Error adding to cart", error);
      toast.error("Failed to add item to cart. Please try again.");
    } finally {
      setAddingToCart(false);
    }
  };

  const handleQuantityChange = (newQuantity: number) => {
    if (newQuantity < 1) {
      setQuantity(1);
      return;
    }
    
    const availableStock = selectedVariant ? selectedVariant.stock : product.stock;
    
    if (product && newQuantity > availableStock) {
      toast.error(`Only ${availableStock} items available`);
      setQuantity(availableStock);
      return;
    }
    
    setQuantity(newQuantity);
  };

  // Handle size selection and find matching variant
  const handleSizeChange = (size: string) => {
    setSelectedSize(size);
    const matchingVariant = variants.find(v => v.size === size);
    setSelectedVariant(matchingVariant || null);
  };

  // Get unique sizes from variants
  const availableSizes = variants.length > 0 
    ? [...new Set(variants.map(v => v.size).filter(Boolean))]
    : ["XS", "S", "M", "L", "XL", "XXL"];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMousePosition({ x, y });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <div className="container mx-auto px-4 py-8 flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading product...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <div className="container mx-auto px-4 py-8 flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground text-lg mb-6">Product not found</p>
            <Button onClick={() => navigate("/")}>Go to Home</Button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const FALLBACK_IMAGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='533' viewBox='0 0 400 533'%3E%3Crect fill='%23e5e7eb' width='400' height='533'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='24' fill='%239ca3af'%3ENo Image%3C/text%3E%3C/svg%3E";
  const mainImage = productImages.length > 0 ? productImages[selectedImageIndex] : FALLBACK_IMAGE;

  // Calculate display price with variant adjustment
  const displayPrice = selectedVariant && selectedVariant.price_adjustment
    ? product.price + parseFloat(selectedVariant.price_adjustment)
    : product.price;

  // Get display stock
  const displayStock = selectedVariant ? selectedVariant.stock : product.stock;

  // Generate product structured data
  const productStructuredData = generateProductSchema(
    {
      id: product.id,
      name: product.name,
      description: product.description,
      price: displayPrice,
      image_url: mainImage !== FALLBACK_IMAGE ? mainImage : null,
      stock: displayStock,
    },
    productImages.slice(1),
    aggregateRating
  );

  return (
    <div className="min-h-screen flex flex-col">
      <SEOHead
        title={`${product.name} | LUXE Premium Fashion`}
        description={product.description || `Shop ${product.name} at LUXE. Premium ${product.category} fashion with free shipping on orders over $100.`}
        keywords={`${product.name}, ${product.category}, luxury fashion, premium clothing, buy online`}
        canonicalUrl={`/products/${product.id}`}
        ogImage={mainImage !== FALLBACK_IMAGE ? mainImage : undefined}
        ogType="product"
        structuredData={productStructuredData}
      />
      <Navigation />
      
      <div className="container mx-auto px-4 py-8">
        <Breadcrumbs productName={product.name} category={product.category} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Product Image Gallery */}
          <div className="space-y-4">
            {/* Main Image with Zoom */}
            <div 
              className="aspect-[3/4] overflow-hidden rounded-lg bg-muted relative group cursor-zoom-in"
              onMouseMove={handleMouseMove}
              onMouseEnter={() => setIsHovering(true)}
              onMouseLeave={() => setIsHovering(false)}
              onClick={() => setIsZoomOpen(true)}
              role="button"
              tabIndex={0}
              aria-label="Click to zoom image"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  setIsZoomOpen(true);
                }
              }}
            >
              <img
                src={mainImage}
                alt={`${product.name} - Image ${selectedImageIndex + 1}`}
                className="h-full w-full object-cover transition-transform duration-300"
                style={{
                  transform: isHovering ? `scale(1.5)` : 'scale(1)',
                  transformOrigin: `${mousePosition.x}% ${mousePosition.y}%`
                }}
                loading="lazy"
              />
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
                <div className="bg-white/90 backdrop-blur-sm px-4 py-2 rounded-lg flex items-center gap-2">
                  <ZoomIn className="h-5 w-5" />
                  <span className="text-sm font-medium">Click to zoom</span>
                </div>
              </div>
            </div>

            {/* Thumbnail Gallery */}
            {productImages.length > 1 && (
              <div className="relative">
                <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide">
                  {productImages.map((image, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImageIndex(index)}
                      className={`flex-shrink-0 w-20 h-24 rounded-lg overflow-hidden border-2 transition-all snap-start ${
                        selectedImageIndex === index 
                          ? 'border-primary ring-2 ring-primary ring-offset-2' 
                          : 'border-muted hover:border-primary/50'
                      }`}
                      aria-label={`View image ${index + 1}`}
                    >
                      <img
                        src={image}
                        alt={`${product.name} thumbnail ${index + 1}`}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
                
                {/* Navigation Arrows for Thumbnails */}
                {productImages.length > 5 && (
                  <>
                    <Button
                      variant="outline"
                      size="icon"
                      className="absolute left-0 top-1/2 -translate-y-1/2 bg-white/90 backdrop-blur-sm"
                      onClick={() => {
                        const container = document.querySelector('.overflow-x-auto');
                        if (container) container.scrollBy({ left: -200, behavior: 'smooth' });
                      }}
                      aria-label="Scroll thumbnails left"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="absolute right-0 top-1/2 -translate-y-1/2 bg-white/90 backdrop-blur-sm"
                      onClick={() => {
                        const container = document.querySelector('.overflow-x-auto');
                        if (container) container.scrollBy({ left: 200, behavior: 'smooth' });
                      }}
                      aria-label="Scroll thumbnails right"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </div>
            )}

            {/* Fullscreen Zoom Modal with Gallery Navigation */}
            <Dialog open={isZoomOpen} onOpenChange={setIsZoomOpen}>
              <DialogContent className="max-w-7xl w-full h-[90vh] p-0">
                <DialogHeader className="sr-only">
                  <DialogTitle>Product Image Zoom</DialogTitle>
                  <DialogDescription>Zoomed view of {product.name}</DialogDescription>
                </DialogHeader>
                <div className="relative h-full w-full bg-black">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-4 right-4 z-10 bg-white/10 hover:bg-white/20 text-white"
                    onClick={() => setIsZoomOpen(false)}
                    aria-label="Close zoom view"
                  >
                    <X className="h-6 w-6" />
                  </Button>
                  
                  {/* Navigation arrows in zoom view */}
                  {productImages.length > 1 && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-white/10 hover:bg-white/20 text-white"
                        onClick={() => setSelectedImageIndex(prev => prev > 0 ? prev - 1 : productImages.length - 1)}
                        aria-label="Previous image"
                      >
                        <ChevronLeft className="h-8 w-8" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute right-4 top-1/2 -translate-y-1/2 z-10 bg-white/10 hover:bg-white/20 text-white"
                        onClick={() => setSelectedImageIndex(prev => prev < productImages.length - 1 ? prev + 1 : 0)}
                        aria-label="Next image"
                      >
                        <ChevronRight className="h-8 w-8" />
                      </Button>
                    </>
                  )}
                  
                  <img
                    src={mainImage}
                    alt={`${product.name} - Zoomed view`}
                    className="h-full w-full object-contain"
                  />
                  
                  {/* Image counter */}
                  {productImages.length > 1 && (
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 text-white px-4 py-2 rounded-full text-sm">
                      {selectedImageIndex + 1} / {productImages.length}
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            <div>
              <p className="text-sm text-muted-foreground uppercase tracking-wider mb-2">
                {product.category}
              </p>
              <h1 className="text-4xl font-bold mb-4">{product.name}</h1>
              <div className="flex items-center gap-4 mb-4">
                <p className="text-3xl font-bold">${displayPrice.toFixed(2)}</p>
                <StockIndicator stock={displayStock} />
              </div>
              <SocialShare productName={product.name} productUrl={`/products/${product.id}`} />
            </div>

            <p className="text-muted-foreground leading-relaxed">
              {product.description || "High-quality product crafted with care and attention to detail."}
            </p>

            {/* Size Selection */}
            {(product.category === "Clothing" || variants.length > 0) && availableSizes.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">
                    Select Size <span className="text-red-500">*</span>
                  </h3>
                  <Dialog open={sizeGuideOpen} onOpenChange={setSizeGuideOpen}>
                    <DialogTrigger asChild>
                      <Button variant="ghost" size="sm" className="text-sm">
                        <Ruler className="h-4 w-4 mr-2" />
                        Size Guide
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>Size Guide</DialogTitle>
                        <DialogDescription>
                          Find your perfect fit with our comprehensive sizing chart
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-6">
                        <div>
                          <h4 className="font-semibold mb-3">Clothing Measurements (inches)</h4>
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead className="border-b">
                                <tr>
                                  <th className="text-left py-2">Size</th>
                                  <th className="text-left py-2">Chest</th>
                                  <th className="text-left py-2">Waist</th>
                                  <th className="text-left py-2">Hips</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr className="border-b">
                                  <td className="py-2 font-medium">XS</td>
                                  <td className="py-2">32-34</td>
                                  <td className="py-2">24-26</td>
                                  <td className="py-2">34-36</td>
                                </tr>
                                <tr className="border-b">
                                  <td className="py-2 font-medium">S</td>
                                  <td className="py-2">34-36</td>
                                  <td className="py-2">26-28</td>
                                  <td className="py-2">36-38</td>
                                </tr>
                                <tr className="border-b">
                                  <td className="py-2 font-medium">M</td>
                                  <td className="py-2">36-38</td>
                                  <td className="py-2">28-30</td>
                                  <td className="py-2">38-40</td>
                                </tr>
                                <tr className="border-b">
                                  <td className="py-2 font-medium">L</td>
                                  <td className="py-2">38-40</td>
                                  <td className="py-2">30-32</td>
                                  <td className="py-2">40-42</td>
                                </tr>
                                <tr className="border-b">
                                  <td className="py-2 font-medium">XL</td>
                                  <td className="py-2">40-42</td>
                                  <td className="py-2">32-34</td>
                                  <td className="py-2">42-44</td>
                                </tr>
                                <tr>
                                  <td className="py-2 font-medium">XXL</td>
                                  <td className="py-2">42-44</td>
                                  <td className="py-2">34-36</td>
                                  <td className="py-2">44-46</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
                        <div className="bg-muted p-4 rounded-lg">
                          <h4 className="font-semibold mb-2">How to Measure</h4>
                          <ul className="space-y-2 text-sm text-muted-foreground">
                            <li><strong>Chest:</strong> Measure around the fullest part of your chest</li>
                            <li><strong>Waist:</strong> Measure around the narrowest part of your waist</li>
                            <li><strong>Hips:</strong> Measure around the fullest part of your hips</li>
                          </ul>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
                <div className="flex flex-wrap gap-2">
                  {availableSizes.map((size) => {
                    const sizeVariants = variants.filter(v => v.size === size);
                    const isOutOfStock = sizeVariants.length > 0 && sizeVariants.every(v => v.stock <= 0);
                    
                    return (
                      <Button
                        key={size}
                        variant={selectedSize === size ? "default" : "outline"}
                        size="sm"
                        className="h-10 w-16"
                        onClick={() => handleSizeChange(size)}
                        disabled={isOutOfStock}
                        aria-pressed={selectedSize === size}
                      >
                        {size}
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}


            {/* Quantity */}
            <div>
              <h3 className="font-semibold mb-3">Quantity</h3>
              <div className="flex items-center gap-4">
                <div className="flex items-center border rounded-lg">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleQuantityChange(quantity - 1)}
                    disabled={quantity <= 1}
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="w-12 text-center font-semibold" aria-live="polite">
                    {quantity}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleQuantityChange(quantity + 1)}
                    disabled={quantity >= displayStock}
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {displayStock < 10 && displayStock > 0 && (
                  <span className="text-sm text-amber-600">
                    Only {displayStock} left in stock
                  </span>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-3 pt-4">
              <Button 
                id="main-add-to-cart"
                size="lg" 
                className="w-full gradient-primary btn-glow"
                onClick={handleAddToCart}
                disabled={addingToCart || displayStock <= 0}
              >
                {addingToCart ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
                    Adding to Cart...
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-5 w-5 mr-2" />
                    {displayStock <= 0 ? 'Out of Stock' : 'Add to Cart'}
                  </>
                )}
              </Button>
              <Button
                size="lg"
                variant={isFavorite(product.id) ? "secondary" : "outline"}
                className="w-full"
                onClick={async () => {
                  if (!product || favoritesLoading) return;
                  await toggleFavorite(product.id);
                }}
                disabled={favoritesLoading}
                aria-pressed={isFavorite(product.id)}
              >
                <Heart className={`h-5 w-5 mr-2 ${isFavorite(product.id) ? 'fill-primary text-primary' : ''}`} />
                {isFavorite(product.id) ? 'Remove from Wishlist' : 'Add to Wishlist'}
              </Button>
            </div>

            {/* Product Details Tabs */}
            <div className="border-t pt-6">
              <Tabs defaultValue="details" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="shipping">Shipping</TabsTrigger>
                  <TabsTrigger value="reviews">Reviews</TabsTrigger>
                </TabsList>
                
                <TabsContent value="details" className="mt-4 space-y-2 text-sm text-muted-foreground">
                  <p>• 100% Organic Cotton</p>
                  <p>• Classic crew neck</p>
                  <p>• Regular fit</p>
                  <p>• Machine washable</p>
                  <p>• Imported</p>
                </TabsContent>
                
                <TabsContent value="shipping" className="mt-4 space-y-2 text-sm text-muted-foreground">
                  <p>• Free shipping on orders over $100</p>
                  <p>• 30-day return policy</p>
                  <p>• Ships within 2-3 business days</p>
                  <p>• Express shipping available</p>
                </TabsContent>
                
                <TabsContent value="reviews" className="mt-4 space-y-6">
                  {isAuthenticated ? (
                    <div className="space-y-6">
                      <div>
                        <h3 className="font-semibold mb-4">Write a Review</h3>
                        <ReviewForm 
                          productId={product.id} 
                          onReviewSubmitted={() => setReviewRefreshTrigger(prev => prev + 1)}
                        />
                      </div>
                      <div className="border-t pt-6">
                        <h3 className="font-semibold mb-4">Customer Reviews</h3>
                        <ReviewsList 
                          productId={product.id}
                          refreshTrigger={reviewRefreshTrigger}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="bg-muted p-6 rounded-lg text-center">
                        <p className="text-muted-foreground mb-4">
                          Please log in to write a review
                        </p>
                        <Button onClick={() => navigate("/auth")}>
                          Log In
                        </Button>
                      </div>
                      <div className="border-t pt-6">
                        <h3 className="font-semibold mb-4">Customer Reviews</h3>
                        <ReviewsList 
                          productId={product.id}
                          refreshTrigger={reviewRefreshTrigger}
                        />
                      </div>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
      </div>

      <TrustBadges />

      {/* AI-Powered Recommendations */}
      <ProductRecommendations 
        currentProductId={product.id}
        title="You May Also Like"
        limit={6}
      />

      {/* Related Products Section */}
      <RelatedProducts 
        currentProductId={product.id} 
        category={product.category}
        price={product.price}
      />

      <RecentlyViewed />

      <StickyAddToCart 
        productName={product.name}
        price={product.price}
        onAddToCart={handleAddToCart}
      />

      <Footer />
    </div>
  );
};

export default ProductDetail;
