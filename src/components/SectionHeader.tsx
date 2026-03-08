import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface SectionHeaderProps {
  icon?: LucideIcon;
  iconClassName?: string;
  title: string;
  subtitle?: string;
  viewAllLink?: string;
  viewAllLabel?: string;
}

export const SectionHeader = ({
  icon: Icon,
  iconClassName = "text-primary",
  title,
  subtitle,
  viewAllLink,
  viewAllLabel = "View All",
}: SectionHeaderProps) => {
  return (
    <div className="flex items-start justify-between gap-4 mb-8">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="mt-1">
            <Icon className={`h-5 w-5 ${iconClassName}`} />
          </div>
        )}
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-foreground leading-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-sm md:text-base text-muted-foreground mt-1">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {viewAllLink && (
        <Link
          to={viewAllLink}
          className="flex-shrink-0 flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary/80 transition-colors group mt-1"
        >
          {viewAllLabel}
          <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      )}
    </div>
  );
};
