/**
 * Luxury UI Components — Barrel Export
 * 
 * Import all redesigned luxury components from a single location
 */

// Core Components
export { ProductCard } from "./ProductCard";
export { ProductGrid } from "./ProductGrid";
export { EmptyState } from "./EmptyState";

// UI Components
export { LuxurySelect } from "./ui/LuxurySelect";
export { Badge } from "./ui/badge";
export { Button } from "./ui/button";
export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "./ui/card";
export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
} from "./ui/select";

// Typography
export { typography } from "@/lib/typography";

/**
 * Usage:
 * 
 * import { 
 *   ProductCard, 
 *   ProductGrid, 
 *   EmptyState, 
 *   LuxurySelect,
 *   typography 
 * } from "@/components/luxury";
 */
