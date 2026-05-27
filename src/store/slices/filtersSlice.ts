import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface FiltersState {
  category: string[];
  minPrice: number;
  maxPrice: number;
  ratings: number[];
  sizes: string[];
  availability: "all" | "in-stock" | "out-of-stock";
  sortBy: string;
  searchQuery: string;
}

const initialState: FiltersState = {
  category: [],
  minPrice: 0,
  maxPrice: 50000,
  ratings: [],
  sizes: [],
  availability: "all",
  sortBy: "newest",
  searchQuery: "",
};

export const filtersSlice = createSlice({
  name: "filters",
  initialState,
  reducers: {
    setCategory: (state, action: PayloadAction<string[]>) => {
      state.category = action.payload;
    },
    setPriceRange: (
      state,
      action: PayloadAction<{ min: number; max: number }>,
    ) => {
      state.minPrice = action.payload.min;
      state.maxPrice = action.payload.max;
    },
    setRatings: (state, action: PayloadAction<number[]>) => {
      state.ratings = action.payload;
    },
    setSizes: (state, action: PayloadAction<string[]>) => {
      state.sizes = action.payload;
    },
    setAvailability: (
      state,
      action: PayloadAction<"all" | "in-stock" | "out-of-stock">,
    ) => {
      state.availability = action.payload;
    },
    setSortBy: (state, action: PayloadAction<string>) => {
      state.sortBy = action.payload;
    },
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
    },
    resetFilters: (state) => {
      state.category = [];
      state.minPrice = 0;
      state.maxPrice = 50000;
      state.ratings = [];
      state.sizes = [];
      state.availability = "all";
      state.sortBy = "newest";
      state.searchQuery = "";
    },
  },
});

export const {
  setCategory,
  setPriceRange,
  setRatings,
  setSizes,
  setAvailability,
  setSortBy,
  setSearchQuery,
  resetFilters,
} = filtersSlice.actions;

export default filtersSlice.reducer;
