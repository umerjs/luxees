import { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

interface ProductGridProps {
  children: ReactNode;
  className?: string;
}

/**
 * ProductGrid — Responsive Grid Layout for Product Cards
 * 
 * Mobile-first responsive grid using design system breakpoints:
 * - Mobile: 1 column
 * - xs (475px): 2 columns
 * - sm (640px): 2 columns
 * - lg (1024px): 3 columns
 * - xl (1280px): 4 columns
 */
export const ProductGrid = ({ children, className }: ProductGridProps) => {
  return (
    <div
      className={cn(
        "grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6",
        "section-container",
        className
      )}
    >
      {children}
    </div>
  );
};

/**
 * Usage Example:
 * 
 * <ProductGrid>
 *   {products.map((product) => (
 *     <ProductCard key={product.id} {...product} />
 *   ))}
 * </ProductGrid>
 */
