import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";

export type StatusType =
    | "pending"
    | "processing"
    | "shipped"
    | "delivered"
    | "cancelled"
    | "completed"
    | "paid"
    | "refunded"
    | "active"
    | "inactive";

interface StatusBadgeProps {
    status: string | StatusType;
    className?: string;
}

const statusConfig: Record<string, { label: string; className: string }> = {
    pending: {
        label: "Pending",
        className: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20",
    },
    processing: {
        label: "Processing",
        className: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20",
    },
    shipped: {
        label: "Shipped",
        className: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20",
    },
    out_for_delivery: {
        label: "Out for Delivery",
        className: "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/20",
    },
    delivered: {
        label: "Delivered",
        className: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20",
    },
    completed: {
        label: "Completed",
        className: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20",
    },
    cancelled: {
        label: "Cancelled",
        className: "bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20",
    },
    paid: {
        label: "Paid",
        className: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20",
    },
    refunded: {
        label: "Refunded",
        className: "bg-neutral-100 text-neutral-700 border-neutral-200 dark:bg-muted dark:text-muted-foreground dark:border-border",
    },
    active: {
        label: "Active",
        className: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20",
    },
    inactive: {
        label: "Inactive",
        className: "bg-neutral-100 text-neutral-700 border-neutral-200 dark:bg-muted dark:text-muted-foreground dark:border-border",
    },
};

export const StatusBadge = ({ status, className }: StatusBadgeProps) => {
    const normalizedStatus = status.toLowerCase();
    const config = statusConfig[normalizedStatus] || {
        label: status,
        className: "bg-neutral-100 text-neutral-700 border-neutral-200 dark:bg-muted dark:text-muted-foreground dark:border-border",
    };

    return (
        <Badge
            variant="outline"
            className={cn(
                "px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider transition-all border",
                config.className,
                className
            )}
        >
            {config.label}
        </Badge>
    );
};
