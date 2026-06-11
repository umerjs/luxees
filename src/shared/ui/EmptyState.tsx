import { LucideIcon } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
  iconClassName?: string;
}

export const EmptyState = ({
  icon: Icon,
  title,
  description,
  action,
  className,
  iconClassName,
}: EmptyStateProps) => {
  return (
    <div
      className={cn(
        "animate-fade-in flex flex-col items-center justify-center py-20 px-8",
        className,
      )}
    >
      <div className="luxury-card rounded-2xl p-12 text-center max-w-sm mx-auto shadow-[var(--shadow-lg)]">
        {Icon && (
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent mb-6">
            <Icon
              className={cn("h-8 w-8 text-primary opacity-60", iconClassName)}
              aria-hidden="true"
            />
          </div>
        )}

        <h3 className="font-display text-3xl font-semibold text-foreground mb-3">
          {title}
        </h3>

        <p className="font-sans text-sm text-muted-foreground leading-relaxed mb-8">
          {description}
        </p>

        {action && (
          <Button
            onClick={action.onClick}
            className="btn-primary rounded-full px-8 py-3 animate-scale-in"
          >
            {action.label}
          </Button>
        )}
      </div>
    </div>
  );
};
