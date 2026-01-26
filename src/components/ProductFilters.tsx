import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import {
    Package,
    Star,
    Check,
    RotateCcw,
    Layers,
    Tag,
    History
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
            <div className="flex items-center justify-between pointer-events-none mb-2">
                <h2 className="text-xl font-display font-bold text-gray-800 flex items-center gap-2">
                    Refinement
                </h2>
                {activeFiltersCount > 0 && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={clearFilters}
                        className="text-amber-600 hover:text-amber-700 hover:bg-amber-50 pointer-events-auto h-9 px-3 text-xs font-semibold rounded-full border border-amber-100"
                    >
                        <RotateCcw className="h-3 w-3 mr-2" />
                        Reset All
                    </Button>
                )}
            </div>

            <Accordion type="multiple" defaultValue={["category", "price", "availability"]} className="w-full space-y-4">

                {/* Categories */}
                <AccordionItem value="category" className="border-none bg-white/40 backdrop-blur-sm rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
                    <AccordionTrigger className="px-5 py-5 hover:no-underline hover:bg-white/40 transition-colors">
                        <span className="flex items-center gap-2 font-display text-base font-semibold text-gray-800">
                            <Layers className="h-4 w-4 text-amber-500" />
                            Collections
                        </span>
                    </AccordionTrigger>
                    <AccordionContent className="px-5 pb-5">
                        <div className="space-y-1.5">
                            {categories.map((cat) => (
                                <div
                                    key={cat}
                                    onClick={() => toggleCategory(cat)}
                                    className={cn(
                                        "flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all duration-200 group",
                                        selectedCategories.includes(cat) || (cat === "All" && selectedCategories.length === 0)
                                            ? "bg-amber-50 text-amber-900 border border-amber-100 shadow-sm"
                                            : "hover:bg-white/50 text-gray-600 border border-transparent"
                                    )}
                                >
                                    <span className="font-medium text-sm">{cat}</span>
                                    {(selectedCategories.includes(cat) || (cat === "All" && selectedCategories.length === 0)) && (
                                        <motion.div
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            className="bg-amber-500 rounded-full p-0.5 shadow-sm"
                                        >
                                            <Check className="h-3 w-3 text-white" />
                                        </motion.div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </AccordionContent>
                </AccordionItem>

                {/* Price Range */}
                <AccordionItem value="price" className="border-none bg-white/40 backdrop-blur-sm rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
                    <AccordionTrigger className="px-5 py-5 hover:no-underline hover:bg-white/40 transition-colors">
                        <span className="flex items-center gap-2 font-display text-base font-semibold text-gray-800">
                            <Tag className="h-4 w-4 text-pink-500" />
                            Price Range
                        </span>
                    </AccordionTrigger>
                    <AccordionContent className="px-5 pb-7 pt-2">
                        <div className="space-y-6">
                            <Slider
                                min={0}
                                max={1000}
                                step={10}
                                value={priceRange}
                                onValueChange={(value) => setPriceRange(value as [number, number])}
                                className="py-4"
                            />
                            <div className="flex items-center justify-between gap-4">
                                <div className="bg-white/60 px-4 py-2.5 rounded-xl border border-white shadow-sm w-24 text-center">
                                    <span className="text-[10px] uppercase tracking-wider text-gray-400 block text-left mb-0.5">Min</span>
                                    <span className="font-bold text-gray-800 text-sm">${priceRange[0]}</span>
                                </div>
                                <div className="h-[1px] flex-1 bg-gray-200" />
                                <div className="bg-white/60 px-4 py-2.5 rounded-xl border border-white shadow-sm w-24 text-center">
                                    <span className="text-[10px] uppercase tracking-wider text-gray-400 block text-left mb-0.5">Max</span>
                                    <span className="font-bold text-gray-800 text-sm">${priceRange[1]}</span>
                                </div>
                            </div>
                        </div>
                    </AccordionContent>
                </AccordionItem>

                {/* Availability */}
                <AccordionItem value="availability" className="border-none bg-white/40 backdrop-blur-sm rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
                    <AccordionTrigger className="px-5 py-5 hover:no-underline hover:bg-white/40 transition-colors">
                        <span className="flex items-center gap-2 font-display text-base font-semibold text-gray-800">
                            <Package className="h-4 w-4 text-green-600" />
                            Stock Level
                        </span>
                    </AccordionTrigger>
                    <AccordionContent className="px-5 pb-5">
                        <div className="flex flex-col gap-2">
                            {[
                                { id: 'all', label: 'Entire Collection', icon: Layers },
                                { id: 'in-stock', label: 'Available Now', icon: Check },
                                { id: 'out-of-stock', label: 'Awaiting Arrival', icon: History }
                            ].map((option) => (
                                <div
                                    key={option.id}
                                    className={cn(
                                        "flex items-center gap-3 p-3.5 rounded-xl cursor-pointer transition-all border",
                                        availabilityFilter === option.id
                                            ? "bg-green-50/50 border-green-100 text-green-900 shadow-sm"
                                            : "hover:bg-white/50 border-transparent text-gray-600"
                                    )}
                                    onClick={() => setAvailabilityFilter(option.id)}
                                >
                                    <div className={cn(
                                        "h-5 w-5 rounded-full border-2 flex items-center justify-center transition-colors shadow-sm",
                                        availabilityFilter === option.id
                                            ? "border-green-500 bg-green-500"
                                            : "border-gray-200 bg-white"
                                    )}>
                                        {availabilityFilter === option.id && <Check className="h-3 w-3 text-white" />}
                                    </div>
                                    <span className="text-sm font-medium">{option.label}</span>
                                </div>
                            ))}
                        </div>
                    </AccordionContent>
                </AccordionItem>

                {/* Ratings */}
                <AccordionItem value="rating" className="border-none bg-white/40 backdrop-blur-sm rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
                    <AccordionTrigger className="px-5 py-5 hover:no-underline hover:bg-white/40 transition-colors">
                        <span className="flex items-center gap-2 font-display text-base font-semibold text-gray-800">
                            <Star className="h-4 w-4 text-yellow-500" />
                            Guest Rating
                        </span>
                    </AccordionTrigger>
                    <AccordionContent className="px-5 pb-5">
                        <div className="space-y-2">
                            {[5, 4, 3].map((rating) => (
                                <div
                                    key={rating}
                                    onClick={() => toggleRating(rating)}
                                    className={cn(
                                        "flex items-center justify-between p-3.5 rounded-xl cursor-pointer transition-all border",
                                        selectedRatings.includes(rating)
                                            ? "bg-yellow-50/50 border-yellow-100 text-yellow-900 shadow-sm"
                                            : "hover:bg-white/50 border-transparent text-gray-600"
                                    )}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="flex">
                                            {Array.from({ length: 5 }).map((_, i) => (
                                                <Star
                                                    key={i}
                                                    className={cn(
                                                        "h-3.5 w-3.5",
                                                        i < rating ? "fill-yellow-400 text-yellow-400" : "fill-gray-200 text-gray-200"
                                                    )}
                                                />
                                            ))}
                                        </div>
                                        <span className="text-sm font-medium">{rating}.0 & Up</span>
                                    </div>
                                    {selectedRatings.includes(rating) && (
                                        <motion.div
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            className="bg-yellow-400 rounded-full p-0.5 shadow-sm"
                                        >
                                            <Check className="h-3 w-3 text-white" />
                                        </motion.div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </div>
    );
};
