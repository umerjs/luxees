import * as React from "react";
import { Search, X, Loader2 } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Input } from "./input";
import { motion, AnimatePresence } from "framer-motion";

export interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  onClear?: () => void;
  isLoading?: boolean;
  showIcon?: boolean;
  variant?: "default" | "glass" | "premium";
  containerClassName?: string;
  glowColor?: "amber" | "blue" | "pink" | "default";
}

const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      className,
      onClear,
      isLoading = false,
      showIcon = true,
      variant = "default",
      containerClassName,
      glowColor = "default",
      value,
      onChange,
      ...props
    },
    ref,
  ) => {
    const [isFocused, setIsFocused] = React.useState(false);

    // Softer, warmer glow options for a "cozy" feel
    const glowClasses = {
      amber: "from-amber-400/30 to-orange-400/20",
      blue: "from-blue-400/30 to-cyan-400/20",
      pink: "from-pink-400/30 to-rose-400/20",
      default: "from-amber-300/20 via-orange-300/10 to-amber-400/20",
    };

    // Refined variants with softer borders and backgrounds
    const variantClasses = {
      default: "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800",
      glass:
        "bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl border-white/40 dark:border-zinc-700/40",
      premium:
        "bg-gradient-to-br from-white to-zinc-50 dark:from-zinc-900 dark:to-zinc-950 border-zinc-200/50 dark:border-zinc-800/50",
    };

    return (
      <div className={cn("relative w-full", containerClassName)}>
        {/* 
          Removed scale animation. 
          Now just a gentle fade-in of a soft blurred glow behind the input.
        */}
        <AnimatePresence>
          {isFocused && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className={cn(
                "absolute -inset-0.5 rounded-2xl blur-xl -z-10",
                "bg-gradient-to-r",
                glowClasses[glowColor],
              )}
            />
          )}
        </AnimatePresence>

        <div
          className={cn(
            "relative flex items-center rounded-2xl transition-all duration-300 ease-out",
            variantClasses[variant],
            isFocused
              ? "shadow-[0_0_0_1px_rgba(var(--primary),0.15)] shadow-xl"
              : "shadow-sm border hover:border-zinc-300 dark:hover:border-zinc-700 hover:shadow-md",
            className,
          )}
        >
          {showIcon && (
            <div className="pl-4 flex items-center justify-center pointer-events-none">
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
              ) : (
                <Search
                  className={cn(
                    "h-4 w-4 transition-colors duration-300",
                    isFocused
                      ? "text-primary"
                      : "text-zinc-400 dark:text-zinc-500",
                  )}
                />
              )}
            </div>
          )}

          <Input
            ref={ref}
            value={value}
            onChange={onChange}
            onFocus={(e) => {
              setIsFocused(true);
              props.onFocus?.(e);
            }}
            onBlur={(e) => {
              setIsFocused(false);
              props.onBlur?.(e);
            }}
            className={cn(
              "flex-1 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 h-11 px-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400",
              !showIcon && "pl-4",
            )}
            {...props}
          />

          <AnimatePresence>
            {value && !isLoading && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  onClear?.();
                }}
                className="p-1.5 mr-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
    );
  },
);

SearchInput.displayName = "SearchInput";

export { SearchInput };
