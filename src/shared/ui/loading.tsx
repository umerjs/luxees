import { memo } from "react";
import { cn } from "@/shared/lib/utils";

/**
 * Luxurious brand-themed page loader with animated logo
 */
export const PageLoader = memo(() => {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="flex flex-col items-center gap-6">
        {/* Animated Logo Ring */}
        <div className="relative w-20 h-20">
          {/* Outer spinning ring with gradient */}
          <div
            className="absolute inset-0 rounded-full border-4 border-transparent bg-linear-to-r from-primary via-accent to-primary bg-[length:300%_100%] animate-gradient-x"
            style={{
              mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
              maskComposite: "xor",
              WebkitMaskComposite: "xor",
              padding: "4px",
            }}
          />

          {/* Inner pulsing circle */}
          <div className="absolute inset-3 rounded-full bg-linear-to-br from-primary/20 to-accent/20 animate-pulse" />

          {/* Center brand icon */}
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl font-display font-bold text-gradient animate-pulse">
              L
            </span>
          </div>

          {/* Orbiting dot */}
          <div className="absolute inset-0 animate-spin-slow">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 w-2 h-2 rounded-full bg-primary shadow-lg shadow-primary/50" />
          </div>
        </div>

        {/* Loading text with shimmer */}
        <div className="text-center space-y-2">
          <p className="text-sm font-medium text-muted-foreground animate-pulse">
            Loading your experience
          </p>
          <div className="flex items-center justify-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce-delay-0" />
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce-delay-1" />
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce-delay-2" />
          </div>
        </div>
      </div>
    </div>
  );
});

PageLoader.displayName = "PageLoader";

/**
 * Minimal inline spinner for buttons and small areas
 */
export const Spinner = memo(
  ({
    size = "md",
    className,
  }: {
    size?: "sm" | "md" | "lg";
    className?: string;
  }) => {
    const sizeClasses = {
      sm: "w-4 h-4 border-2",
      md: "w-6 h-6 border-2",
      lg: "w-8 h-8 border-3",
    };

    return (
      <div
        className={cn(
          "rounded-full border-primary/30 border-t-primary animate-spin",
          sizeClasses[size],
          className,
        )}
      />
    );
  },
);

Spinner.displayName = "Spinner";

/**
 * Full screen spinner loader
 */
export const SpinnerLoader = memo(() => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        <div className="w-12 h-12 rounded-full border-3 border-muted animate-pulse" />
        <div className="absolute inset-0 w-12 h-12 rounded-full border-3 border-transparent border-t-primary border-r-primary/50 animate-spin" />
      </div>
    </div>
  </div>
));

SpinnerLoader.displayName = "SpinnerLoader";

/**
 * Skeleton shimmer effect for content placeholders
 */
export const SkeletonShimmer = memo(
  ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
    <div
      className={cn(
        "relative overflow-hidden rounded-md bg-muted/60",
        "before:absolute before:inset-0",
        "before:translate-x-[-100%]",
        "before:animate-shimmer",
        "before:bg-linear-to-r",
        "before:from-transparent before:via-white/20 before:to-transparent",
        className,
      )}
      {...props}
    />
  ),
);

SkeletonShimmer.displayName = "SkeletonShimmer";

/**
 * Product card loading skeleton
 */
export const ProductCardSkeleton = memo(() => (
  <div className="rounded-2xl overflow-hidden bg-card border border-border/50 shadow-sm">
    {/* Image skeleton */}
    <SkeletonShimmer className="aspect-square w-full" />

    {/* Content skeleton */}
    <div className="p-4 space-y-3">
      {/* Title */}
      <SkeletonShimmer className="h-5 w-3/4 rounded" />

      {/* Category */}
      <SkeletonShimmer className="h-4 w-1/2 rounded" />

      {/* Price and button row */}
      <div className="flex items-center justify-between pt-2">
        <SkeletonShimmer className="h-6 w-20 rounded" />
        <SkeletonShimmer className="h-9 w-24 rounded-lg" />
      </div>
    </div>
  </div>
));

ProductCardSkeleton.displayName = "ProductCardSkeleton";

/**
 * Product grid loading skeleton
 */
export const ProductGridSkeleton = memo(
  ({ count = 12 }: { count?: number }) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="animate-fade-in"
          style={{ animationDelay: `${i * 50}ms` }}
        >
          <ProductCardSkeleton />
        </div>
      ))}
    </div>
  ),
);

ProductGridSkeleton.displayName = "ProductGridSkeleton";

/**
 * Table row loading skeleton
 */
export const TableRowSkeleton = memo(() => (
  <tr className="border-t border-border/50">
    <td className="py-4 px-4">
      <div className="flex items-center gap-3">
        <SkeletonShimmer className="w-12 h-12 rounded-lg" />
        <div className="space-y-2">
          <SkeletonShimmer className="h-4 w-32 rounded" />
          <SkeletonShimmer className="h-3 w-20 rounded" />
        </div>
      </div>
    </td>
    <td className="py-4 px-4">
      <SkeletonShimmer className="h-6 w-20 rounded-full" />
    </td>
    <td className="py-4 px-4">
      <SkeletonShimmer className="h-4 w-16 rounded" />
    </td>
    <td className="py-4 px-4">
      <SkeletonShimmer className="h-4 w-20 rounded" />
    </td>
    <td className="py-4 px-4">
      <div className="flex items-center justify-end gap-2">
        <SkeletonShimmer className="h-8 w-8 rounded-lg" />
        <SkeletonShimmer className="h-8 w-8 rounded-lg" />
      </div>
    </td>
  </tr>
));

TableRowSkeleton.displayName = "TableRowSkeleton";

/**
 * Admin table loading skeleton
 */
export const TableSkeleton = memo(({ rows = 10 }: { rows?: number }) => (
  <div className="rounded-xl overflow-hidden bg-card border border-border/50">
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="bg-muted/30">
          <tr>
            {[24, 20, 16, 16, 20].map((width, i) => {
              const wClass =
                width === 24 ? "w-24" : width === 20 ? "w-20" : "w-16";
              return (
                <th key={i} className="text-left py-4 px-4">
                  <SkeletonShimmer className={`h-4 ${wClass} rounded`} />
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <TableRowSkeleton key={i} />
          ))}
        </tbody>
      </table>
    </div>
  </div>
));

TableSkeleton.displayName = "TableSkeleton";

/**
 * Content block loading skeleton
 */
export const ContentBlockSkeleton = memo(() => (
  <div className="space-y-4 animate-fade-in">
    <SkeletonShimmer className="h-8 w-2/3 rounded" />
    <div className="space-y-2">
      <SkeletonShimmer className="h-4 w-full rounded" />
      <SkeletonShimmer className="h-4 w-full rounded" />
      <SkeletonShimmer className="h-4 w-4/5 rounded" />
    </div>
  </div>
));

ContentBlockSkeleton.displayName = "ContentBlockSkeleton";

/**
 * Card loading skeleton
 */
export const CardSkeleton = memo(({ className }: { className?: string }) => (
  <div
    className={cn(
      "rounded-xl overflow-hidden bg-card border border-border/50 p-6",
      className,
    )}
  >
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <SkeletonShimmer className="w-12 h-12 rounded-full" />
        <div className="space-y-2 flex-1">
          <SkeletonShimmer className="h-5 w-1/3 rounded" />
          <SkeletonShimmer className="h-4 w-1/4 rounded" />
        </div>
      </div>
      <SkeletonShimmer className="h-20 w-full rounded-lg" />
    </div>
  </div>
));

CardSkeleton.displayName = "CardSkeleton";

/**
 * Stat card loading skeleton for dashboards
 */
export const StatCardSkeleton = memo(() => (
  <div className="rounded-xl bg-card border border-border/50 p-6 space-y-3">
    <div className="flex items-center justify-between">
      <SkeletonShimmer className="h-4 w-24 rounded" />
      <SkeletonShimmer className="h-8 w-8 rounded-lg" />
    </div>
    <SkeletonShimmer className="h-8 w-20 rounded" />
    <SkeletonShimmer className="h-3 w-16 rounded" />
  </div>
));

StatCardSkeleton.displayName = "StatCardSkeleton";

/**
 * Inline loading indicator with text
 */
export const InlineLoader = memo(
  ({ text = "Loading..." }: { text?: string }) => (
    <div className="flex items-center gap-2 text-muted-foreground">
      <Spinner size="sm" />
      <span className="text-sm">{text}</span>
    </div>
  ),
);

InlineLoader.displayName = "InlineLoader";

/**
 * Button loading state
 */
export const ButtonLoader = memo(({ className }: { className?: string }) => (
  <div className={cn("flex items-center gap-2", className)}>
    <Spinner size="sm" className="border-current border-t-current/30" />
    <span>Loading...</span>
  </div>
));

ButtonLoader.displayName = "ButtonLoader";

/**
 * Image loading skeleton with aspect ratio
 */
export const ImageSkeleton = memo(
  ({
    aspectRatio = "square",
    className,
  }: {
    aspectRatio?: "square" | "video" | "portrait";
    className?: string;
  }) => {
    const aspectClasses = {
      square: "aspect-square",
      video: "aspect-video",
      portrait: "aspect-[3/4]",
    };

    return (
      <SkeletonShimmer
        className={cn(
          aspectClasses[aspectRatio],
          "w-full rounded-lg",
          className,
        )}
      />
    );
  },
);

ImageSkeleton.displayName = "ImageSkeleton";

export default PageLoader;
