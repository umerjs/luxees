"use client";

import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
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
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() || "/products";

  const replaceParams = useCallback(
    (params: URLSearchParams) => {
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  // Initialize state from URL params
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() => {
    const cats = searchParams?.get("category");
    return cats ? cats.split(",").filter(Boolean) : [];
  });
  const [priceRange, setPriceRange] = useState<[number, number]>(() => {
    const min = searchParams?.get("minPrice");
    const max = searchParams?.get("maxPrice");
    return [
      min ? (isNaN(Number(min)) ? 0 : Number(min)) : 0,
      max ? (isNaN(Number(max)) ? 50000 : Number(max)) : 50000,
    ];
  });
  const [selectedRatings, setSelectedRatings] = useState<number[]>(() => {
    const ratings = searchParams?.get("ratings");
    return ratings
      ? ratings
          .split(",")
          .map((r) => {
            const n = Number(r);
            return isNaN(n) ? 0 : n;
          })
          .filter(Boolean)
      : [];
  });
  const [selectedSizes, setSelectedSizes] = useState<string[]>(() => {
    const sizes = searchParams?.get("sizes");
    return sizes ? sizes.split(",").filter(Boolean) : [];
  });
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityOption>(() => {
      const avail = searchParams?.get("availability");
      return (avail as AvailabilityOption) || "all";
    });
  const [sortBy, setSortBy] = useState<string>(() => {
    return searchParams?.get("sort") || "newest";
  });
  const [searchQuery, setSearchQuery] = useState(() => {
    return searchParams?.get("q") || "";
  });

  // Sync external URL changes (e.g. clicking a nav/search category link while already on /products)
  const urlSearchString = searchParams?.toString() ?? "";
  useEffect(() => {
    const params = new URLSearchParams(urlSearchString);
    const urlCats = params.get("category");
    const parsedCats = urlCats ? urlCats.split(",").filter(Boolean) : [];
    const urlQ = params.get("q") || "";
    setSelectedCategories((prev) =>
      prev.join(",") === parsedCats.join(",") ? prev : parsedCats,
    );
    setSearchQuery((prev) => (prev === urlQ ? prev : urlQ));
  }, [urlSearchString]);

  // Sync filters to URL whenever they change (price range debounced separately)
  const isInitialSync = useRef(true);
  useEffect(() => {
    if (isInitialSync.current) {
      isInitialSync.current = false;
      return;
    }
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
    if (priceRange[0] > 0) params.set("minPrice", String(priceRange[0]));
    if (priceRange[1] < 50000) params.set("maxPrice", String(priceRange[1]));

    const nextQs = params.toString();
    if (nextQs !== urlSearchString) {
      replaceParams(params);
    }
  }, [
    selectedCategories,
    selectedRatings,
    selectedSizes,
    availabilityFilter,
    sortBy,
    searchQuery,
    priceRange,
    urlSearchString,
    replaceParams,
  ]);

  // Debounced price range URL sync
  const syncPriceToUrl = useDebouncedCallback((range: [number, number]) => {
    const params = new URLSearchParams(searchParams?.toString() ?? "");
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
    replaceParams(params);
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
      const lower = category.toLowerCase();
      const exists = newCategories.some((c) => c.toLowerCase() === lower);
      return exists
        ? newCategories.filter((c) => c.toLowerCase() !== lower)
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
    router.replace("/products", { scroll: false });
  }, [router]);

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
