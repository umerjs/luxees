/**
 * LUXURY ECOMMERCE UI — USAGE EXAMPLES
 *
 * This file demonstrates how to use the redesigned components
 * with the luxury dark design system.
 */

import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import { DbProductCard } from "@/components/DbProductCard";
import { ProductGrid } from "@/components/ProductGrid";
import { EmptyState } from "@/components/EmptyState";
import { LuxurySelect } from "@/components/ui/LuxurySelect";
import { Badge } from "@/components/ui/badge";
import { typography } from "@/lib/typography";

// ═══════════════════════════════════════════════════════════════════════════
// 1. PRODUCT GRID WITH CARDS
// ═══════════════════════════════════════════════════════════════════════════

export const ProductListingExample = () => {
  const products = [
    {
      id: "1",
      name: "Cashmere Overcoat",
      price: 1299,
      originalPrice: 1599, // Shows SALE badge
      image: "/products/coat.jpg",
      category: "Outerwear",
      stock: 3, // Shows "Only 3 left"
    },
    {
      id: "2",
      name: "Silk Evening Dress",
      price: 899,
      image: "/products/dress.jpg",
      category: "Dresses",
      stock: 12,
      isNew: true, // Shows NEW badge
    },
    {
      id: "3",
      name: "Leather Briefcase",
      price: 549,
      image: "/products/briefcase.jpg",
      category: "Accessories",
      stock: 0, // Shows SOLD OUT overlay
    },
  ];

  return (
    <section className="section-container py-16">
      <h2 className={typography.sectionHeading}>Featured Collection</h2>

      <ProductGrid className="mt-8">
        {products.map((product) => (
          <DbProductCard key={product.id} {...product} useBuiltInCart={true} imageUrl={product.image} />
        ))}
      </ProductGrid>
    </section>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// 2. EMPTY CART STATE
// ═══════════════════════════════════════════════════════════════════════════

export const EmptyCartExample = () => {
  const handleContinueShopping = () => {
    window.location.href = "/products";
  };

  return (
    <div className="page-wrapper">
      <div className="section-container py-20">
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Discover our curated collection of premium products and find something special."
          action={{
            label: "Continue Shopping",
            onClick: handleContinueShopping,
          }}
        />
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// 3. LUXURY SELECT DROPDOWNS
// ═══════════════════════════════════════════════════════════════════════════

export const FilterBarExample = () => {
  const [sortBy, setSortBy] = useState("featured");
  const [category, setCategory] = useState("all");
  const [priceRange, setPriceRange] = useState("all");

  return (
    <div className="section-container py-8">
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Sort Dropdown */}
        <LuxurySelect
          value={sortBy}
          onValueChange={setSortBy}
          placeholder="Sort by"
          options={[
            { value: "featured", label: "Featured" },
            { value: "price-asc", label: "Price: Low to High" },
            { value: "price-desc", label: "Price: High to Low" },
            { value: "newest", label: "Newest Arrivals" },
          ]}
          aria-label="Sort products"
          className="w-full sm:w-[200px]"
        />

        {/* Category Filter with Groups */}
        <LuxurySelect
          value={category}
          onValueChange={setCategory}
          placeholder="Category"
          options={[
            { value: "all", label: "All Categories" },
            { value: "mens-clothing", label: "Men's Clothing" },
            { value: "mens-shoes", label: "Men's Shoes" },
            { value: "mens-accessories", label: "Men's Accessories" },
            { value: "womens-clothing", label: "Women's Clothing" },
            { value: "womens-shoes", label: "Women's Shoes" },
            { value: "womens-accessories", label: "Women's Accessories" },
          ]}
          aria-label="Filter by category"
          className="w-full sm:w-[200px]"
        />

        {/* Price Range */}
        <LuxurySelect
          value={priceRange}
          onValueChange={setPriceRange}
          placeholder="Price Range"
          options={[
            { value: "all", label: "All Prices" },
            { value: "0-100", label: "Under $100" },
            { value: "100-500", label: "$100 - $500" },
            { value: "500-1000", label: "$500 - $1,000" },
            { value: "1000+", label: "Over $1,000" },
          ]}
          aria-label="Filter by price range"
          className="w-full sm:w-[200px]"
        />
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// 4. BADGE VARIANTS
// ═══════════════════════════════════════════════════════════════════════════

export const BadgeShowcase = () => {
  return (
    <div className="section-container py-8">
      <h3 className={typography.cardTitle}>Badge Variants</h3>

      <div className="flex flex-wrap gap-3 mt-4">
        <Badge variant="sale">SALE</Badge>
        <Badge variant="new">NEW</Badge>
        <Badge variant="promo">LIMITED</Badge>
        <Badge variant="success">In Stock</Badge>
        <Badge variant="warning">Low Stock</Badge>
        <Badge variant="destructive">Sold Out</Badge>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// 5. TYPOGRAPHY SCALE
// ═══════════════════════════════════════════════════════════════════════════

export const TypographyExample = () => {
  return (
    <div className="section-container py-16">
      <h1 className={typography.pageTitle}>Premium Collection</h1>
      <p className={typography.body}>Discover timeless elegance</p>

      <div className="mt-12">
        <h2 className={typography.sectionHeading}>Featured Products</h2>

        <div className="luxury-card rounded-2xl p-6 mt-6">
          <h3 className={typography.cardTitle}>Cashmere Overcoat</h3>
          <p className={typography.category}>Outerwear</p>
          <p className={typography.body}>
            Crafted from the finest Italian cashmere, this overcoat combines
            timeless style with exceptional warmth.
          </p>
          <p className={typography.price}>$1,299.00</p>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════
// 6. COMPLETE PAGE EXAMPLE
// ═══════════════════════════════════════════════════════════════════════════

export const CompleteProductPageExample = () => {
  return (
    <div className="page-wrapper">
      {/* Hero Section */}
      <section className="hero-gradient py-20">
        <div className="section-container">
          <h1 className={typography.pageTitle}>Autumn Collection 2024</h1>
          <p className={typography.bodyLarge}>
            Discover our curated selection of premium essentials
          </p>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="border-b border-border">
        <FilterBarExample />
      </section>

      {/* Product Grid */}
      <section className="py-16">
        <ProductListingExample />
      </section>
    </div>
  );
};

/**
 * KEY DESIGN PRINCIPLES:
 *
 * 1. Always use .luxury-card for surface cards
 * 2. Use .gpu-accelerated for hover animations
 * 3. Use font-display for product names and headings
 * 4. Use font-sans for UI labels and body text
 * 5. Use text-primary for prices
 * 6. Use text-muted-foreground for supporting text
 * 7. Use .badge-sale, .badge-new, .badge-promo from CSS
 * 8. Use shadow CSS variables, never Tailwind shadow-*
 * 9. Use transition-all duration-300 for hover states
 * 10. Use group-hover pattern for card interactions
 */
