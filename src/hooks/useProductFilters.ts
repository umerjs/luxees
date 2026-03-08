import { useState, useMemo, useCallback, useEffect } from "react";
import { useSearchParams } from "react-router-dom";

export type SortOption = "newest" | "price-low" | "price-high" | "featured";
export type AvailabilityOption = "all" | "in-stock" | "out-of-stock";

// Common sizes for fashion products
export const PRODUCT_SIZES = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "XXXL",
  "One Size",
];

export const useProductFilters = () => {
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get("category");

  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialCategory ? [initialCategory] : [],
  );
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 5000]);
  const [selectedRatings, setSelectedRatings] = useState<number[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityOption>("all");
  const [sortBy, setSortBy] = useState<string>("newest");
  const [searchQuery, setSearchQuery] = useState("");

  // Sync URL category param on navigation
  useEffect(() => {
    const cat = searchParams.get("category");
    if (cat) {
      setSelectedCategories([cat]);
    }
  }, [searchParams]);

  const toggleCategory = useCallback((category: string) => {
    setSelectedCategories((prev) => {
      if (category === "All") return [];
      const newCategories = prev.filter((c) => c !== "All");
      return newCategories.includes(category)
        ? newCategories.filter((c) => c !== category)
        : [...newCategories, category];
    });
  }, []);

  const toggleSize = useCallback((size: string) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size],
    );
  }, []);

  const toggleRating = useCallback((rating: number) => {
    setSelectedRatings((prev) =>
      prev.includes(rating)
        ? prev.filter((r) => r !== rating)
        : [...prev, rating],
    );
  }, []);

  const clearFilters = useCallback(() => {
    setSelectedCategories([]);
    setPriceRange([0, 5000]);
    setSelectedRatings([]);
    setSelectedSizes([]);
    setAvailabilityFilter("all");
    setSortBy("newest");
    setSearchQuery("");
  }, []);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedCategories.length > 0) count++;
    if (priceRange[0] > 0 || priceRange[1] < 5000) count++;
    if (selectedRatings.length > 0) count++;
    if (selectedSizes.length > 0) count++;
    if (availabilityFilter !== "all") count++;
    if (searchQuery) count++;
    return count;
  }, [
    selectedCategories,
    priceRange,
    selectedRatings,
    selectedSizes,
    availabilityFilter,
    searchQuery,
  ]);

  return {
    selectedCategories,
    setSelectedCategories,
    toggleCategory,
    priceRange,
    setPriceRange,
    selectedRatings,
    setSelectedRatings,
    toggleRating,
    selectedSizes,
    setSelectedSizes,
    toggleSize,
    availabilityFilter,
    setAvailabilityFilter,
    sortBy,
    setSortBy,
    clearFilters,
    activeFiltersCount,
    searchQuery,
    setSearchQuery,
  };
};
