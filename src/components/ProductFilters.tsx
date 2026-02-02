import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import {
  Package,
  Star,
  Check,
  RotateCcw,
  Layers,
  Tag,
  History,
} from "lucide-react";
import { motion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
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
      <div className="flex items-center justify-between pointer-events-none mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-primary/10 via-accent/5 to-transparent">
            <Layers className="h-5 w-5 text-primary" />
          </div>
          <h2 className="text-lg font-semibold text-foreground">Filter & Refine</h2>
        </div>
        {activeFiltersCount > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
          >
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="pointer-events-auto text-xs font-semibold h-8 px-3 rounded-full border border-primary/20 hover:border-primary/40 hover:bg-primary/5 text-primary transition-all duration-300"
            >
              <RotateCcw className="h-3 w-3 mr-1.5" />
              Reset ({activeFiltersCount})
            </Button>
          </motion.div>
        )}
      </div>

      <Accordion
        type="multiple"
        defaultValue={["category", "price", "availability"]}
        className="w-full space-y-3"
      >
        {/* Categories */}
        <AccordionItem
          value="category"
          className="bg-gradient-to-br from-card to-card/80 border border-border/50 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300"
        >
          <AccordionTrigger className="px-5 py-5 hover:no-underline hover:bg-primary/5 transition-colors">
            <span className="flex items-center gap-3 font-semibold text-base text-foreground">
              <div className="p-1.5 rounded-lg bg-primary/10">
                <Layers className="h-4 w-4 text-primary" />
              </div>
              Collections
            </span>
          </AccordionTrigger>
          <AccordionContent className="px-5 pb-5 space-y-2">
            {categories.map((cat) => (
              <motion.div
                key={cat}
                onClick={() => toggleCategory(cat)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={cn(
                  "flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all duration-200 group text-sm font-medium border",
                  selectedCategories.includes(cat) ||
                    (cat === "All" && selectedCategories.length === 0)
                    ? "bg-gradient-to-r from-primary/15 to-accent/10 text-foreground border-primary/30 shadow-sm"
                    : "bg-background/50 text-muted-foreground hover:text-foreground border-border/30 hover:border-primary/50 hover:bg-primary/5",
                )}
              >
                <span className="truncate">
                  {cat}
                </span>
                {(selectedCategories.includes(cat) ||
                  (cat === "All" && selectedCategories.length === 0)) && (
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    className="flex-shrink-0 h-5 w-5 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-sm"
                  >
                    <Check className="h-3 w-3 text-primary-foreground" />
                  </motion.div>
                )}
              </motion.div>
            ))}
          </AccordionContent>
        </AccordionItem>

        {/* Price Range */}
        <AccordionItem
          value="price"
          className="bg-gradient-to-br from-card to-card/80 border border-border/50 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300"
        >
          <AccordionTrigger className="px-5 py-5 hover:no-underline hover:bg-primary/5 transition-colors">
            <span className="flex items-center gap-3 font-semibold text-base text-foreground">
              <div className="p-1.5 rounded-lg bg-accent/10">
                <Tag className="h-4 w-4 text-accent" />
              </div>
              Price Range
            </span>
          </AccordionTrigger>
          <AccordionContent className="px-5 pb-7 pt-2 space-y-6">
            <div className="bg-muted/40 rounded-lg p-4">
              <Slider
                min={0}
                max={5000}
                step={50}
                value={priceRange}
                onValueChange={(value) =>
                  setPriceRange(value as [number, number])
                }
                className="py-2"
              />
            </div>
            <div className="flex items-center justify-between gap-4">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex-1 bg-gradient-to-br from-primary/5 to-primary/10 px-4 py-3 rounded-lg border border-primary/20 shadow-sm"
              >
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground block mb-1 font-semibold">
                  Min Price
                </span>
                <span className="font-bold text-lg text-primary">
                  ${priceRange[0]}
                </span>
              </motion.div>
              <div className="h-[1px] w-6 bg-border/40" />
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="flex-1 bg-gradient-to-br from-accent/5 to-accent/10 px-4 py-3 rounded-lg border border-accent/20 shadow-sm text-right"
              >
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground block mb-1 font-semibold">
                  Max Price
                </span>
                <span className="font-bold text-lg text-accent">
                  ${priceRange[1]}
                </span>
              </motion.div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Availability */}
        <AccordionItem
          value="availability"
          className="bg-gradient-to-br from-card to-card/80 border border-border/50 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300"
        >
          <AccordionTrigger className="px-5 py-5 hover:no-underline hover:bg-primary/5 transition-colors">
            <span className="flex items-center gap-3 font-semibold text-base text-foreground">
              <div className="p-1.5 rounded-lg bg-green-500/10">
                <Package className="h-4 w-4 text-green-600" />
              </div>
              Stock Level
            </span>
          </AccordionTrigger>
          <AccordionContent className="px-5 pb-5 space-y-2">
            {[
              { id: "all", label: "Entire Collection", icon: Layers },
              { id: "in-stock", label: "Available Now", icon: Check },
              {
                id: "out-of-stock",
                label: "Awaiting Arrival",
                icon: History,
              },
            ].map((option) => (
              <motion.div
                key={option.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={cn(
                  "flex items-center gap-3 p-3.5 rounded-lg cursor-pointer transition-all border font-medium text-sm",
                  availabilityFilter === option.id
                    ? "bg-gradient-to-r from-green-500/15 to-green-600/10 border-green-400/40 text-foreground shadow-sm"
                    : "bg-background/50 border-border/30 text-muted-foreground hover:border-green-400/50 hover:bg-green-500/5",
                )}
                onClick={() => setAvailabilityFilter(option.id)}
              >
                <div
                  className={cn(
                    "h-5 w-5 rounded-full border-2 flex items-center justify-center transition-all flex-shrink-0",
                    availabilityFilter === option.id
                      ? "border-green-500 bg-green-500 shadow-sm shadow-green-500/50"
                      : "border-border/50 bg-background hover:border-green-400",
                  )}
                >
                  {availabilityFilter === option.id && (
                    <Check className="h-3 w-3 text-white" />
                  )}
                </div>
                <span>{option.label}</span>
              </motion.div>
            ))}
          </AccordionContent>
        </AccordionItem>

        {/* Ratings */}
        <AccordionItem
          value="rating"
          className="bg-gradient-to-br from-card to-card/80 border border-border/50 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300"
        >
          <AccordionTrigger className="px-5 py-5 hover:no-underline hover:bg-primary/5 transition-colors">
            <span className="flex items-center gap-3 font-semibold text-base text-foreground">
              <div className="p-1.5 rounded-lg bg-yellow-500/10">
                <Star className="h-4 w-4 text-yellow-500" />
              </div>
              Guest Rating
            </span>
          </AccordionTrigger>
          <AccordionContent className="px-5 pb-5 space-y-2">
            {[5, 4, 3].map((rating) => (
              <motion.div
                key={rating}
                onClick={() => toggleRating(rating)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={cn(
                  "flex items-center justify-between p-3.5 rounded-lg cursor-pointer transition-all border font-medium",
                  selectedRatings.includes(rating)
                    ? "bg-gradient-to-r from-yellow-500/15 to-amber-500/10 border-yellow-400/40 text-foreground shadow-sm"
                    : "bg-background/50 border-border/30 text-muted-foreground hover:border-yellow-400/50 hover:bg-yellow-500/5",
                )}
              >
                <div className="flex items-center gap-3">
                  <div className="flex gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          "h-4 w-4 transition-colors",
                          i < rating
                            ? "fill-yellow-400 text-yellow-400"
                            : "fill-muted text-muted",
                        )}
                      />
                    ))}
                  </div>
                  <span className="text-sm">{rating}.0 & Up</span>
                </div>
                {selectedRatings.includes(rating) && (
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    className="flex-shrink-0 h-5 w-5 rounded-full bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center shadow-sm shadow-yellow-500/50"
                  >
                    <Check className="h-3 w-3 text-white" />
                  </motion.div>
                )}
              </motion.div>
            ))}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};
