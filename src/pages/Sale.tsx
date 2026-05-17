import { useState, useEffect, useRef } from "react";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { DbProductCard } from "@/components/DbProductCard";
import { useCart } from "@/hooks/useCart";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import {
  Zap,
  Flame,
  Percent,
  Gift,
  Sparkles,
  Tag,
  TrendingDown,
  ShoppingBag,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Truck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { SEOHead, generateWebPageSchema } from "@/components/SEOHead";
import { formatCurrency } from "@/lib/utils";

interface SaleProduct {
  id: string;
  name: string;
  price: number;
  sale_price: number | null;
  sale_ends_at: string | null;
  image_url: string | null;
  category: string;
  stock: number;
  is_featured: boolean | null;
  is_new_arrival: boolean | null;
}

interface ActiveDiscount {
  id: string;
  code: string;
  description: string | null;
  discount_type: string;
  discount_value: number;
  applies_to: string | null;
  minimum_purchase: number | null;
}

export default function Sale() {
  const [saleProducts, setSaleProducts] = useState<SaleProduct[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<SaleProduct[]>([]);
  const [activeDiscounts, setActiveDiscounts] = useState<ActiveDiscount[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const { addToCart } = useCart();
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 23,
    minutes: 59,
    seconds: 59,
  });

  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollTo =
        direction === "left"
          ? scrollLeft - clientWidth / 2
          : scrollLeft + clientWidth / 2;
      scrollRef.current.scrollTo({ left: scrollTo, behavior: "smooth" });
    }
  };

  useEffect(() => {
    fetchSaleData();

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        } else if (prev.days > 0) {
          return { days: prev.days - 1, hours: 23, minutes: 59, seconds: 59 };
        } else {
          return { days: 0, hours: 23, minutes: 59, seconds: 59 };
        }
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const fetchSaleData = async () => {
    try {
      setLoading(true);

      const { data: onSale } = await supabase
        .from("products")
        .select("*")
        .not("sale_price", "is", null)
        .gt("stock", 0)
        .order("created_at", { ascending: false })
        .limit(12);

      const { data: featured } = await supabase
        .from("products")
        .select("*")
        .eq("is_featured", true)
        .gt("stock", 0)
        .limit(8);

      const { data: discounts } = await supabase
        .from("discount_codes")
        .select(
          "id, code, description, discount_type, discount_value, applies_to, minimum_purchase",
        )
        .eq("active", true)
        .lte("valid_from", new Date().toISOString())
        .or(`valid_until.is.null,valid_until.gt.${new Date().toISOString()}`)
        .limit(6);

      setSaleProducts(onSale || []);
      setFeaturedProducts(featured || []);
      setActiveDiscounts(discounts || []);

      if (onSale && onSale.length > 0) {
        const firstSaleEnd = onSale.find((p) => p.sale_ends_at)?.sale_ends_at;
        if (firstSaleEnd) {
          const endDate = new Date(firstSaleEnd);
          const now = new Date();
          const diff = endDate.getTime() - now.getTime();
          if (diff > 0) {
            setTimeLeft({
              days: Math.floor(diff / (1000 * 60 * 60 * 24)),
              hours: Math.floor(
                (diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
              ),
              minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
              seconds: Math.floor((diff % (1000 * 60)) / 1000),
            });
          }
        }
      }
    } catch (error) {
      console.error("Error fetching sale data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (productId: string) => {
    addToCart(productId, null, 1);
  };

  const calculateDiscount = (price: number, salePrice: number) => {
    return Math.round(((price - salePrice) / price) * 100);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success(`Copied ${code} to clipboard!`);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const TimeBlock = ({ value, label }: { value: number; label: string }) => (
    <div className="flex flex-col items-center gap-2">
      <motion.div
        key={value}
        initial={{ scale: 1.2, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-16 h-20 md:w-20 md:h-24 bg-card/60 backdrop-blur-xl border border-border/50 rounded-2xl flex items-center justify-center shadow-xl shadow-primary/10"
      >
        <span className="text-3xl md:text-4xl font-display font-black text-primary">
          {value.toString().padStart(2, "0")}
        </span>
      </motion.div>
      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        {label}
      </span>
    </div>
  );

  return (
    <>
      <SEOHead
        title="Sale - Up to 36% Off Women's Fashion | LUXE"
        description="Shop our exclusive sale with up to 36% off on women's fashion. Limited time deals on premium clothing and accessories. Don't miss out!"
        keywords="sale, discount, women's fashion sale, clearance, deals, fashion offers"
        canonicalUrl="/sale"
        structuredData={generateWebPageSchema({
          name: "Sale | LUXE Premium Fashion",
          description:
            "Shop our exclusive sale with up to 36% off on women's fashion.",
          url: "https://luxurious-store.vercel.app/sale",
        })}
      />

      <Navigation />

      <main className="bg-background text-foreground">
        {/* Hero Banner - Cinematic Campaign */}
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-background to-black py-20 md:py-32">
          {/* Grain overlay */}
          <div
            className="absolute inset-0 opacity-[0.03] pointer-events-none"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
            }}
          />

          {/* Floating glow orbs */}
          <div className="absolute top-20 left-20 w-72 h-72 bg-primary/20 rounded-full blur-3xl animate-float-slow" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-destructive/15 rounded-full blur-3xl animate-float" />
          <div className="absolute top-1/2 left-1/3 w-64 h-64 bg-primary/10 rounded-full blur-3xl animate-float-slow" />

          <div className="container mx-auto px-4 relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="text-center"
            >
              {/* Badge */}
              <div className="flex items-center justify-center gap-3 mb-8">
                <div className="relative">
                  <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse" />
                  <div className="relative flex items-center justify-center gap-3 px-6 py-2.5 bg-primary/10 border border-primary/30 rounded-full">
                    <motion.div
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      <Zap className="h-5 w-5 text-primary" />
                    </motion.div>
                    <span className="text-sm font-bold uppercase tracking-widest text-primary">
                      Limited Time Only
                    </span>
                    <motion.div
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      <Zap className="h-5 w-5 text-primary" />
                    </motion.div>
                  </div>
                </div>
              </div>

              <h1 className="font-display text-6xl md:text-8xl lg:text-9xl font-black tracking-tight leading-[0.9] mb-6">
                MEGA <span className="text-gradient">SALE</span>
              </h1>

              <p className="text-lg md:text-xl mb-14 max-w-2xl mx-auto font-light tracking-wide text-muted-foreground">
                Exceptional savings on luxury fashion. Real discounts. Real
                style. Real value.
              </p>

              {/* Countdown Timer */}
              <div className="flex items-center justify-center gap-3 md:gap-4 flex-wrap">
                {timeLeft.days > 0 && (
                  <>
                    <TimeBlock value={timeLeft.days} label="Days" />
                    <span className="text-2xl font-light text-primary/40 -mt-6">
                      :
                    </span>
                  </>
                )}
                <TimeBlock value={timeLeft.hours} label="Hours" />
                <span className="text-2xl font-light text-primary/40 -mt-6">
                  :
                </span>
                <TimeBlock value={timeLeft.minutes} label="Mins" />
                <span className="text-2xl font-light text-primary/40 -mt-6">
                  :
                </span>
                <TimeBlock value={timeLeft.seconds} label="Secs" />
              </div>
            </motion.div>
          </div>

          {/* Decorative elements */}
          <div className="absolute top-8 left-8 opacity-10">
            <Percent className="h-24 w-24 text-foreground animate-pulse" />
          </div>
          <div className="absolute bottom-8 right-8 opacity-10">
            <Gift className="h-28 w-28 text-foreground animate-bounce" />
          </div>
        </section>

        {/* Animated Marquee Strip */}
        <div className="overflow-hidden bg-primary/5 border-y border-border/50 py-3">
          <motion.div
            className="flex whitespace-nowrap"
            animate={{ x: [0, -1200] }}
            transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          >
            {Array(3)
              .fill(
                "FREE SHIPPING · UP TO 36% OFF · EXCLUSIVE DEALS · LIMITED QUANTITIES · ",
              )
              .map((text, i) => (
                <span
                  key={i}
                  className="text-xs font-bold uppercase tracking-[0.3em] text-primary/60 mx-8"
                >
                  {text}
                </span>
              ))}
          </motion.div>
        </div>

        {/* Sale Stats Banner */}
        <div className="bg-card/40 border-b border-border/50">
          <div className="container mx-auto px-4 py-8 grid grid-cols-3 gap-4">
            {[
              { value: "36%", label: "Maximum Savings", icon: Percent },
              { value: "FREE", label: "Shipping Worldwide", icon: Truck },
              { value: "LTD", label: "Limited Stock", icon: Flame },
            ].map((stat) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="text-center space-y-1"
              >
                <div className="text-2xl md:text-3xl font-display font-black text-gradient">
                  {stat.value}
                </div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">
                  {stat.label}
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Active Promo Codes - Premium Design */}
        {activeDiscounts.length > 0 && (
          <section className="relative py-20 md:py-28 bg-background">
            <div className="container mx-auto px-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="text-center mb-14"
              >
                <div className="flex items-center justify-center gap-4 mb-6">
                  <div className="h-px w-12 md:w-24 bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
                  <Sparkles className="h-6 w-6 text-primary" />
                  <span className="text-xs font-bold uppercase tracking-[0.3em] text-primary">
                    Active Promo Codes
                  </span>
                  <Sparkles className="h-6 w-6 text-primary" />
                  <div className="h-px w-12 md:w-24 bg-gradient-to-l from-transparent via-primary/50 to-transparent" />
                </div>
                <h3 className="font-display text-4xl md:text-5xl font-black mb-3">
                  Exclusive <span className="text-gradient">Savings</span>
                </h3>
                <p className="text-base md:text-lg max-w-xl mx-auto text-muted-foreground">
                  Copy these codes and unlock extra savings at checkout
                </p>
              </motion.div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
                {activeDiscounts.map((discount: any, index: number) => (
                  <motion.div
                    key={discount.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1 }}
                    whileHover={{ y: -6, transition: { duration: 0.3 } }}
                    className="group relative"
                  >
                    {/* Glow effect on hover */}
                    <div className="absolute inset-0 bg-gradient-to-r from-primary/25 to-orange-500/25 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                    <div
                      className="relative rounded-2xl p-6 cursor-pointer transition-all duration-300 border-2 border-dashed border-border hover:border-primary/50 bg-card/40 backdrop-blur-sm"
                      onClick={() => handleCopyCode(discount.code)}
                    >
                      <div className="space-y-5">
                        {/* Code display */}
                        <div className="flex items-center gap-3">
                          <div className="p-3 rounded-xl bg-primary/10">
                            <Tag className="h-5 w-5 text-primary" />
                          </div>
                          <code className="font-mono font-black text-2xl tracking-[0.15em] text-primary">
                            {discount.code}
                          </code>
                        </div>

                        {/* Discount value */}
                        <div className="border-t border-b border-border/50 py-4">
                          <span className="text-5xl font-display font-black text-gradient">
                            {discount.discount_type === "percentage"
                              ? `${discount.discount_value}%`
                              : `$${discount.discount_value}`}
                          </span>
                          <span className="ml-2 text-sm font-bold text-muted-foreground">
                            OFF
                          </span>
                        </div>

                        {/* Description */}
                        {discount.description && (
                          <p className="text-sm leading-relaxed text-muted-foreground">
                            {discount.description}
                          </p>
                        )}

                        {/* Footer info */}
                        <div className="flex items-center justify-between pt-3">
                          <div className="flex gap-2">
                            {discount.applies_to === "specific" && (
                              <Badge className="text-xs px-2 py-1 font-semibold bg-card border border-primary/30 text-primary">
                                Select Items
                              </Badge>
                            )}
                            {discount.minimum_purchase &&
                              discount.minimum_purchase > 0 && (
                                <span className="text-xs font-semibold text-muted-foreground">
                                  Min.{" "}
                                  {formatCurrency(discount.minimum_purchase)}
                                </span>
                              )}
                          </div>
                          <motion.div
                            className="flex items-center gap-2 font-semibold text-primary"
                            animate={
                              copiedCode === discount.code
                                ? { scale: [1, 1.2, 1] }
                                : {}
                            }
                            transition={{ duration: 0.3 }}
                          >
                            {copiedCode === discount.code ? (
                              <>
                                <Check className="h-4 w-4" />
                                Copied!
                              </>
                            ) : (
                              <>
                                <Copy className="h-4 w-4" />
                                Copy
                              </>
                            )}
                          </motion.div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Products On Sale Section */}
        <section className="py-20 md:py-32 bg-background border-t border-border/50">
          <div className="container mx-auto px-4 max-w-7xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-16 md:mb-20"
            >
              <div className="flex items-center justify-center gap-4 mb-6">
                <div className="h-px w-12 md:w-24 bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
                <Flame className="h-6 w-6 md:h-8 md:w-8 text-destructive" />
                <span className="text-xs md:text-sm font-black uppercase tracking-[0.15em] text-destructive">
                  Real Savings
                </span>
                <Flame className="h-6 w-6 md:h-8 md:w-8 text-destructive" />
                <div className="h-px w-12 md:w-24 bg-gradient-to-l from-transparent via-primary/50 to-transparent" />
              </div>

              <h2 className="font-display text-5xl md:text-6xl lg:text-7xl font-black mb-4 leading-tight">
                ON SALE <span className="text-gradient">NOW</span>
              </h2>
              <p className="text-base md:text-lg max-w-2xl mx-auto text-muted-foreground font-light">
                Discover our most coveted pieces with exceptional discounts. Limited
                quantities available.
              </p>
            </motion.div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 md:gap-6">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="space-y-3">
                    <div className="aspect-[3/4] w-full rounded-2xl bg-card/60 animate-shimmer relative overflow-hidden" />
                    <div className="h-4 w-3/4 rounded-lg bg-card/60 animate-shimmer" />
                    <div className="h-4 w-1/2 rounded-lg bg-card/60 animate-shimmer" />
                  </div>
                ))}
              </div>
            ) : saleProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 md:gap-6 auto-rows-max">
                {saleProducts.map((product: any, index: number) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.08 }}
                    className="h-full"
                  >
                    <DbProductCard
                      id={product.id}
                      name={product.name}
                      price={product.sale_price || product.price}
                      originalPrice={
                        product.sale_price ? product.price : undefined
                      }
                      imageUrl={product.image_url}
                      category={product.category}
                      stock={product.stock}
                      onAddToCart={() => handleAddToCart(product.id)}
                    />
                  </motion.div>
                ))}
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                className="text-center py-24 md:py-32"
              >
                <ShoppingBag className="h-16 w-16 md:h-20 md:w-20 mx-auto mb-6 text-muted-foreground/40" />
                <p className="text-xl md:text-2xl mb-3 font-display font-bold text-foreground">
                  No Sale Products Available
                </p>
                <p className="text-base mb-10 text-muted-foreground max-w-md mx-auto">
                  Check back soon for exclusive deals and limited-time offers.
                </p>
                <Button
                  asChild
                  className="font-semibold px-8 py-6 h-12 bg-primary text-primary-foreground rounded-xl shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 transition-all"
                >
                  <Link to="/products">Browse All Products</Link>
                </Button>
              </motion.div>
            )}
          </div>
        </section>

        {/* Featured Products Section - Premium Slider */}
        {featuredProducts.length > 0 && (
          <section className="relative py-24 md:py-36 overflow-hidden bg-card/20 border-t border-border/50">
            {/* Sophisticated background animation */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <motion.div
                animate={{
                  scale: [1, 1.3, 1],
                  opacity: [0.08, 0.12, 0.08],
                  x: [0, 80, 0],
                  y: [0, -50, 0],
                }}
                transition={{
                  duration: 12,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute -top-40 -left-40 w-96 h-96 rounded-full blur-3xl bg-primary/30"
              />
              <motion.div
                animate={{
                  scale: [1, 1.2, 1],
                  opacity: [0.05, 0.1, 0.05],
                  x: [0, -60, 0],
                  y: [0, 80, 0],
                }}
                transition={{
                  duration: 14,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 1,
                }}
                className="absolute -bottom-60 -right-60 w-[500px] h-[500px] rounded-full blur-3xl bg-destructive/20"
              />
            </div>

            <div className="container mx-auto px-4 max-w-7xl relative z-10">
              {/* Header */}
              <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6 md:gap-8">
                <motion.div
                  initial={{ opacity: 0, x: -30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  className="space-y-4 flex-1"
                >
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-[0.15em] bg-primary/10 border border-primary/30 text-primary w-fit">
                    <Sparkles className="h-4 w-4" />
                    Curated Selection
                  </div>
                  <h2 className="font-display text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-tight">
                    FEATURED <span className="text-gradient">ITEMS</span>
                  </h2>
                  <p className="text-base md:text-lg max-w-xl text-muted-foreground font-light leading-relaxed">
                    Discover our most coveted pieces, hand-picked for
                    exceptional quality and timeless style.
                  </p>
                </motion.div>

                {/* Navigation buttons */}
                <div className="flex gap-3 flex-shrink-0">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => scroll("left")}
                    className="rounded-full w-12 h-12 md:w-14 md:h-14 border border-border/50 bg-background/60 backdrop-blur-xl text-primary hover:border-primary/50 hover:bg-primary/10 transition-all duration-300 hover:-translate-y-1 active:scale-95"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => scroll("right")}
                    className="rounded-full w-12 h-12 md:w-14 md:h-14 border border-border/50 bg-background/60 backdrop-blur-xl text-primary hover:border-primary/50 hover:bg-primary/10 transition-all duration-300 hover:-translate-y-1 active:scale-95"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </Button>
                </div>
              </div>

              {/* Featured products carousel with gradient fade masks */}
              <div className="relative">
                <div className="absolute left-0 top-0 bottom-0 w-12 md:w-20 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none rounded-l-2xl" />
                <div className="absolute right-0 top-0 bottom-0 w-12 md:w-20 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none rounded-r-2xl" />

                <div
                  ref={scrollRef}
                  className="flex gap-4 md:gap-5 overflow-x-auto pb-4 md:pb-6 snap-x snap-mandatory scrollbar-hide"
                >
                  {featuredProducts.map((product: any, index: number) => (
                    <motion.div
                      key={product.id}
                      initial={{ opacity: 0, y: 30 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: index * 0.08 }}
                      className="min-w-[200px] sm:min-w-[260px] md:min-w-[280px] lg:min-w-[300px] snap-start flex-shrink-0 group"
                    >
                      <div className="relative rounded-2xl md:rounded-3xl overflow-hidden border border-border/40 bg-card/40 backdrop-blur-md transition-all duration-500 hover:border-primary/40 hover:shadow-2xl hover:shadow-primary/15 hover:-translate-y-2 h-full flex flex-col">
                        {/* Product image container */}
                        <div className="p-3 md:p-4 flex-1 flex flex-col">
                          <div className="relative aspect-[3/4] rounded-xl md:rounded-2xl overflow-hidden mb-3 md:mb-4 bg-gradient-to-br from-slate-800 via-slate-900 to-black ring-1 ring-white/5 flex-1">
                            {/* Badge */}
                            <div className="absolute top-2 left-2 md:top-3 md:left-3 z-20">
                              {product.sale_price ? (
                                <Badge className="shadow-lg font-bold text-xs px-2 py-1 md:px-3 md:py-1.5 bg-destructive text-destructive-foreground backdrop-blur-sm">
                                  <TrendingDown className="h-3 w-3 mr-1" />
                                  {calculateDiscount(
                                    product.price,
                                    product.sale_price,
                                  )}
                                  %
                                </Badge>
                              ) : (
                                <Badge className="shadow-lg font-bold text-xs px-2 py-1 md:px-3 md:py-1.5 bg-primary text-primary-foreground backdrop-blur-sm">
                                  <Sparkles className="h-3 w-3 mr-1" />
                                  RARE
                                </Badge>
                              )}
                            </div>

                            {/* Image */}
                            <img
                              src={product.image_url || "/placeholder.svg"}
                              alt={product.name}
                              className="w-full h-full object-cover transition-all duration-700 group-hover:scale-110 group-hover:brightness-110"
                              loading="lazy"
                            />

                            {/* Dark overlay on hover */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-500 flex items-end p-3 md:p-4">
                              <Button
                                onClick={() => handleAddToCart(product.id)}
                                className="w-full font-semibold text-xs md:text-sm py-2 md:py-3 bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-xl hover:shadow-primary/50 transition-all rounded-lg md:rounded-xl shadow-lg"
                              >
                                <ShoppingBag className="h-3.5 w-3.5 md:h-4 md:w-4 mr-1.5 md:mr-2" />
                                Add to Cart
                              </Button>
                            </div>

                            {/* Subtle shine effect on hover */}
                            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
                          </div>

                          {/* Product info */}
                          <div className="space-y-2 md:space-y-3 px-0.5">
                            {/* Product name */}
                            <h3 className="font-semibold text-sm md:text-base leading-snug line-clamp-2 transition-all duration-300 group-hover:text-primary text-foreground">
                              {product.name}
                            </h3>

                            {/* Pricing */}
                            <div className="flex items-baseline gap-2 pt-1 md:pt-2 border-t border-border/30">
                              <span className="text-lg md:text-2xl font-display font-black text-primary">
                                $
                                {(product.sale_price || product.price).toFixed(
                                  2,
                                )}
                              </span>
                              {product.sale_price && (
                                <span className="text-xs md:text-sm font-medium line-through text-muted-foreground/70">
                                  ${product.price.toFixed(2)}
                                </span>
                              )}
                            </div>

                            {/* Category and stock */}
                            <div className="flex items-center justify-between pt-1 md:pt-2 border-t border-border/30 text-[10px] md:text-[11px]">
                              <span className="uppercase tracking-wider font-semibold text-muted-foreground">
                                {product.category}
                              </span>
                              <span
                                className={`font-bold uppercase tracking-wider ${
                                  product.stock <= 5
                                    ? "text-destructive"
                                    : product.stock <= 15
                                      ? "text-amber-400"
                                      : "text-emerald-400"
                                }`}
                              >
                                {product.stock <= 5
                                  ? `${product.stock} left`
                                  : product.stock <= 15
                                    ? "Low"
                                    : "In"}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* CTA Section - Premium Newsletter Signup */}
        <section className="py-28 md:py-36 bg-background border-t border-border/50">
          <div className="container mx-auto px-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="relative rounded-3xl p-8 md:p-20 overflow-hidden border border-primary/30 bg-gradient-to-br from-primary/10 via-background to-destructive/5"
            >
              {/* Background decoration */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <motion.div
                  animate={{ opacity: [0.1, 0.2, 0.1] }}
                  transition={{ duration: 4, repeat: Infinity }}
                  className="absolute -top-40 -right-40 w-80 h-80 rounded-full blur-3xl bg-primary/30"
                />
                <motion.div
                  animate={{ opacity: [0.05, 0.1, 0.05] }}
                  transition={{ duration: 5, repeat: Infinity, delay: 1 }}
                  className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full blur-3xl bg-destructive/20"
                />
              </div>

              <div className="relative z-10 max-w-2xl mx-auto text-center">
                <h3 className="font-display text-4xl md:text-6xl font-black mb-4">
                  Don't Miss Our{" "}
                  <span className="text-gradient">Exclusive Deals</span>
                </h3>
                <p className="text-base md:text-lg mb-10 text-muted-foreground">
                  Subscribe to get notified about our latest sales, exclusive
                  offers, and premium new arrivals. Be the first to know about
                  limited-time discounts.
                </p>

                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <input
                    type="email"
                    placeholder="Enter your email address"
                    className="flex-1 px-6 py-4 rounded-xl text-base font-medium transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary bg-card/60 backdrop-blur-sm border border-border/50 text-foreground placeholder:text-muted-foreground h-14"
                  />
                  <button className="px-10 py-4 rounded-xl font-semibold text-base bg-primary text-primary-foreground transition-all duration-300 hover:shadow-lg hover:shadow-primary/40 hover:-translate-y-0.5 h-14">
                    Subscribe
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
