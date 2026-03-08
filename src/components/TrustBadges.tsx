import { Shield, Truck, RefreshCw, CreditCard } from "lucide-react";

const badges = [
  { icon: Truck, title: "Free Shipping", desc: "Orders over PKR 5,000" },
  { icon: RefreshCw, title: "Easy Returns", desc: "30-day policy" },
  { icon: Shield, title: "Secure Checkout", desc: "100% protected" },
  { icon: CreditCard, title: "Flexible Payment", desc: "All cards accepted" },
];

/** Compact inline trust badges for Product Detail pages */
export const TrustBadges = () => {
  return (
    <div className="grid grid-cols-2 gap-3">
      {badges.map((badge) => {
        const Icon = badge.icon;
        return (
          <div
            key={badge.title}
            className="flex items-center gap-2.5 rounded-xl border border-border/40 bg-muted/30 px-3 py-2.5"
          >
            <div className="flex-shrink-0 rounded-lg bg-primary/10 p-2">
              <Icon className="h-4 w-4 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground leading-tight truncate">
                {badge.title}
              </p>
              <p className="text-[10px] text-muted-foreground leading-tight mt-0.5 truncate">
                {badge.desc}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
