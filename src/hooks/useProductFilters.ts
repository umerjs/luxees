import { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

export interface FilterState {
    categories: string[];
    priceRange: [number, number];
    ratings: number[];
    availability: string;
    sort: string;
}

export const useProductFilters = () => {
    const [searchParams, setSearchParams] = useSearchParams();

    // Helper to load persistent filters
    const getInitialFilters = useCallback((): FilterState | null => {
        try {
            const saved = localStorage.getItem("luxee_product_filters");
            return saved ? JSON.parse(saved) : null;
        } catch { return null; }
    }, []);

    const initialFilters = useMemo(() => getInitialFilters(), [getInitialFilters]);

    // CATEGORIES
    const [selectedCategories, setSelectedCategories] = useState<string[]>(() => {
        const cat = searchParams.get("category");
        if (cat) return cat.split(",").map(c => {
            // Direct mapping for common slugs, otherwise convert-to-pretty
            const mappings: Record<string, string> = {
                "mens": "Mens",
                "women": "Women",
                "accessories": "Accessories",
                "new-arrivals": "New Arrivals"
            };
            if (mappings[c]) return mappings[c];
            return c.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
        });
        return initialFilters?.categories || [];
    });

    // PRICE - max increased to 5000 to accommodate higher-priced items
    const MAX_PRICE = 5000;
    const [priceRange, setPriceRange] = useState<[number, number]>(() => {
        const min = searchParams.get("min");
        const max = searchParams.get("max");
        if (min || max) return [parseInt(min || "0"), parseInt(max || String(MAX_PRICE))];
        return initialFilters?.priceRange || [0, MAX_PRICE];
    });

    // RATINGS
    const [selectedRatings, setSelectedRatings] = useState<number[]>(() => {
        const ratings = searchParams.get("rating");
        if (ratings) return ratings.split(",").map(Number);
        return initialFilters?.ratings || [];
    });

    // AVAILABILITY
    const [availabilityFilter, setAvailabilityFilter] = useState<string>(() => {
        return searchParams.get("availability") || initialFilters?.availability || "all";
    });

    // SORT
    const [sortBy, setSortBy] = useState(() => {
        return searchParams.get("sort") || initialFilters?.sort || "featured";
    });

    // PERSISTENCE
    useEffect(() => {
        const filtersToSave = {
            categories: selectedCategories,
            priceRange,
            ratings: selectedRatings,
            availability: availabilityFilter,
            sort: sortBy
        };
        localStorage.setItem("luxee_product_filters", JSON.stringify(filtersToSave));
    }, [selectedCategories, priceRange, selectedRatings, availabilityFilter, sortBy]);

    // URL SYNC
    useEffect(() => {
        const newParams = new URLSearchParams(searchParams);

        // Categories
        if (selectedCategories.length > 0) {
            newParams.set("category", selectedCategories.map(c => {
                const mappings: Record<string, string> = {
                    "Mens": "mens",
                    "Women": "women",
                    "Accessories": "accessories",
                    "New Arrivals": "new-arrivals"
                };
                return mappings[c] || c.toLowerCase().replace(/\s+/g, '-');
            }).join(","));
        } else {
            newParams.delete("category");
        }

        // Price
        if (priceRange[0] > 0) newParams.set("min", priceRange[0].toString());
        else newParams.delete("min");
        if (priceRange[1] < 5000) newParams.set("max", priceRange[1].toString());
        else newParams.delete("max");

        // Rating
        if (selectedRatings.length > 0) newParams.set("rating", selectedRatings.join(","));
        else newParams.delete("rating");

        // Availability
        if (availabilityFilter !== "all") newParams.set("availability", availabilityFilter);
        else newParams.delete("availability");

        // Sort
        if (sortBy !== "featured") newParams.set("sort", sortBy);
        else newParams.delete("sort");

        // Sync if changed to avoid unnecessary renders
        const currentString = searchParams.toString();
        const newString = newParams.toString();
        if (currentString !== newString) {
            setSearchParams(newParams, { replace: true });
        }
    }, [selectedCategories, priceRange, selectedRatings, availabilityFilter, sortBy, setSearchParams, searchParams]);

    // HANDLERS
    const toggleCategory = useCallback((category: string) => {
        setSelectedCategories(prev => {
            if (category === "All") return [];
            if (prev.includes(category)) return prev.filter(c => c !== category);
            return [...prev.filter(c => c !== "All"), category];
        });
    }, []);

    const toggleRating = useCallback((rating: number) => {
        setSelectedRatings(prev =>
            prev.includes(rating) ? prev.filter(r => r !== rating) : [...prev, rating]
        );
    }, []);

    const clearFilters = useCallback(() => {
        setSelectedCategories([]);
        setPriceRange([0, 5000]);
        setSelectedRatings([]);
        setAvailabilityFilter("all");
        setSortBy("featured");
    }, []);

    const activeFiltersCount = useMemo(() => {
        return (
            selectedCategories.length +
            selectedRatings.length +
            (availabilityFilter !== "all" ? 1 : 0) +
            (priceRange[0] !== 0 || priceRange[1] !== 5000 ? 1 : 0)
        );
    }, [selectedCategories, selectedRatings, availabilityFilter, priceRange]);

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
        searchQuery: searchParams.get("search") || ""
    };
};
