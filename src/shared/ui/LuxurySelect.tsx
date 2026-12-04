import * as React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { cn } from "@/shared/lib/utils";

interface LuxurySelectOption {
  value: string;
  label: string;
}

interface LuxurySelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: LuxurySelectOption[];
  placeholder?: string;
  className?: string;
  contentClassName?: string;
  width?: string;
  disabled?: boolean;
  "aria-label"?: string;
}

export function LuxurySelect({
  value,
  onValueChange,
  options,
  placeholder = "Select...",
  className,
  contentClassName,
  width = "w-[200px]",
  disabled = false,
  "aria-label": ariaLabel,
}: LuxurySelectProps) {
  return (
    <Select value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectTrigger
        className={cn(
          width,
          "bg-card border border-border text-foreground text-sm font-sans font-medium",
          "rounded-xl px-4 py-2.5 h-auto",
          "hover:bg-accent hover:border-primary/30",
          "focus:ring-2 focus:ring-primary/30 focus:border-primary/50",
          "transition-all duration-200",
          "[&>span]:text-foreground [&_svg]:text-muted-foreground",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          className,
        )}
        aria-label={ariaLabel}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>

      <SelectContent
        className={cn(
          "bg-popover border border-border rounded-xl p-1 overflow-hidden",
          "shadow-[var(--shadow-dropdown)]",
          contentClassName,
        )}
      >
        {options.map((opt) => (
          <SelectItem
            key={opt.value}
            value={opt.value}
            className={cn(
              "text-foreground text-sm font-sans rounded-lg px-3 py-2.5",
              "cursor-pointer transition-colors duration-150",
              "hover:bg-accent hover:text-accent-foreground",
              "focus:bg-accent focus:text-accent-foreground",
              "data-[state=checked]:text-primary data-[state=checked]:font-semibold",
            )}
          >
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
