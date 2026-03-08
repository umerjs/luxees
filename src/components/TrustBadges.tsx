import { Shield, Truck, RefreshCw, CreditCard } from "lucide-react";

export const TrustBadges = () => {
  const badges = [
    { icon: Truck, title: "Free Shipping", description: "Orders over PKR 5,000" },
    { icon: RefreshCw, title: "Easy Returns", description: "30-day policy" },
    { icon: Shield, title: "Secure Checkout", description: "100% protected" },
    { icon: CreditCard, title: "Flexible Payment", description: "All cards accepted" },
  ];

  return (
    <section className="border-y border-border/40 py-4 sm:py-6 bg-card/50">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6">
          {badges.map((badge, index) => {
            const Icon = badge.icon;
            return (
              <div
                key={index}
                className="flex items-center gap-3 p-2 sm:p-3"
              >
                <div className="flex-shrink-0 p-2 rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-xs sm:text-sm text-foreground leading-tight">{badge.title}</h3>
                  <p className="text-[10px] sm:text-xs text-muted-foreground leading-tight">{badge.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
