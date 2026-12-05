"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Button } from "@/shared/ui/button";
import { ArrowRight, Sparkles, Heart, Star } from "lucide-react";
import { toast } from "sonner";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { HomeTrustBadges } from "@/shared/ui/HomeTrustBadges";
import { NewsletterPopup } from "@/shared/ui/NewsletterPopup";
import { AdvertisementPopup } from "@/shared/ui/AdvertisementPopup";
import { OrganizationSchema } from "@/shared/ui/OrganizationSchema";
import { AccessibilityNav } from "@/app/components/AccessibilityNav";
import { supabase } from "@/shared/lib/supabase/client";
import { motion } from "framer-motion";
import { ProductRecommendations } from "@/features/products/components/ProductRecommendations";
import { BestDeals } from "@/entities/product/ui/BestDeals";
import { ProductGridSkeleton } from "@/entities/product/ui/ProductSkeleton";
import { ViewportLazy, SectionLoader } from "@/shared/ui/LazyLoad";
import { useQuery } from "@tanstack/react-query";
import { PromoBannerSlider } from "@/shared/ui/PromoBannerSlider";
import { useStoreSettings } from "@/app/providers/StoreSettingsContext";
import { SEOHead, generateLocalBusinessSchema } from "@/shared/ui/SEOHead";
import { useImagePreload } from "@/shared/hooks/useImagePreload";
import { ProductCard } from "@/entities/product/ui/ProductCard";

type DBProduct = {
  id: string;
  name: string;
  price: number;
  sale_price?: number | null;
  image_url: string | null;
  category: string;
  stock: number;
};

const Index = () => {
  const handleNewsletterSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();
    const form = e.currentTarget;
    const emailInput = form.elements.namedItem("email") as HTMLInputElement;
    const email = emailInput?.value;
    if (!email) return;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    try {
      const { error } = await supabase
        .from("newsletter_subscribers")
        .insert({ email });
      if (error) {
        if (error.code === "23505") {
          toast.success("You're already subscribed!");
        } else {
          throw error;
        }
      } else {
        toast.success("Welcome to the club!");
      }
      emailInput.value = "";
    } catch {
      toast.error("Failed to subscribe. Please try again.");
    }
  };

  const { data: featuredProducts = [], isLoading } = useQuery({
    queryKey: ["featured-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("is_featured", true)
        .order("created_at", { ascending: false })
        .limit(6);

      if (error) throw error;

      return (data || []).map((p) => ({
        ...p,
        price: Number(p.price),
      })) as DBProduct[];
    },
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  });

  const featuredImages = useMemo(() => {
    return featuredProducts
      .map((p) => p.image_url)
      .filter((url): url is string => !!url);
  }, [featuredProducts]);

  useImagePreload(featuredImages, { priority: "high" });

  const fadeUp = {
    hidden: { opacity: 0, y: 16 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
  };

  // Read the query string in an effect (not useSearchParams) so the home
  // page can be statically rendered on the server.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("unauthorized") === "true") {
      toast.error("You don't have permission to access that page");
      url.searchParams.delete("unauthorized");
      window.history.replaceState({}, "", url.pathname + url.search);
    }
  }, []);

  const { settings } = useStoreSettings();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEOHead
        title="Premium Fashion Store"
        description={
          settings.footer_description ||
          "Discover timeless pieces that define modern elegance. Shop premium fashion clothing, designer accessories, and new arrivals."
        }
        keywords="luxury fashion, premium clothing, designer accessories, men's fashion, women's fashion, new arrivals"
        canonicalUrl="/"
        structuredData={generateLocalBusinessSchema(settings)}
      />
      <OrganizationSchema />
      <AccessibilityNav />
      <Navigation />
      <PromoBannerSlider />
      <NewsletterPopup />
      <AdvertisementPopup />
      <main id="main-content" className="grow" role="main">
        {/* HERO — clean, impactful, mobile-optimized */}
        <section className="relative min-h-[70vh] sm:min-h-[80vh] md:min-h-[90vh] overflow-hidden">
          <div className="absolute inset-0">
            <img
              src={
                "https://res.cloudinary.com/dkhzfox3u/image/upload/v1785614598/k5cvr3eooteikf2wy2gr.jpg"
              }
              alt="Premium fashion collection"
              className="w-full h-full object-cover"
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
            <div className="absolute inset-0 bg-linear-to-r from-black/65 via-black/40 to-black/20" />
            <div className="absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-transparent" />
          </div>

          <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 min-h-[70vh] sm:min-h-[80vh] md:min-h-[90vh] flex items-end sm:items-center pb-16 sm:pb-0">
            <motion.div
              className="max-w-2xl"
              initial="hidden"
              animate="visible"
              variants={fadeUp}
            >
              <motion.div
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-md border border-white/20 mb-6"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-xs font-semibold text-white/90 tracking-wide">
                  New Season • 2025
                </span>
              </motion.div>

              <h1 className="mb-4 sm:mb-6 text-[2.5rem] leading-[1.1] sm:text-6xl md:text-7xl font-bold tracking-tight">
                <span className="block text-white/90">Redefine</span>
                <span className="block text-white">Your Warmth</span>
              </h1>

              <p className="text-base sm:text-lg text-white/80 mb-8 max-w-md font-light leading-relaxed">
                Wrap yourself in handcrafted elegance. Where comfort meets
                timeless style.
              </p>

              <div className="flex gap-3 w-full sm:w-auto">
                <Link href="/products" className="flex-1 sm:flex-initial">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto gradient-primary text-primary-foreground border-0 shadow-xl hover:shadow-2xl transition-all text-sm sm:text-base px-6 sm:px-8 h-12 sm:h-14 rounded-xl font-bold group"
                  >
                    Shop Now
                    <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                  </Button>
                </Link>
                <Link href="/new-arrivals" className="flex-1 sm:flex-initial">
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full sm:w-auto bg-white/10 backdrop-blur-md border border-white/30 text-white hover:bg-white/20 transition-all text-sm sm:text-base px-6 sm:px-8 h-12 sm:h-14 rounded-xl font-semibold"
                  >
                    New Arrivals
                  </Button>
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        <HomeTrustBadges />

        {/* CATEGORIES */}
        <section className="py-12 sm:py-20 md:py-24">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10 sm:mb-14">
              <motion.h2
                className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground tracking-tight"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
              >
                Shop by <span className="text-primary">Category</span>
              </motion.h2>
              <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-md mx-auto">
                Curated with love — because every piece tells a story.
              </p>
            </div>

            <div className="flex md:grid md:grid-cols-3 gap-4 sm:gap-5 md:gap-6 overflow-x-auto snap-x snap-mandatory pb-4 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0 scrollbar-hide">
              {[
                {
                  img: "https://res.cloudinary.com/dkhzfox3u/image/upload/v1785612930/d9j7hbucdjsz8v63tvvn.jpg",
                  title: "Men",
                  desc: "Bold & Refined",
                  link: "/products?category=men",
                },
                {
                  img: "https://res.cloudinary.com/dkhzfox3u/image/upload/v1785612930/smg4e6td7nex7ibpwf0h.jpg",
                  title: "Women",
                  desc: "Graceful & Flowing",
                  link: "/products?category=women",
                },
                {
                  img: "https://res.cloudinary.com/dkhzfox3u/image/upload/v1785612930/itsgsljsxlkeg3mfpnxe.jpg",
                  title: "Accessories",
                  desc: "Little Luxuries",
                  link: "/products?category=accessories",
                },
              ].map((cat, i) => (
                <motion.div
                  key={cat.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  viewport={{ once: true }}
                  className="shrink-0 w-[72vw] sm:w-[60vw] md:w-auto snap-center"
                >
                  <Link
                    href={cat.link}
                    className="block relative h-[55vh] sm:h-80 md:h-112 rounded-2xl overflow-hidden group"
                  >
                    <img
                      src={cat.img}
                      alt={`${cat.title} Collection`}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/20 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-6">
                      <h3 className="text-2xl sm:text-3xl font-bold text-white mb-1 tracking-tight">
                        {cat.title}
                      </h3>
                      <p className="text-sm text-white/70 mb-3">{cat.desc}</p>
                      <span className="inline-flex items-center gap-2 text-xs font-bold text-white/90 uppercase tracking-wider group-hover:gap-3 transition-all">
                        Explore <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* FEATURED PRODUCTS */}
        <section className="py-12 sm:py-20 md:py-24 bg-muted/20">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10 sm:mb-14">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-xs font-bold mb-4 tracking-wide uppercase">
                <Star className="w-3.5 h-3.5" fill="currentColor" />
                Curated for You
              </div>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground tracking-tight">
                Featured Collection
              </h2>
              <p className="mt-3 text-muted-foreground text-sm sm:text-base max-w-lg mx-auto">
                Hand-picked pieces that define modern elegance.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-5 md:gap-6">
              {isLoading ? (
                <ProductGridSkeleton count={6} />
              ) : featuredProducts.length > 0 ? (
                featuredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    id={product.id}
                    name={product.name}
                    price={Number(product.sale_price ?? product.price)}
                    originalPrice={
                      product.sale_price ? Number(product.price) : undefined
                    }
                    imageUrl={product.image_url}
                    category={product.category}
                    stock={product.stock}
                  />
                ))
              ) : (
                <p className="col-span-full text-center text-muted-foreground py-16 text-sm">
                  No featured items yet. Check back soon!
                </p>
              )}
            </div>

            <div className="text-center mt-10 sm:mt-14">
              <Link href="/products">
                <Button
                  size="lg"
                  className="gradient-primary text-primary-foreground shadow-lg hover:shadow-xl transition-all h-13 px-10 rounded-xl font-bold group text-sm"
                >
                  View All Products
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Discovery loop — deferred until near viewport */}
        <ViewportLazy fallback={<SectionLoader />} rootMargin="300px">
          <ProductRecommendations type="trending" limit={6} />
        </ViewportLazy>
        <ViewportLazy fallback={<SectionLoader />} rootMargin="300px">
          <ProductRecommendations type="new-arrivals" limit={6} />
        </ViewportLazy>
        <ViewportLazy fallback={<SectionLoader />} rootMargin="300px">
          <BestDeals limit={6} />
        </ViewportLazy>
        <ViewportLazy fallback={<SectionLoader />} rootMargin="300px">
          <ProductRecommendations
            type="trending"
            title="Recommended for You"
            limit={6}
          />
        </ViewportLazy>
        <ViewportLazy fallback={<SectionLoader />} rootMargin="200px">
          <ProductRecommendations type="recently-viewed" />
        </ViewportLazy>

        {/* NEWSLETTER */}
        <section className="py-12 sm:py-20 md:py-24">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              className="max-w-2xl mx-auto bg-card p-8 sm:p-12 rounded-3xl shadow-xl border border-border/30 text-center relative overflow-hidden"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              {/* Decorative gradient blobs */}
              <div className="absolute -top-20 -right-20 w-40 h-40 rounded-full bg-primary/5 blur-3xl" />
              <div className="absolute -bottom-20 -left-20 w-40 h-40 rounded-full bg-accent/5 blur-3xl" />

              <div className="relative">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-xs font-bold mb-5 tracking-wide uppercase">
                  <Sparkles className="w-3.5 h-3.5" />
                  Newsletter
                </div>

                <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-3 tracking-tight">
                  Stay in the <span className="text-primary">Loop</span>
                </h2>

                <p className="text-muted-foreground mb-8 text-sm sm:text-base max-w-md mx-auto">
                  First looks, exclusive drops, and special offers — delivered
                  to your inbox.
                </p>

                <form
                  onSubmit={handleNewsletterSubmit}
                  className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
                >
                  <input
                    type="email"
                    name="email"
                    placeholder="you@email.com"
                    className="flex-1 px-5 py-3.5 rounded-xl border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm"
                    required
                  />
                  <Button
                    type="submit"
                    className="gradient-primary text-primary-foreground shadow-lg hover:shadow-xl transition-all h-12 px-7 rounded-xl font-bold text-sm border-0"
                  >
                    Subscribe
                  </Button>
                </form>

                <p className="text-xs text-muted-foreground mt-4">
                  No spam, ever. Unsubscribe anytime.
                </p>
              </div>
            </motion.div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Index;
