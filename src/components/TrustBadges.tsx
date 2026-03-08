import { Shield, Truck, RefreshCw, CreditCard } from "lucide-react";
import { motion } from "framer-motion";

const badges = [
  { icon: Truck, title: "Free Shipping", description: "Orders over PKR 5,000" },
  { icon: RefreshCw, title: "Easy Returns", description: "30-day policy" },
  { icon: Shield, title: "Secure Checkout", description: "100% protected" },
  { icon: CreditCard, title: "Flexible Payment", description: "All cards accepted" },
];

export const TrustBadges = () => {
  return (
    <section className="py-6 sm:py-8 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
          {badges.map((badge, index) => {
            const Icon = badge.icon;
            return (
              <motion.div
                key={badge.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
                viewport={{ once: true }}
                className="flex items-center gap-3 p-3 sm:p-4 rounded-xl bg-card border border-border/30 shadow-sm"
              >
                <div className="flex-shrink-0 p-2.5 rounded-xl gradient-primary text-primary-foreground shadow-sm">
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-xs sm:text-sm text-foreground leading-tight">
                    {badge.title}
                  </h3>
                  <p className="text-[10px] sm:text-xs text-muted-foreground leading-tight mt-0.5">
                    {badge.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
