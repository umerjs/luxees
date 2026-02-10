import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export const EmptyState = ({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={cn(
        "flex flex-col items-center justify-center py-16 px-4 text-center bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm rounded-3xl border border-dashed border-slate-200 dark:border-slate-700",
        className
      )}
    >
      {Icon && (
        <div className="p-4 bg-indigo-50 dark:bg-indigo-500/10 rounded-2xl mb-6 ring-8 ring-indigo-50/50 dark:ring-indigo-500/5">
          <Icon className="h-10 w-10 text-indigo-500" />
        </div>
      )}
      <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">
        {title}
      </h3>
      <p className="text-slate-500 dark:text-slate-400 max-w-sm mb-8 leading-relaxed">
        {description}
      </p>
      {action && (
        <Button
          onClick={action.onClick}
          className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-full px-8 py-6 h-auto font-semibold shadow-lg shadow-indigo-600/20 active:scale-95 transition-transform"
        >
          {action.label}
        </Button>
      )}
    </motion.div>
  );
};
