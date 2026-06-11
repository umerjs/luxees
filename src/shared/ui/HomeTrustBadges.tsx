import { Shield, Truck, RefreshCw, CreditCard } from "lucide-react";

const badges = [
  { icon: Truck, title: "Free Shipping", desc: "Orders over PKR 5,000" },
  { icon: RefreshCw, title: "Easy Returns", desc: "30-day policy" },
  { icon: Shield, title: "Secure Checkout", desc: "100% protected" },
  { icon: CreditCard, title: "Flexible Payment", desc: "All cards accepted" },
];

/** Prominent trust badges section for the Homepage */
export const HomeTrustBadges = () => {
  return (
    <section className="py-10 sm:py-14 bg-muted/20">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {badges.map((badge) => {
            const Icon = badge.icon;
            return (
              <div
                key={badge.title}
                className="flex flex-col items-center text-center gap-3 rounded-2xl border border-border/30 bg-card p-5 sm:p-6 shadow-sm"
              >
                <div className="rounded-xl bg-primary/10 p-3">
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-foreground">
                    {badge.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                    {badge.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
