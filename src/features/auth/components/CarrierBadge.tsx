import { Loader2 } from "lucide-react";
import type { Operator } from "@/shared/lib/phone";

interface CarrierBadgeProps {
  carrier: Operator | null;
  isChecking: boolean;
}

const CARRIER_STYLES: Record<
  Operator,
  { bg: string; ring: string; label: string }
> = {
  Jazz: {
    bg: "bg-amber-100 dark:bg-amber-900/30",
    ring: "ring-amber-400/30",
    label: "text-amber-700 dark:text-amber-300",
  },
  Zong: {
    bg: "bg-red-100 dark:bg-red-900/30",
    ring: "ring-red-400/30",
    label: "text-red-700 dark:text-red-300",
  },
  Telenor: {
    bg: "bg-sky-100 dark:bg-sky-900/30",
    ring: "ring-sky-400/30",
    label: "text-sky-700 dark:text-sky-300",
  },
  Ufone: {
    bg: "bg-emerald-100 dark:bg-emerald-900/30",
    ring: "ring-emerald-400/30",
    label: "text-emerald-700 dark:text-emerald-300",
  },
};

export const CarrierBadge = ({ carrier, isChecking }: CarrierBadgeProps) => {
  if (isChecking) {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
        <Loader2 className="h-3 w-3 animate-spin" />
        Detecting...
      </span>
    );
  }

  if (!carrier) return null;

  const style = CARRIER_STYLES[carrier];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ring-1 ${style.bg} ${style.ring} ${style.label}`}
    >
      {carrier}
    </span>
  );
};
