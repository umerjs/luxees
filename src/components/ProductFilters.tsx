import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import {
  Package,
  Star,
  Check,
  RotateCcw,
  Grid3X3,
  DollarSign,
  CircleCheck,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ProductFiltersProps {
  categories: string[];
  selectedCategories: string[];
  toggleCategory: (category: string) => void;
  priceRange: [number, number];
  setPriceRange: (value: [number, number]) => void;
  availabilityFilter: string;
  setAvailabilityFilter: (value: string) => void;
  selectedRatings: number[];
  toggleRating: (rating: number) => void;
  selectedSizes: string[];
  toggleSize: (size: string) => void;
  clearFilters: () => void;
  activeFiltersCount: number;
}

export const ProductFilters = ({
  categories,
  selectedCategories,
  toggleCategory,
  priceRange,
  setPriceRange,
  availabilityFilter,
  setAvailabilityFilter,
  selectedRatings,
  toggleRating,
  clearFilters,
  activeFiltersCount,
}: ProductFiltersProps) => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-primary/10">
            <Grid3X3 className="h-5 w-5 text-primary" />
          </div>
          <h2 className="text-lg font-bold text-foreground">Filters</h2>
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

      {/* Categories Section */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Grid3X3 className="h-4 w-4 text-muted-foreground" />
          Categories
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {categories.map((cat) => {
            const isSelected =
              selectedCategories.includes(cat) ||
              (cat === "All" && selectedCategories.length === 0);
            return (
              <button
                key={cat}
                onClick={() => toggleCategory(cat)}
                className={cn(
                  "relative px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 border text-left",
                  isSelected
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-card text-foreground border-border hover:border-primary/50 hover:bg-accent/50"
                )}
              >
                <span className="truncate block pr-5">{cat}</span>
                {isSelected && (
                  <Check className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range Section */}
      <div className="space-y-4 pt-4 border-t border-border">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <DollarSign className="h-4 w-4 text-muted-foreground" />
          Price Range
        </h3>
        <div className="px-1">
          <Slider
            min={0}
            max={5000}
            step={50}
            value={priceRange}
            onValueChange={(value) => setPriceRange(value as [number, number])}
            className="py-2"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1 bg-card border border-border rounded-lg px-4 py-3">
            <span className="text-xs text-muted-foreground block mb-0.5">Min</span>
            <span className="font-bold text-foreground">${priceRange[0]}</span>
          </div>
          <div className="text-muted-foreground">—</div>
          <div className="flex-1 bg-card border border-border rounded-lg px-4 py-3 text-right">
            <span className="text-xs text-muted-foreground block mb-0.5">Max</span>
            <span className="font-bold text-foreground">${priceRange[1]}</span>
          </div>
        </div>
      </div>

      {/* Availability Section */}
      <div className="space-y-3 pt-4 border-t border-border">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Package className="h-4 w-4 text-muted-foreground" />
          Availability
        </h3>
        <div className="space-y-2">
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
                onClick={() => setAvailabilityFilter(option.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 border",
                  isSelected
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-card text-foreground border-border hover:border-primary/50 hover:bg-accent/50"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{option.label}</span>
                {isSelected && <Check className="h-4 w-4 ml-auto" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ratings Section */}
      <div className="space-y-3 pt-4 border-t border-border">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Star className="h-4 w-4 text-muted-foreground" />
          Customer Rating
        </h3>
        <div className="space-y-2">
          {[5, 4, 3].map((rating) => {
            const isSelected = selectedRatings.includes(rating);
            return (
              <button
                key={rating}
                onClick={() => toggleRating(rating)}
                className={cn(
                  "w-full flex items-center justify-between px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 border",
                  isSelected
                    ? "bg-accent text-accent-foreground border-accent shadow-sm"
                    : "bg-card text-foreground border-border hover:border-accent/50 hover:bg-accent/10"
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
                            ? isSelected
                              ? "fill-accent-foreground text-accent-foreground"
                              : "fill-accent text-accent"
                            : isSelected
                              ? "fill-accent-foreground/30 text-accent-foreground/30"
                              : "fill-muted text-muted"
                        )}
                      />
                    ))}
                  </div>
                  <span className="text-xs">& up</span>
                </div>
                {isSelected && <Check className="h-4 w-4" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
