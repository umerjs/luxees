import { useState, useMemo, useCallback } from "react";

export type SortOption = "newest" | "price-low" | "price-high" | "featured";
export type AvailabilityOption = "all" | "in-stock" | "out-of-stock";

export const useProductFilters = () => {
    const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
    const [priceRange, setPriceRange] = useState<[number, number]>([0, 100000]);
    const [selectedRatings, setSelectedRatings] = useState<number[]>([]);
    const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityOption>("all");
    const [sortBy, setSortBy] = useState<string>("newest");
    const [searchQuery, setSearchQuery] = useState("");

    const toggleCategory = useCallback((category: string) => {
        setSelectedCategories((prev) => {
            if (category === "All") return [];
            const newCategories = prev.filter(c => c !== "All");
            return newCategories.includes(category)
                ? newCategories.filter((c) => c !== category)
                : [...newCategories, category];
        });
    }, []);

    const toggleRating = useCallback((rating: number) => {
        setSelectedRatings((prev) =>
            prev.includes(rating)
                ? prev.filter((r) => r !== rating)
                : [...prev, rating]
        );
    }, []);

    const clearFilters = useCallback(() => {
        setSelectedCategories([]);
        setPriceRange([0, 100000]);
        setSelectedRatings([]);
        setAvailabilityFilter("all");
        setSortBy("newest");
        setSearchQuery("");
    }, []);

    const activeFiltersCount = useMemo(() => {
        let count = 0;
        if (selectedCategories.length > 0) count++;
        if (priceRange[0] > 0 || priceRange[1] < 100000) count++;
        if (selectedRatings.length > 0) count++;
        if (availabilityFilter !== "all") count++;
        if (searchQuery) count++;
        return count;
    }, [selectedCategories, priceRange, selectedRatings, availabilityFilter, searchQuery]);

    return {
        selectedCategories,
        setSelectedCategories,
        toggleCategory,
        priceRange,
        setPriceRange,
        selectedRatings,
        setSelectedRatings,
        toggleRating,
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
