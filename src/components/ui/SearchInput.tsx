import * as React from "react";
import { Search, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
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
        ref
    ) => {
        const [isFocused, setIsFocused] = React.useState(false);

        const glowClasses = {
            amber: "from-amber-500/20 to-orange-500/20",
            blue: "from-blue-500/20 to-indigo-500/20",
            pink: "from-pink-500/20 to-rose-500/20",
            default: "from-amber-500/10 via-pink-500/10 to-purple-500/10",
        };

        const variantClasses = {
            default: "bg-background border-border",
            glass: "bg-white/40 backdrop-blur-md border-white/60",
            premium: "bg-background border-transparent",
        };

        return (
            <div className={cn("relative group w-full", containerClassName)}>
                {/* Animated Glow Backdrop */}
                <AnimatePresence>
                    {isFocused && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            className={cn(
                                "absolute -inset-0.5 bg-gradient-to-r rounded-2xl blur-md -z-10 transition-all duration-300",
                                glowClasses[glowColor]
                            )}
                        />
                    )}
                </AnimatePresence>

                <div
                    className={cn(
                        "relative flex items-center rounded-xl overflow-hidden transition-all duration-300",
                        variantClasses[variant],
                        isFocused ? "shadow-lg border-primary/20 ring-1 ring-primary/10" : "shadow-sm border",
                        className
                    )}
                >
                    {showIcon && (
                        <div className="pl-4 flex items-center justify-center pointer-events-none">
                            {isLoading ? (
                                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                            ) : (
                                <Search className={cn(
                                    "h-4 w-4 transition-colors duration-300",
                                    isFocused ? "text-primary" : "text-muted-foreground"
                                )} />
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
                            "flex-1 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 h-10 px-3",
                            !showIcon && "pl-4"
                        )}
                        {...props}
                    />

                    <AnimatePresence>
                        {value && (
                            <motion.button
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.8 }}
                                type="button"
                                onClick={(e) => {
                                    e.preventDefault();
                                    onClear?.();
                                }}
                                className="p-2 mr-1 hover:bg-muted rounded-full transition-colors"
                                aria-label="Clear search"
                            >
                                <X className="h-3 w-3 text-muted-foreground" />
                            </motion.button>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        );
    }
);

SearchInput.displayName = "SearchInput";

export { SearchInput };
