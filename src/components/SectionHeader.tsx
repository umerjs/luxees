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
    <div className="flex flex-col items-center text-center gap-1 mb-8">
      <div className="flex items-center gap-2">
        {Icon && <Icon className={`h-5 w-5 ${iconClassName}`} />}
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground leading-tight">
          {title}
        </h2>
      </div>
      {subtitle && (
        <p className="text-sm md:text-base text-muted-foreground">
          {subtitle}
        </p>
      )}
      {viewAllLink && (
        <Link
          to={viewAllLink}
          className="flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary/80 transition-colors group mt-2"
        >
          {viewAllLabel}
          <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      )}
    </div>
  );
};
