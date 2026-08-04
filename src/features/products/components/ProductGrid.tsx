import { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

interface ProductGridProps {
  children: ReactNode;
  className?: string;
}

export const ProductGrid = ({ children, className }: ProductGridProps) => {
  return (
    <div
      className={cn(
        "grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6",
        "section-container",
        className,
      )}
    >
      {children}
    </div>
  );
};

