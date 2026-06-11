import { useState, useEffect, useRef } from "react";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { supabase } from "@/shared/lib/supabase/client";
import { ProductCard } from "@/entities/product/ui/ProductCard";
import { useCart } from "@/features/cart/hooks/useCart";
import { Skeleton } from "@/shared/ui/skeleton";
import { Badge } from "@/shared/ui/badge";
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

import { Button } from "@/shared/ui/button";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { SEOHead, generateWebPageSchema } from "@/shared/ui/SEOHead";
import { formatCurrency } from "@/shared/lib/utils";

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
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);
  const { addToCart } = useCart();
  const [saleEndDate, setSaleEndDate] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [saleEnded, setSaleEnded] = useState(false);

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
  }, []);

  useEffect(() => {
    if (!saleEndDate) return;

    const timer = setInterval(() => {
      const endDate = new Date(saleEndDate);
      const now = new Date();
      const diff = endDate.getTime() - now.getTime();

      if (diff <= 0) {
        setSaleEnded(true);
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        clearInterval(timer);
        return;
      }

      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((diff % (1000 * 60)) / 1000),
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [saleEndDate]);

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
          setSaleEndDate(firstSaleEnd);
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

  const handleNewsletterSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();
    if (!newsletterEmail) return;
    setNewsletterSubmitting(true);
    try {
      const { error } = await supabase
        .from("newsletter_subscribers")
        .insert({ email: newsletterEmail });
      if (error) {
        if (error.code === "23505") {
          toast.success("You're already subscribed!");
        } else {
          throw error;
        }
      } else {
        toast.success("Subscribed successfully!");
      }
      setNewsletterEmail("");
    } catch (err) {
      toast.error("Failed to subscribe. Please try again.");
    } finally {
      setNewsletterSubmitting(false);
    }
  };

  const TimeBlock = ({ value, label }: { value: number; label: string }) => (
    <div className="flex flex-col items-center gap-1.5 sm:gap-2">
      <motion.div
        key={value}
        initial={{ scale: 1.15, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="w-14 h-16 sm:w-16 sm:h-20 md:w-20 md:h-24 relative"
      >
        {/* Outer glow ring */}
        <div className="absolute inset-0 rounded-xl sm:rounded-2xl bg-primary/15 blur-md" />
        {/* Inner card */}
        <div className="relative w-full h-full bg-card/70 backdrop-blur-xl border border-primary/20 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-lg shadow-black/30">
          {/* Top shine */}
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent rounded-t-xl sm:rounded-t-2xl" />
          <span className="text-2xl sm:text-3xl md:text-4xl font-display font-black tabular-nums text-primary leading-none">
            {value.toString().padStart(2, "0")}
          </span>
        </div>
      </motion.div>
      <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground/80">
        {label}
      </span>
    </div>
  );

  const TimeSeparator = () => (
    <span className="text-xl sm:text-2xl font-light text-primary/30 -mt-5 sm:-mt-6 select-none">
      :
    </span>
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

      <main className="bg-background text-foreground overflow-x-hidden">
        {/* ─── Hero Banner ─── */}
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-background to-black min-h-[520px] sm:min-h-[600px] flex items-center py-20 md:py-32">
          {/* Grain texture overlay */}
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.025] pointer-events-none"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
            }}
          />

          {/* Ambient glow orbs */}
          <div
            aria-hidden="true"
            className="absolute top-16 left-12 w-56 h-56 sm:w-72 sm:h-72 bg-primary/20 rounded-full blur-3xl animate-float-slow pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute bottom-16 right-8 w-72 h-72 sm:w-96 sm:h-96 bg-destructive/12 rounded-full blur-3xl animate-float pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute top-1/2 left-1/3 w-48 h-48 sm:w-64 sm:h-64 bg-primary/8 rounded-full blur-3xl animate-float-slow pointer-events-none"
          />

          {/* Decorative corner icons */}
          <div
            aria-hidden="true"
            className="absolute top-6 left-6 sm:top-8 sm:left-8 opacity-[0.07] pointer-events-none"
          >
            <Percent className="h-16 w-16 sm:h-24 sm:w-24 text-foreground animate-pulse" />
          </div>
          <div
            aria-hidden="true"
            className="absolute bottom-6 right-6 sm:bottom-8 sm:right-8 opacity-[0.07] pointer-events-none"
          >
            <Gift className="h-20 w-20 sm:h-28 sm:w-28 text-foreground animate-bounce" />
          </div>

          <div className="container mx-auto px-4 sm:px-6 relative z-10 w-full">
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: "easeOut" }}
              className="text-center"
            >
              {/* "Limited Time" pill */}
              <div className="flex items-center justify-center gap-3 mb-7 sm:mb-8">
                <div className="relative inline-flex">
                  <div className="absolute inset-0 bg-primary/20 rounded-full blur-lg animate-pulse" />
                  <div className="relative flex items-center gap-2.5 px-5 py-2 bg-primary/10 border border-primary/25 rounded-full">
                    <motion.div
                      animate={{ scale: [1, 1.15, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      <Zap className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                    </motion.div>
                    <span className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-primary">
                      Limited Time Only
                    </span>
                    <motion.div
                      animate={{ scale: [1, 1.15, 1] }}
                      transition={{ duration: 2, repeat: Infinity, delay: 0.3 }}
                    >
                      <Zap className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                    </motion.div>
                  </div>
                </div>
              </div>

              {/* Headline */}
              <h1 className="font-display text-[clamp(3.5rem,12vw,9rem)] font-black tracking-tight leading-[0.88] mb-5 sm:mb-6">
                MEGA <span className="text-gradient">SALE</span>
              </h1>

              <p className="text-base sm:text-lg md:text-xl mb-12 sm:mb-14 max-w-xl sm:max-w-2xl mx-auto font-light tracking-wide text-muted-foreground leading-relaxed">
                Exceptional savings on luxury fashion.{" "}
                <span className="text-foreground/70">
                  Real discounts. Real style. Real value.
                </span>
              </p>

              {/* Countdown Timer */}
              {saleEndDate && !saleEnded && (
                <div className="flex items-center justify-center gap-2 sm:gap-3 md:gap-4 flex-wrap">
                  {timeLeft.days > 0 && (
                    <>
                      <TimeBlock value={timeLeft.days} label="Days" />
                      <TimeSeparator />
                    </>
                  )}
                  <TimeBlock value={timeLeft.hours} label="Hours" />
                  <TimeSeparator />
                  <TimeBlock value={timeLeft.minutes} label="Mins" />
                  <TimeSeparator />
                  <TimeBlock value={timeLeft.seconds} label="Secs" />
                </div>
              )}
              {saleEnded && (
                <p className="text-lg font-semibold text-muted-foreground">
                  Sale ended
                </p>
              )}
            </motion.div>
          </div>
        </section>

        {/* ─── Marquee Strip ─── */}
        <div
          className="overflow-hidden bg-primary/[0.06] border-y border-border/40 py-3"
          aria-hidden="true"
        >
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
                  className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.3em] text-primary/50 mx-6 sm:mx-8"
                >
                  {text}
                </span>
              ))}
          </motion.div>
        </div>

        {/* ─── Stats Bar ─── */}
        <div className="bg-card/30 border-b border-border/40 backdrop-blur-sm">
          <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8">
            <div className="grid grid-cols-3 divide-x divide-border/40 max-w-2xl mx-auto">
              {[
                { value: "36%", label: "Max Savings", icon: Percent },
                { value: "FREE", label: "Worldwide Shipping", icon: Truck },
                { value: "LTD", label: "Limited Stock", icon: Flame },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                  className="text-center px-3 sm:px-6 space-y-1"
                >
                  <div className="text-2xl sm:text-3xl font-display font-black text-gradient leading-none">
                    {stat.value}
                  </div>
                  <div className="text-[9px] sm:text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-semibold leading-tight">
                    {stat.label}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* ─── Active Promo Codes ─── */}
        {activeDiscounts.length > 0 && (
          <section
            className="relative py-16 sm:py-20 md:py-28 bg-background"
            aria-label="Active promo codes"
          >
            <div className="container mx-auto px-4 sm:px-6">
              {/* Section header */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="text-center mb-10 sm:mb-14"
              >
                <div className="inline-flex items-center gap-3 mb-5">
                  <div className="h-px w-8 sm:w-16 bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
                  <Sparkles className="h-5 w-5 text-primary" />
                  <span className="text-[10px] sm:text-xs font-black uppercase tracking-[0.28em] text-primary">
                    Active Promo Codes
                  </span>
                  <Sparkles className="h-5 w-5 text-primary" />
                  <div className="h-px w-8 sm:w-16 bg-gradient-to-l from-transparent via-primary/50 to-transparent" />
                </div>
                <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-black mb-3 leading-tight">
                  Exclusive <span className="text-gradient">Savings</span>
                </h2>
                <p className="text-sm sm:text-base max-w-md sm:max-w-xl mx-auto text-muted-foreground leading-relaxed">
                  Copy a code and unlock extra savings at checkout
                </p>
              </motion.div>

              {/* Discount cards grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 md:gap-6 max-w-5xl mx-auto">
                {activeDiscounts.map((discount: any, index: number) => (
                  <motion.div
                    key={discount.id}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.08 }}
                    whileHover={{ y: -5, transition: { duration: 0.25 } }}
                    className="group relative"
                  >
                    {/* Hover glow */}
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-orange-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

                    <button
                      type="button"
                      className="relative w-full text-left rounded-2xl p-5 sm:p-6 cursor-pointer transition-all duration-300 border-2 border-dashed border-border/60 hover:border-primary/50 bg-card/50 backdrop-blur-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                      onClick={() => handleCopyCode(discount.code)}
                      aria-label={`Copy promo code ${discount.code}`}
                    >
                      <div className="space-y-4">
                        {/* Code row */}
                        <div className="flex items-center gap-3">
                          <div className="shrink-0 p-2.5 rounded-xl bg-primary/10 border border-primary/15">
                            <Tag className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                          </div>
                          <code className="font-mono font-black text-xl sm:text-2xl tracking-[0.12em] text-primary leading-none">
                            {discount.code}
                          </code>
                        </div>

                        {/* Discount value */}
                        <div className="border-t border-b border-border/40 py-3.5 sm:py-4">
                          <span className="text-4xl sm:text-5xl font-display font-black text-gradient leading-none">
                            {discount.discount_type === "percentage"
                              ? `${discount.discount_value}%`
                              : `$${discount.discount_value}`}
                          </span>
                          <span className="ml-2 text-xs sm:text-sm font-bold text-muted-foreground uppercase tracking-wider">
                            OFF
                          </span>
                        </div>

                        {/* Description */}
                        {discount.description && (
                          <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground line-clamp-2">
                            {discount.description}
                          </p>
                        )}

                        {/* Footer */}
                        <div className="flex items-center justify-between pt-1">
                          <div className="flex gap-2 flex-wrap">
                            {discount.applies_to === "specific" && (
                              <Badge className="text-[10px] sm:text-xs px-2 py-0.5 font-semibold bg-card border border-primary/25 text-primary">
                                Select Items
                              </Badge>
                            )}
                            {discount.minimum_purchase != null &&
                              discount.minimum_purchase > 0 && (
                                <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground self-center">
                                  Min.{" "}
                                  {formatCurrency(discount.minimum_purchase)}
                                </span>
                              )}
                          </div>

                          <motion.span
                            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-primary shrink-0"
                            animate={
                              copiedCode === discount.code
                                ? { scale: [1, 1.2, 1] }
                                : {}
                            }
                            transition={{ duration: 0.3 }}
                          >
                            {copiedCode === discount.code ? (
                              <>
                                <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                Copied!
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                Copy
                              </>
                            )}
                          </motion.span>
                        </div>
                      </div>
                    </button>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ─── On Sale Products ─── */}
        <section
          className="py-16 sm:py-20 md:py-32 bg-background border-t border-border/40"
          aria-label="Products on sale"
        >
          <div className="container mx-auto px-4 sm:px-6 max-w-7xl">
            {/* Section header */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12 sm:mb-16 md:mb-20"
            >
              <div className="inline-flex items-center gap-3 mb-5 sm:mb-6">
                <div className="h-px w-8 sm:w-20 bg-gradient-to-r from-transparent via-destructive/50 to-transparent" />
                <Flame className="h-5 w-5 sm:h-6 sm:w-6 text-destructive" />
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-[0.18em] text-destructive">
                  Real Savings
                </span>
                <Flame className="h-5 w-5 sm:h-6 sm:w-6 text-destructive" />
                <div className="h-px w-8 sm:w-20 bg-gradient-to-l from-transparent via-destructive/50 to-transparent" />
              </div>

              <h2 className="font-display text-[clamp(2.8rem,8vw,6.5rem)] font-black mb-3 sm:mb-4 leading-[0.92] tracking-tight">
                ON SALE <span className="text-gradient">NOW</span>
              </h2>
              <p className="text-sm sm:text-base md:text-lg max-w-xl sm:max-w-2xl mx-auto text-muted-foreground font-light leading-relaxed">
                Discover our most coveted pieces with exceptional discounts.{" "}
                <span className="text-foreground/60">
                  Limited quantities available.
                </span>
              </p>
            </motion.div>

            {/* Product grid */}
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-5 lg:gap-6">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="space-y-3">
                    <div className="aspect-[3/4] w-full rounded-2xl bg-card/60 animate-shimmer relative overflow-hidden" />
                    <div className="h-3.5 w-3/4 rounded-lg bg-card/60 animate-shimmer" />
                    <div className="h-3.5 w-1/2 rounded-lg bg-card/60 animate-shimmer" />
                  </div>
                ))}
              </div>
            ) : saleProducts.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 md:gap-5 lg:gap-6 auto-rows-max">
                {saleProducts.map((product: any, index: number) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: Math.min(index * 0.06, 0.4) }}
                    className="h-full"
                  >
                    <ProductCard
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
                initial={{ opacity: 0, scale: 0.96 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                className="text-center py-20 sm:py-28 md:py-36"
              >
                <div className="inline-flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-muted/40 mb-6 sm:mb-8">
                  <ShoppingBag className="h-9 w-9 sm:h-11 sm:w-11 text-muted-foreground/50" />
                </div>
                <p className="text-xl sm:text-2xl mb-2 sm:mb-3 font-display font-bold text-foreground">
                  No Sale Products Available
                </p>
                <p className="text-sm sm:text-base mb-8 sm:mb-10 text-muted-foreground max-w-xs sm:max-w-md mx-auto leading-relaxed">
                  Check back soon for exclusive deals and limited-time offers.
                </p>
                <Button
                  asChild
                  className="font-semibold px-8 h-12 bg-primary text-primary-foreground rounded-xl shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 transition-all duration-200 focus-visible:ring-2 focus-visible:ring-primary/50"
                >
                  <Link to="/products">Browse All Products</Link>
                </Button>
              </motion.div>
            )}
          </div>
        </section>

        {/* ─── Featured Products Carousel ─── */}
        {featuredProducts.length > 0 && (
          <section
            className="relative py-20 sm:py-24 md:py-36 overflow-hidden bg-card/15 border-t border-border/40"
            aria-label="Featured items"
          >
            {/* Ambient background animation */}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none overflow-hidden"
            >
              <motion.div
                animate={{
                  scale: [1, 1.3, 1],
                  opacity: [0.07, 0.12, 0.07],
                  x: [0, 80, 0],
                  y: [0, -50, 0],
                }}
                transition={{
                  duration: 12,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="absolute -top-40 -left-40 w-80 h-80 sm:w-96 sm:h-96 rounded-full blur-3xl bg-primary/25"
              />
              <motion.div
                animate={{
                  scale: [1, 1.2, 1],
                  opacity: [0.04, 0.09, 0.04],
                  x: [0, -60, 0],
                  y: [0, 80, 0],
                }}
                transition={{
                  duration: 14,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 1,
                }}
                className="absolute -bottom-60 -right-60 w-[400px] h-[400px] sm:w-[500px] sm:h-[500px] rounded-full blur-3xl bg-destructive/15"
              />
            </div>

            <div className="container mx-auto px-4 sm:px-6 max-w-7xl relative z-10">
              {/* Section header + nav buttons */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 sm:mb-14 md:mb-16 gap-5 sm:gap-6">
                <motion.div
                  initial={{ opacity: 0, x: -24 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  className="space-y-3 sm:space-y-4 flex-1 min-w-0"
                >
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-[0.15em] bg-primary/10 border border-primary/25 text-primary">
                    <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                    Curated Selection
                  </div>
                  <h2 className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-[0.92]">
                    FEATURED <span className="text-gradient">ITEMS</span>
                  </h2>
                  <p className="text-sm sm:text-base md:text-lg max-w-lg text-muted-foreground font-light leading-relaxed">
                    Hand-picked pieces for exceptional quality and timeless
                    style.
                  </p>
                </motion.div>

                {/* Scroll nav buttons */}
                <div className="flex gap-2.5 sm:gap-3 shrink-0">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => scroll("left")}
                    aria-label="Scroll left"
                    className="rounded-full w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 border border-border/50 bg-background/60 backdrop-blur-xl text-primary hover:border-primary/50 hover:bg-primary/10 transition-all duration-200 hover:-translate-y-0.5 active:scale-95 focus-visible:ring-2 focus-visible:ring-primary/50"
                  >
                    <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => scroll("right")}
                    aria-label="Scroll right"
                    className="rounded-full w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 border border-border/50 bg-background/60 backdrop-blur-xl text-primary hover:border-primary/50 hover:bg-primary/10 transition-all duration-200 hover:-translate-y-0.5 active:scale-95 focus-visible:ring-2 focus-visible:ring-primary/50"
                  >
                    <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
                  </Button>
                </div>
              </div>

              {/* Carousel */}
              <div className="relative">
                {/* Edge fade masks */}
                <div
                  aria-hidden="true"
                  className="absolute left-0 top-0 bottom-0 w-8 sm:w-14 md:w-20 bg-gradient-to-r from-background/80 to-transparent z-10 pointer-events-none"
                />
                <div
                  aria-hidden="true"
                  className="absolute right-0 top-0 bottom-0 w-8 sm:w-14 md:w-20 bg-gradient-to-l from-background/80 to-transparent z-10 pointer-events-none"
                />

                <div
                  ref={scrollRef}
                  className="flex gap-3 sm:gap-4 md:gap-5 overflow-x-auto pb-3 sm:pb-4 md:pb-6 snap-x snap-mandatory scrollbar-hide -mx-1 px-1"
                  role="list"
                  aria-label="Featured products"
                >
                  {featuredProducts.map((product: any, index: number) => (
                    <motion.div
                      key={product.id}
                      initial={{ opacity: 0, y: 24 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: Math.min(index * 0.07, 0.35) }}
                      className="min-w-[170px] xs:min-w-[200px] sm:min-w-[260px] md:min-w-[280px] lg:min-w-[300px] snap-start shrink-0 group"
                      role="listitem"
                    >
                      <div className="relative rounded-2xl md:rounded-3xl overflow-hidden border border-border/30 bg-card/40 backdrop-blur-md transition-all duration-400 hover:border-primary/35 hover:shadow-2xl hover:shadow-primary/10 hover:-translate-y-1.5 h-full flex flex-col">
                        <div className="p-2.5 sm:p-3 md:p-4 flex-1 flex flex-col">
                          {/* Image container */}
                          <div className="relative aspect-[3/4] rounded-xl md:rounded-2xl overflow-hidden mb-2.5 sm:mb-3 md:mb-4 bg-gradient-to-br from-slate-800 via-slate-900 to-black ring-1 ring-white/5 flex-1">
                            {/* Discount / Featured badge */}
                            <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-20">
                              {product.sale_price ? (
                                <Badge className="shadow-md font-bold text-[10px] sm:text-xs px-2 py-1 sm:px-3 sm:py-1.5 bg-destructive text-destructive-foreground backdrop-blur-sm">
                                  <TrendingDown className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-1" />
                                  {calculateDiscount(
                                    product.price,
                                    product.sale_price,
                                  )}
                                  %
                                </Badge>
                              ) : (
                                <Badge className="shadow-md font-bold text-[10px] sm:text-xs px-2 py-1 sm:px-3 sm:py-1.5 bg-primary text-primary-foreground backdrop-blur-sm">
                                  <Sparkles className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-1" />
                                  RARE
                                </Badge>
                              )}
                            </div>

                            {/* Product image */}
                            <img
                              src={product.image_url || "/placeholder.svg"}
                              alt={product.name}
                              className="w-full h-full object-cover transition-all duration-600 group-hover:scale-108 group-hover:brightness-110"
                              loading="lazy"
                            />

                            {/* Hover overlay with CTA */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-400 flex items-end p-2.5 sm:p-3 md:p-4">
                              <Button
                                onClick={() => handleAddToCart(product.id)}
                                className="w-full font-semibold text-[11px] sm:text-xs md:text-sm py-2 md:py-3 bg-primary text-primary-foreground hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/40 transition-all rounded-lg md:rounded-xl shadow-md focus-visible:ring-2 focus-visible:ring-primary/50"
                              >
                                <ShoppingBag className="h-3 w-3 sm:h-3.5 sm:w-3.5 md:h-4 md:w-4 mr-1 sm:mr-1.5 md:mr-2" />
                                Add to Cart
                              </Button>
                            </div>

                            {/* Subtle shine */}
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/4 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-600 pointer-events-none"
                            />
                          </div>

                          {/* Product info */}
                          <div className="space-y-1.5 sm:space-y-2 md:space-y-2.5 px-0.5">
                            <h3 className="font-semibold text-xs sm:text-sm md:text-base leading-snug line-clamp-2 transition-colors duration-250 group-hover:text-primary text-foreground">
                              {product.name}
                            </h3>

                            {/* Price */}
                            <div className="flex items-baseline gap-1.5 sm:gap-2 pt-1.5 sm:pt-2 border-t border-border/25">
                              <span className="text-base sm:text-xl md:text-2xl font-display font-black text-primary leading-none">
                                $
                                {(product.sale_price || product.price).toFixed(
                                  2,
                                )}
                              </span>
                              {product.sale_price && (
                                <span className="text-[10px] sm:text-xs md:text-sm font-medium line-through text-muted-foreground/60">
                                  ${product.price.toFixed(2)}
                                </span>
                              )}
                            </div>

                            {/* Category + stock */}
                            <div className="flex items-center justify-between pt-1.5 sm:pt-2 border-t border-border/25 text-[9px] sm:text-[10px] md:text-[11px]">
                              <span className="uppercase tracking-wider font-semibold text-muted-foreground truncate mr-2">
                                {product.category}
                              </span>
                              <span
                                className={`font-bold uppercase tracking-wider shrink-0 ${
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
                                    : "In stock"}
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

        {/* ─── Newsletter CTA ─── */}
        <section
          className="py-20 sm:py-24 md:py-36 bg-background border-t border-border/40"
          aria-label="Newsletter signup"
        >
          <div className="container mx-auto px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="relative rounded-2xl sm:rounded-3xl p-6 sm:p-10 md:p-20 overflow-hidden border border-primary/25 bg-gradient-to-br from-primary/8 via-background to-destructive/[0.04]"
            >
              {/* Decorative blobs */}
              <div
                aria-hidden="true"
                className="absolute inset-0 overflow-hidden pointer-events-none"
              >
                <motion.div
                  animate={{ opacity: [0.08, 0.18, 0.08] }}
                  transition={{ duration: 4, repeat: Infinity }}
                  className="absolute -top-32 -right-32 sm:-top-40 sm:-right-40 w-56 h-56 sm:w-80 sm:h-80 rounded-full blur-3xl bg-primary/30"
                />
                <motion.div
                  animate={{ opacity: [0.04, 0.1, 0.04] }}
                  transition={{ duration: 5, repeat: Infinity, delay: 1 }}
                  className="absolute -bottom-32 -left-32 sm:-bottom-40 sm:-left-40 w-64 h-64 sm:w-96 sm:h-96 rounded-full blur-3xl bg-destructive/20"
                />
              </div>

              <div className="relative z-10 max-w-xl sm:max-w-2xl mx-auto text-center">
                <h3 className="font-display text-3xl sm:text-4xl md:text-6xl font-black mb-3 sm:mb-4 leading-tight">
                  Don't Miss Our{" "}
                  <span className="text-gradient">Exclusive Deals</span>
                </h3>
                <p className="text-sm sm:text-base md:text-lg mb-7 sm:mb-10 text-muted-foreground leading-relaxed max-w-md mx-auto">
                  Subscribe to get notified about our latest sales, exclusive
                  offers, and premium new arrivals. Be the first to know about
                  limited-time discounts.
                </p>

                {/* Email form */}
                <form
                  onSubmit={handleNewsletterSubmit}
                  className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center"
                >
                  <input
                    type="email"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Enter your email address"
                    aria-label="Email address for newsletter"
                    className="flex-1 min-w-0 px-5 sm:px-6 py-3.5 sm:py-4 rounded-xl text-sm sm:text-base font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary bg-card/60 backdrop-blur-sm border border-border/50 text-foreground placeholder:text-muted-foreground h-12 sm:h-14"
                    required
                  />
                  <button
                    type="submit"
                    disabled={newsletterSubmitting}
                    className="shrink-0 px-7 sm:px-10 rounded-xl font-semibold text-sm sm:text-base bg-primary text-primary-foreground transition-all duration-200 hover:shadow-lg hover:shadow-primary/35 hover:-translate-y-0.5 h-12 sm:h-14 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 active:scale-[0.98] disabled:opacity-50"
                  >
                    {newsletterSubmitting ? "Subscribing..." : "Subscribe"}
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
