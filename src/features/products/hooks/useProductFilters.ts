import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useDebouncedCallback } from "use-debounce";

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
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  // Initialize state from URL params
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() => {
    const cats = searchParams.get("category");
    return cats ? cats.split(",") : [];
  });
  const [priceRange, setPriceRange] = useState<[number, number]>(() => {
    const min = searchParams.get("minPrice");
    const max = searchParams.get("maxPrice");
    return [min ? (isNaN(Number(min)) ? 0 : Number(min)) : 0, max ? (isNaN(Number(max)) ? 50000 : Number(max)) : 50000];
  });
  const [selectedRatings, setSelectedRatings] = useState<number[]>(() => {
    const ratings = searchParams.get("ratings");
    return ratings ? ratings.split(",").map((r) => { const n = Number(r); return isNaN(n) ? 0 : n; }) : [];
  });
  const [selectedSizes, setSelectedSizes] = useState<string[]>(() => {
    const sizes = searchParams.get("sizes");
    return sizes ? sizes.split(",") : [];
  });
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityOption>(() => {
      const avail = searchParams.get("availability");
      return (avail as AvailabilityOption) || "all";
    });
  const [sortBy, setSortBy] = useState<string>(() => {
    return searchParams.get("sort") || "newest";
  });
  const [searchQuery, setSearchQuery] = useState(() => {
    return searchParams.get("q") || "";
  });

  // Sync filters to URL whenever they change (price range debounced separately)
  useEffect(() => {
    const params = new URLSearchParams();

    if (selectedCategories.length > 0) {
      params.set("category", selectedCategories.join(","));
    }
    if (selectedRatings.length > 0) {
      params.set("ratings", selectedRatings.join(","));
    }
    if (selectedSizes.length > 0) {
      params.set("sizes", selectedSizes.join(","));
    }
    if (availabilityFilter !== "all") {
      params.set("availability", availabilityFilter);
    }
    if (sortBy !== "newest") params.set("sort", sortBy);
    if (searchQuery) params.set("q", searchQuery);

    setSearchParams(params, { replace: true });
  }, [
    selectedCategories,
    selectedRatings,
    selectedSizes,
    availabilityFilter,
    sortBy,
    searchQuery,
    setSearchParams,
  ]);

  // Debounced price range URL sync
  const syncPriceToUrl = useDebouncedCallback((range: [number, number]) => {
    const params = new URLSearchParams(searchParams);
    if (range[0] > 0) {
      params.set("minPrice", String(range[0]));
    } else {
      params.delete("minPrice");
    }
    if (range[1] < 50000) {
      params.set("maxPrice", String(range[1]));
    } else {
      params.delete("maxPrice");
    }
    setSearchParams(params, { replace: true });
  }, 400);

  // Call debounced sync when priceRange changes (but not on initial load)
  const isInitialMount = useRef(true);
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    syncPriceToUrl(priceRange);
  }, [priceRange, syncPriceToUrl]);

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
    setPriceRange([0, 50000]);
    setSelectedRatings([]);
    setSelectedSizes([]);
    setAvailabilityFilter("all");
    setSortBy("newest");
    setSearchQuery("");
    navigate("/products", { replace: true });
  }, [navigate]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedCategories.length > 0) count++;
    if (priceRange[0] > 0 || priceRange[1] < 50000) count++;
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
