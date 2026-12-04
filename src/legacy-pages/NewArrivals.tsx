"use client";

import { useState, useEffect } from "react";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { Button } from "@/shared/ui/button";
import { Sparkles } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { supabase } from "@/shared/lib/supabase/client";
import { ProductCard } from "@/entities/product/ui/ProductCard";
import { ProductGridSkeleton } from "@/entities/product/ui/ProductSkeleton";
import { toast } from "sonner";
import { SEOHead, generateWebPageSchema } from "@/shared/ui/SEOHead";
import { LuxurySelect } from "@/shared/ui/LuxurySelect";
import { logger } from "@/shared/lib/logger";

type DBProduct = {
  id: string;
  name: string;
  price: number;
  sale_price?: number | null;
  image_url: string | null;
  category: string;
  stock: number;
};

const NewArrivals = () => {
  const [newProducts, setNewProducts] = useState<DBProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sortBy, setSortBy] = useState("newest");

  useEffect(() => {
    const loadNewArrivals = async () => {
      try {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .eq("is_new_arrival", true)
          .order("created_at", { ascending: false })
          .limit(50);

        if (error) throw error;

        setNewProducts(
          (data || []).map((p: any) => ({
            ...p,
            price: Number(p.price),
          })),
        );
      } catch (err) {
        logger.error("Failed to load new arrivals", err);
        toast.error("Failed to load new arrivals.");
      } finally {
        setIsLoading(false);
      }
    };
    loadNewArrivals();
  }, []);

  const sortedProducts = [...newProducts].sort((a, b) => {
    switch (sortBy) {
      case "price-asc":
        return a.price - b.price;
      case "price-desc":
        return b.price - a.price;
      default: // newest
        // Assuming the list is already sorted by date from DB, or we can't sort by date client side easily without a date field in DBProduct type
        // But the DB fetch ordered by created_at desc, so default index order is newest.
        return 0;
    }
  });

  return (
    <div className="min-h-screen flex flex-col">
      <SEOHead
        title="New Arrivals | Luxee Premium Fashion"
        description="Discover the latest additions to our collection. Fresh styles, timeless elegance. Shop new arrivals in men's, women's, and accessories fashion."
        keywords="new arrivals, new fashion, latest clothing, new collection, fresh styles"
        canonicalUrl="/new-arrivals"
        structuredData={generateWebPageSchema({
          name: "New Arrivals | Luxee Premium Fashion",
          description:
            "Discover the latest additions to our collection. Fresh styles, timeless elegance.",
          url: "https://luxee-store.vercel.app/new-arrivals",
        })}
      />
      <Navigation />

      {/* Hero Section */}
      <section className="hero-gradient py-20 border-b">
        <div className="container mx-auto px-4 text-center">
          {/* Premium "Just Landed" badge */}
          <Badge
            variant="new"
            className="flex items-center justify-center w-32 h-12 gap-2 mb-6 mx-auto"
          >
            <Sparkles className="h-4 w-4" />
            Just Landed
          </Badge>
          <h1 className="text-5xl md:text-6xl mb-6">New Arrivals</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Discover the latest additions to our collection. Fresh styles,
            timeless elegance.
          </p>
        </div>
      </section>

      {/* Products Grid */}
      <section className="container mx-auto px-4 py-16">
        <div className="flex items-center justify-between mb-8">
          <p className="text-muted-foreground">
            {newProducts.length} new items
          </p>
          <LuxurySelect
            value={sortBy}
            onValueChange={setSortBy}
            options={[
              { value: "newest", label: "Sort by: Newest First" },
              { value: "price-asc", label: "Price: Low to High" },
              { value: "price-desc", label: "Price: High to Low" },
            ]}
            width="w-[220px]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {isLoading ? (
            <ProductGridSkeleton count={6} />
          ) : sortedProducts.length > 0 ? (
            sortedProducts.map((product) => (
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
            <p className="col-span-3 text-center text-muted-foreground py-12">
              No new arrivals yet. Check back soon!
            </p>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default NewArrivals;
