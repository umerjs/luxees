"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { NewsletterPopup } from "@/shared/ui/NewsletterPopup";
import { AdvertisementPopup } from "@/shared/ui/AdvertisementPopup";
import { OrganizationSchema } from "@/shared/ui/OrganizationSchema";
import { AccessibilityNav } from "@/app/components/AccessibilityNav";
import { supabase } from "@/shared/lib/supabase/client";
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
import { cn } from "@/shared/lib/utils";

const CATEGORIES = [
  {
    img: "https://res.cloudinary.com/dkhzfox3u/image/upload/v1785612930/smg4e6td7nex7ibpwf0h.jpg",
    title: "Women",
    desc: "Graceful and flowing",
    link: "/products?category=women",
  },
  {
    img: "https://res.cloudinary.com/dkhzfox3u/image/upload/v1785612930/d9j7hbucdjsz8v63tvvn.jpg",
    title: "Men",
    desc: "Bold and refined",
    link: "/products?category=men",
  },
  {
    img: "https://res.cloudinary.com/dkhzfox3u/image/upload/v1785612930/itsgsljsxlkeg3mfpnxe.jpg",
    title: "Accessories",
    desc: "Little luxuries",
    link: "/products?category=accessories",
  },
];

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
    <div className="flex min-h-screen flex-col bg-background">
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
        {/* Poster: the photograph is the hero; type sits bottom-left. */}
        <section className="relative isolate h-[calc(100svh-4rem)] max-h-[960px] min-h-[560px] overflow-hidden lg:h-[calc(100svh-4.5rem)]">
          <img
            src="https://res.cloudinary.com/dkhzfox3u/image/upload/v1785614598/k5cvr3eooteikf2wy2gr.jpg"
            alt="Draped fabric from the new season collection"
            className="absolute inset-0 -z-10 h-full w-full object-cover"
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,var(--color-scrim),var(--color-scrim-soft)_55%,transparent)]" />

          <div className="mx-auto flex h-full max-w-[1440px] items-end px-4 pb-14 sm:px-6 lg:px-16 lg:pb-20">
            <div className="grid w-full gap-8 lg:grid-cols-12 lg:items-end">
              <h1 className="font-display text-[clamp(3rem,7.2vw,6.5rem)] font-semibold leading-[0.95] tracking-[-0.025em] text-[var(--color-on-image)] lg:col-span-8">
                Redefine your warmth
              </h1>
              <div className="lg:col-span-4 lg:pb-3">
                <p className="max-w-[36ch] text-[1.125rem] leading-relaxed text-[var(--color-on-image-2)]">
                  Handcrafted pieces where comfort meets timeless style.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
                  <Link
                    href="/products"
                    className="inline-flex h-12 items-center rounded-md bg-primary px-7 text-[0.9375rem] font-semibold text-primary-foreground transition-colors duration-[var(--dur-short)] hover:bg-primary/90"
                  >
                    Shop the collection
                  </Link>
                  <Link
                    href="/new-arrivals"
                    className="text-[0.9375rem] text-[var(--color-on-image)] underline decoration-[var(--color-on-image-2)] underline-offset-[6px] transition-colors duration-[var(--dur-short)] hover:decoration-current"
                  >
                    New arrivals
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Categories: one tall image, two stacked, never three equal cards. */}
        <section
          aria-labelledby="home-categories"
          className="mx-auto max-w-[1440px] px-4 pt-24 sm:px-6 lg:px-16 lg:pt-36"
        >
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <h2
              id="home-categories"
              className="font-display text-[clamp(2.25rem,3.6vw,3.25rem)] leading-[1.02] text-foreground lg:col-span-6"
            >
              Shop by category
            </h2>
            <p className="max-w-[42ch] text-[1.0625rem] text-muted-foreground lg:col-span-5 lg:col-start-8">
              Every piece is chosen for its cloth and its cut. Start with the
              wardrobe you dress from most.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:gap-6 lg:mt-16 lg:grid-cols-12 lg:grid-rows-2">
            {CATEGORIES.map((cat, i) => (
              <Link
                key={cat.title}
                href={cat.link}
                className={cn(
                  "group relative block overflow-hidden rounded-[var(--radius-card)] bg-muted",
                  i === 0
                    ? "aspect-[4/5] lg:col-span-7 lg:row-span-2 lg:aspect-auto lg:min-h-[44rem]"
                    : "aspect-[16/10] lg:col-span-5 lg:aspect-auto",
                )}
              >
                <img
                  src={cat.img}
                  alt={`${cat.title} collection`}
                  className="absolute inset-0 h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
                <div className="absolute inset-0 bg-[linear-gradient(to_top,var(--color-scrim),transparent_55%)]" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 sm:p-8">
                  <div>
                    <h3 className="font-display text-[2rem] leading-none text-[var(--color-on-image)] sm:text-[2.5rem]">
                      {cat.title}
                    </h3>
                    <p className="mt-2 text-[0.9375rem] text-[var(--color-on-image-2)]">
                      {cat.desc}
                    </p>
                  </div>
                  <span className="shrink-0 text-[0.9375rem] text-[var(--color-on-image)] underline decoration-[var(--color-on-image-2)] underline-offset-[6px] group-hover:decoration-current">
                    Shop {cat.title.toLowerCase()}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Featured: the range with prices, left-aligned head, one way out. */}
        <section
          aria-labelledby="home-featured"
          className="mx-auto max-w-[1440px] px-4 pt-24 sm:px-6 lg:px-16 lg:pt-36"
        >
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-border pb-6">
            <h2
              id="home-featured"
              className="font-display text-[clamp(2.25rem,3.6vw,3.25rem)] leading-[1.02] text-foreground"
            >
              The featured edit
            </h2>
            <Link
              href="/products"
              className="text-[0.9375rem] text-foreground underline decoration-primary underline-offset-[6px] transition-colors duration-[var(--dur-short)] hover:text-primary"
            >
              View all products
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-14">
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
              <div className="col-span-full py-16">
                <p className="text-[1.0625rem] text-foreground">
                  The featured edit is being chosen.
                </p>
                <p className="mt-2 text-muted-foreground">
                  Browse{" "}
                  <Link
                    href="/products"
                    className="text-foreground underline decoration-primary underline-offset-4"
                  >
                    the full collection
                  </Link>{" "}
                  in the meantime.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Discovery loop, deferred until near viewport */}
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
            title="Recommended for you"
            limit={6}
          />
        </ViewportLazy>
        <ViewportLazy fallback={<SectionLoader />} rootMargin="200px">
          <ProductRecommendations type="recently-viewed" />
        </ViewportLazy>
      </main>
      <Footer />
    </div>
  );
};

export default Index;
