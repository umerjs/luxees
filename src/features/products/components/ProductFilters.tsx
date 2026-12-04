import React from "react";
import { Slider } from "@/shared/ui/slider";
import { Button } from "@/shared/ui/button";
import {
  Package,
  Star,
  Check,
  RotateCcw,
  Grid3X3,
  DollarSign,
  CircleCheck,
  Clock,
  Ruler,
} from "lucide-react";
import { cn, formatCurrency, toTitleCase } from "@/shared/lib/utils";
import {
  PRODUCT_SIZES,
  type AvailabilityOption,
} from "@/features/products/hooks/useProductFilters";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/shared/ui/accordion";

interface ProductFiltersProps {
  categories: string[];
  selectedCategories: string[];
  toggleCategory: (category: string) => void;
  priceRange: [number, number];
  setPriceRange: (value: [number, number]) => void;
  availabilityFilter: AvailabilityOption;
  setAvailabilityFilter: (value: AvailabilityOption) => void;
  selectedRatings: number[];
  toggleRating: (rating: number) => void;
  selectedSizes: string[];
  toggleSize: (size: string) => void;
  clearFilters: () => void;
  activeFiltersCount: number;
}

export const ProductFilters = React.memo(
  ({
    categories,
    selectedCategories,
    toggleCategory,
    priceRange,
    setPriceRange,
    availabilityFilter,
    setAvailabilityFilter,
    selectedRatings,
    toggleRating,
    selectedSizes,
    toggleSize,
    clearFilters,
    activeFiltersCount,
  }: ProductFiltersProps) => {
    return (
      <div className="dark:bg-zinc-900/80 backdrop-blur border border-zinc-800 rounded-2xl p-6 shadow-sm">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 mb-6 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-primary/10">
              <Grid3X3 className="h-5 w-5 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-foreground uppercase tracking-wider">
              Filters
            </h2>
          </div>
          {activeFiltersCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-xs font-semibold h-8 px-3 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
              Clear ({activeFiltersCount})
            </Button>
          )}
        </div>

        <Accordion
          type="multiple"
          defaultValue={[
            "category",
            "price",
            "ratings",
            "availability",
            "size",
          ]}
          className="space-y-2"
        >
          {/* Categories Section */}
          <AccordionItem value="category" className="border-b border-zinc-800">
            <AccordionTrigger className="text-sm font-semibold text-foreground uppercase tracking-wider py-3 hover:no-underline">
              <div className="flex items-center gap-2">
                <Grid3X3 className="h-4 w-4 text-muted-foreground" />
                Categories
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-2 gap-2 pt-2">
                {categories.map((cat) => {
                  const isSelected =
                    selectedCategories.some(
                      (c) => c.toLowerCase() === cat.toLowerCase(),
                    ) ||
                    (cat === "All" && selectedCategories.length === 0);
                  return (
                    <button
                      key={cat}
                      onClick={() => toggleCategory(cat)}
                      className={cn(
                        "relative px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 border text-left active:scale-95",
                        isSelected
                          ? "bg-primary text-primary-foreground border-primary shadow-sm ring-2 ring-primary/20"
                          : "bg-card text-foreground border-border hover:border-primary/50 hover:bg-accent hover:text-accent-foreground",
                      )}
                    >
                      <span className="truncate block pr-5">
                        {toTitleCase(cat)}
                      </span>
                      {isSelected && (
                        <Check className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4" />
                      )}
                    </button>
                  );
                })}
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Size Section */}
          <AccordionItem value="size" className="border-b border-zinc-800">
            <AccordionTrigger className="text-sm font-semibold text-foreground uppercase tracking-wider py-3 hover:no-underline">
              <div className="flex items-center gap-2">
                <Ruler className="h-4 w-4 text-muted-foreground" />
                Size
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-4 gap-2 pt-2">
                {PRODUCT_SIZES.map((size) => {
                  const isSelected = selectedSizes.includes(size);
                  return (
                    <button
                      key={size}
                      onClick={() => toggleSize(size)}
                      className={cn(
                        "relative px-2 py-2.5 rounded-lg text-xs font-bold transition-all duration-300 border active:scale-95",
                        isSelected
                          ? "bg-primary text-primary-foreground border-primary shadow-sm ring-2 ring-primary/20"
                          : "bg-card text-foreground border-border hover:border-primary/50 hover:bg-accent hover:text-accent-foreground",
                      )}
                    >
                      {size}
                      {isSelected && (
                        <Check className="absolute -top-1 -right-1 h-3 w-3 bg-primary-foreground text-primary rounded-full" />
                      )}
                    </button>
                  );
                })}
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Price Range Section */}
          <AccordionItem value="price" className="border-b border-zinc-800">
            <AccordionTrigger className="text-sm font-semibold text-foreground uppercase tracking-wider py-3 hover:no-underline">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                Price Range
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-4 pt-2">
                <div className="px-1">
                  <Slider
                    min={0}
                    max={50000}
                    step={500}
                    value={priceRange}
                    onValueChange={(value) =>
                      setPriceRange(value as [number, number])
                    }
                    className="py-2"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 bg-muted/50 border border-border rounded-lg px-4 py-3">
                    <span className="text-xs text-muted-foreground block mb-0.5">
                      Min
                    </span>
                    <span className="font-bold text-foreground">
                      {formatCurrency(priceRange[0])}
                    </span>
                  </div>
                  <div className="text-muted-foreground">—</div>
                  <div className="flex-1 bg-muted/50 border border-border rounded-lg px-4 py-3 text-right">
                    <span className="text-xs text-muted-foreground block mb-0.5">
                      Max
                    </span>
                    <span className="font-bold text-foreground">
                      {formatCurrency(priceRange[1])}
                    </span>
                  </div>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Availability Section */}
          <AccordionItem
            value="availability"
            className="border-b border-zinc-800"
          >
            <AccordionTrigger className="text-sm font-semibold text-foreground uppercase tracking-wider py-3 hover:no-underline">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-muted-foreground" />
                Availability
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-2 pt-2">
                {[
                  { id: "all", label: "All Items", icon: Grid3X3 },
                  { id: "in-stock", label: "In Stock", icon: CircleCheck },
                  { id: "out-of-stock", label: "Coming Soon", icon: Clock },
                ].map((option) => {
                  const Icon = option.icon;
                  const isSelected = availabilityFilter === option.id;
                  return (
                    <button
                      key={option.id}
                      onClick={() =>
                        setAvailabilityFilter(option.id as AvailabilityOption)
                      }
                      className={cn(
                        "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-300 border active:scale-[0.98]",
                        isSelected
                          ? "bg-primary text-primary-foreground border-primary shadow-sm ring-2 ring-primary/20"
                          : "bg-card text-foreground border-border hover:border-primary/50 hover:bg-accent hover:text-accent-foreground",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{option.label}</span>
                      {isSelected && <Check className="h-4 w-4 ml-auto" />}
                    </button>
                  );
                })}
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Ratings Section */}
          <AccordionItem value="ratings" className="border-b border-zinc-800">
            <AccordionTrigger className="text-sm font-semibold text-foreground uppercase tracking-wider py-3 hover:no-underline">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-muted-foreground" />
                Customer Rating
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-2 pt-2">
                {[5, 4, 3].map((rating) => {
                  const isSelected = selectedRatings.includes(rating);
                  return (
                    <button
                      key={rating}
                      onClick={() => toggleRating(rating)}
                      className={cn(
                        "w-full flex items-center justify-between px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 border",
                        isSelected
                          ? "bg-primary/10 text-foreground border-primary/50 shadow-sm"
                          : "bg-muted/50 text-foreground border-border hover:border-primary/30 hover:bg-muted",
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <div className="flex gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={cn(
                                "h-4 w-4",
                                i < rating
                                  ? "fill-amber-400 text-amber-400"
                                  : "fill-muted text-muted",
                              )}
                            />
                          ))}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          & up
                        </span>
                      </div>
                      {isSelected && <Check className="h-4 w-4 text-primary" />}
                    </button>
                  );
                })}
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    );
  },
);

ProductFilters.displayName = "ProductFilters";
