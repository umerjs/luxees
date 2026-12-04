"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";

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
    <motion.div
      className="flex flex-col items-center text-center gap-2 mb-10 sm:mb-12"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
    >
      <div className="flex items-center gap-2.5">
        {Icon && (
          <div className="p-1.5 rounded-lg bg-primary/10">
            <Icon className={`h-5 w-5 sm:h-6 sm:w-6 ${iconClassName}`} />
          </div>
        )}
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground leading-tight tracking-tight">
          {title}
        </h2>
      </div>
      {subtitle && (
        <p className="text-sm sm:text-base text-muted-foreground max-w-md">
          {subtitle}
        </p>
      )}
      {viewAllLink && (
        <Link
          href={viewAllLink}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:text-primary/80 transition-colors group mt-1 px-4 py-2 rounded-full bg-primary/5 hover:bg-primary/10"
        >
          {viewAllLabel}
          <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
        </Link>
      )}
    </motion.div>
  );
};
