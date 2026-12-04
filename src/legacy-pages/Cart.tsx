"use client";

import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { Button } from "@/shared/ui/button";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCart } from "@/app/providers/CartContext";
import { formatCurrency } from "@/shared/lib/utils";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { EmptyState } from "@/shared/ui/EmptyState";
import { CartSkeleton } from "@/entities/product/ui/ProductSkeleton";
import { SEOHead } from "@/shared/ui/SEOHead";
import { Badge } from "@/shared/ui/badge";
import { ProductRecommendations } from "@/features/products/components/ProductRecommendations";
import { getEffectiveUnitPrice } from "@/entities/product/lib/price";

const Cart = () => {
  const router = useRouter();
  const navigate = (path: string) => router.push(path);
  const {
    cartItems,
    loading,
    updateQuantity,
    removeFromCart,
    cartTotal: subtotal,
    cartCount,
  } = useCart();

  const total = subtotal;

  const handleCheckout = () => {
    navigate("/checkout");
  };

  if (loading) {
    return (
      <div className="page-wrapper">
        <Navigation />
        <CartSkeleton />
        <Footer />
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <SEOHead
        title="Your Shopping Collection | LUXE"
        description="Review and manage your curated selection of luxury fashion pieces before proceeding to secure checkout."
      />
      <Navigation />

      <main className="container mx-auto px-4 py-10 md:py-12 flex-1">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-end gap-4 mb-10 md:mb-12"
        >
          <div className="p-4 gradient-primary rounded-2xl shadow-sm">
            <ShoppingBag className="h-7 w-7 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-4xl md:text-5xl font-display font-bold tracking-tight text-foreground">
              Your Collection
            </h1>
            <p className="text-muted-foreground font-medium mt-1">
              {cartCount} exquisite {cartCount === 1 ? "piece" : "pieces"}{" "}
              curated
            </p>
          </div>
        </motion.div>

        {cartItems.length === 0 ? (
          <div className="py-20">
            <EmptyState
              icon={ShoppingBag}
              title="Your Bag is Waiting"
              description="It seems you haven't discovered any treasures yet. Our latest collection is just a click away."
              action={{
                label: "Discover Collection",
                onClick: () => navigate("/products"),
              }}
            />
          </div>
        ) : (
          /* Fixed grid: items left (2fr), summary right (1fr) */
          <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-10 lg:gap-12 items-start">
            {/* Cart Items Column */}
            <div className="space-y-4">
              <AnimatePresence mode="popLayout">
                {cartItems.map((item) => {
                  if (!item.product) return null;
                  const itemPrice = getEffectiveUnitPrice(
                    item.product,
                    item.variant,
                  );
                  const itemTotal = itemPrice * item.quantity;

                  return (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20, scale: 0.95 }}
                      transition={{ duration: 0.3 }}
                      className="flex gap-4 sm:gap-6 p-4 sm:p-6 bg-card border border-border rounded-2xl sm:rounded-3xl shadow-sm hover:shadow-md hover:border-border/80 transition-all group overflow-hidden"
                    >
                      {/* Product image */}
                      <div className="w-24 h-32 sm:w-32 sm:h-44 overflow-hidden rounded-xl sm:rounded-2xl bg-muted shrink-0 border border-border shadow-inner">
                        <img
                          src={item.product.image_url || "/placeholder.svg"}
                          alt={item.product.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                          loading="lazy"
                        />
                      </div>

                      <div className="flex-1 flex flex-col justify-between py-1 min-w-0">
                        <div className="space-y-2">
                          <div className="flex justify-between items-start gap-3">
                            <h3 className="font-bold text-base sm:text-xl text-foreground group-hover:text-primary transition-colors uppercase tracking-tight line-clamp-2">
                              {item.product.name}
                            </h3>
                            <p className="font-bold text-base sm:text-xl text-primary shrink-0">
                              {formatCurrency(itemTotal)}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <Badge
                              variant="outline"
                              className="rounded-full px-3 py-1 bg-muted/60 border-border text-xs text-muted-foreground"
                            >
                              {item.product.category || "Collection"}
                            </Badge>
                            {item.variant?.size && (
                              <Badge
                                variant="outline"
                                className="rounded-full px-3 py-1 bg-primary/10 border-primary/20 text-xs text-primary"
                              >
                                Size: {item.variant.size}
                              </Badge>
                            )}
                          </div>

                          <p className="text-sm text-muted-foreground">
                            Unit Price: {formatCurrency(itemPrice)}
                          </p>
                        </div>

                        <div className="flex items-center justify-between mt-auto pt-3">
                          {/* Quantity stepper */}
                          <div className="flex items-center bg-muted rounded-xl p-1 border border-border">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 sm:h-9 sm:w-9 hover:bg-background rounded-lg transition-colors"
                              onClick={async () => {
                                try {
                                  await updateQuantity(
                                    item.id,
                                    item.quantity - 1,
                                  );
                                } catch {
                                  toast.error("Failed to update quantity");
                                }
                              }}
                              disabled={item.quantity <= 1}
                            >
                              <Minus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            </Button>
                            <span className="w-10 sm:w-12 text-center font-bold text-sm sm:text-base">
                              {item.quantity}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 sm:h-9 sm:w-9 hover:bg-background rounded-lg transition-colors"
                              onClick={async () => {
                                try {
                                  await updateQuantity(
                                    item.id,
                                    item.quantity + 1,
                                  );
                                } catch {
                                  toast.error("Failed to update quantity");
                                }
                              }}
                            >
                              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            </Button>
                          </div>

                          {/* Remove */}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl transition-all"
                            onClick={async () => {
                              try {
                                await removeFromCart(item.id);
                              } catch {
                                toast.error("Failed to remove item");
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4 mr-1.5" />
                            <span className="font-bold uppercase tracking-widest text-[10px]">
                              Remove
                            </span>
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Order Summary — sticky sidebar */}
            <div className="lg:sticky lg:top-24">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-card border border-border rounded-[28px]  sm:rounded-4xl p-6 sm:p-8 shadow-xl"
              >
                <div className="flex items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-display font-bold text-foreground">
                      Summary
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Review totals before confirming.
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-muted-foreground">
                    {cartItems.length}{" "}
                    {cartItems.length === 1 ? "item" : "items"}
                  </span>
                </div>

                <div className="space-y-4 mb-8">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground font-medium">
                      Subtotal
                    </span>
                    <span className="font-bold text-lg text-foreground">
                      {formatCurrency(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground font-medium">
                      Delivery
                    </span>
                    <span className="text-sm font-semibold text-primary">
                      Calculated at checkout
                    </span>
                  </div>
                  <div className="h-px bg-border my-2" />
                  <div className="flex justify-between items-end pt-2">
                    <span className="font-bold text-xl tracking-tighter text-foreground">
                      Grand Total
                    </span>
                    <span className="font-display font-bold text-2xl sm:text-3xl text-primary">
                      {formatCurrency(total)}
                    </span>
                  </div>
                </div>

                <Button
                  size="lg"
                  className="w-full h-14 sm:h-16 rounded-2xl gradient-primary text-primary-foreground text-base sm:text-lg font-bold shadow-sm hover:shadow-md transition-all duration-200 active:scale-[0.98] border-0"
                  onClick={handleCheckout}
                >
                  Confirm Selection
                  <ArrowRight className="ml-3 h-5 w-5 sm:h-6 sm:w-6" />
                </Button>

                <div className="mt-6 flex flex-col items-center gap-3 text-xs text-muted-foreground">
                  {subtotal >= 5000 ? (
                    <p className="text-center text-primary font-semibold">
                      🎁 Free delivery on this order (over PKR 5,000)
                    </p>
                  ) : (
                    <p className="text-center">
                      Delivery cost calculated at checkout.
                    </p>
                  )}
                  <div className="flex items-center gap-3 uppercase tracking-[0.2em]">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                    <span>Secure Encryption</span>
                    <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                    <span>Premium Packaging</span>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        )}

        {/* Cross-sell */}
        {cartItems.length > 0 && (
          <>
            <ProductRecommendations type="trending" limit={6} />
            <ProductRecommendations type="recently-viewed" limit={4} />
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Cart;
