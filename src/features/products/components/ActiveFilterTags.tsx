import { X } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { formatCurrency, toTitleCase } from "@/shared/lib/utils";

interface ActiveFilterTagsProps {
  categories: string[];
  onRemoveCategory: (category: string) => void;
  priceRange: [number, number];
  onRemovePriceRange: () => void;
  ratings: number[];
  onRemoveRating: (rating: number) => void;
  sizes: string[];
  onRemoveSize: (size: string) => void;
  availability: "all" | "in-stock" | "out-of-stock";
  onRemoveAvailability: () => void;
}

export const ActiveFilterTags = ({
  categories,
  onRemoveCategory,
  priceRange,
  onRemovePriceRange,
  ratings,
  onRemoveRating,
  sizes,
  onRemoveSize,
  availability,
  onRemoveAvailability,
}: ActiveFilterTagsProps) => {
  const hasPriceFilter = priceRange[0] > 0 || priceRange[1] < 50000;

  return (
    <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-hide">
      {categories.map((cat) => (
        <Badge
          key={`cat-${cat}`}
          variant="outline"
          className="flex items-center gap-1.5 rounded-full border-yellow-500 text-yellow-400 hover:bg-yellow-500/10 whitespace-nowrap"
        >
          {toTitleCase(cat)}
          <button
            onClick={() => onRemoveCategory(cat)}
            className="hover:text-yellow-300 transition-colors"
            aria-label={`Remove ${cat} filter`}
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}

      {hasPriceFilter && (
        <Badge
          variant="outline"
          className="flex items-center gap-1.5 rounded-full border-yellow-500 text-yellow-400 hover:bg-yellow-500/10 whitespace-nowrap"
        >
          {formatCurrency(priceRange[0])} -{" "}
          {formatCurrency(priceRange[1])}
          <button
            onClick={onRemovePriceRange}
            className="hover:text-yellow-300 transition-colors"
            aria-label="Remove price filter"
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      )}

      {ratings.map((rating) => (
        <Badge
          key={`rating-${rating}`}
          variant="outline"
          className="flex items-center gap-1.5 rounded-full border-yellow-500 text-yellow-400 hover:bg-yellow-500/10 whitespace-nowrap"
        >
          {rating}+ Stars
          <button
            onClick={() => onRemoveRating(rating)}
            className="hover:text-yellow-300 transition-colors"
            aria-label={`Remove ${rating} star rating filter`}
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}

      {sizes.map((size) => (
        <Badge
          key={`size-${size}`}
          variant="outline"
          className="flex items-center gap-1.5 rounded-full border-yellow-500 text-yellow-400 hover:bg-yellow-500/10 whitespace-nowrap"
        >
          Size: {size}
          <button
            onClick={() => onRemoveSize(size)}
            className="hover:text-yellow-300 transition-colors"
            aria-label={`Remove ${size} size filter`}
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}

      {availability !== "all" && (
        <Badge
          variant="outline"
          className="flex items-center gap-1.5 rounded-full border-yellow-500 text-yellow-400 hover:bg-yellow-500/10 whitespace-nowrap"
        >
          {availability === "in-stock" ? "In Stock" : "Coming Soon"}
          <button
            onClick={onRemoveAvailability}
            className="hover:text-yellow-300 transition-colors"
            aria-label="Remove availability filter"
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      )}
    </div>
  );
};
