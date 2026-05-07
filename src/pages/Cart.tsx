import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import {
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ArrowRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCart } from "@/hooks/useCart";
import { formatCurrency } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { EmptyState } from "@/components/EmptyState";
import { CartSkeleton } from "@/components/ProductSkeleton";
import { SEOHead } from "@/components/SEOHead";
import { Badge } from "@/components/ui/badge";
import { TrendingProducts } from "@/components/TrendingProducts";
import { RecentlyViewedProducts } from "@/components/RecentlyViewedProducts";

const Cart = () => {
  const navigate = useNavigate();
  const {
    cartItems,
    loading,
    updateQuantity,
    removeFromCart,
    cartTotal: subtotal,
    cartCount,
  } = useCart();

  const shipping = 0;
  const total = subtotal;

  const handleCheckout = () => {
    navigate("/checkout");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
        <Navigation />
        <CartSkeleton />
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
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
          <div className="p-4 bg-amber-600 text-white rounded-2xl shadow-lg shadow-amber-600/20">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-4xl md:text-5xl font-display font-bold tracking-tight">
              Your Collection
            </h1>
            <p className="text-slate-500 font-medium mt-1">
              {cartCount} exquisite {cartCount === 1 ? "piece" : "pieces"} curated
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
          <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-10 lg:gap-12">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-6">
              <AnimatePresence mode="popLayout">
                {cartItems.map((item, index) => {
                  if (!item.product) return null;
                  const itemPrice =
                    (Number(item.product.price) || 0) +
                    (Number(item.variant?.price_adjustment) || 0);
                  const itemTotal = itemPrice * item.quantity;

                  return (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20, scale: 0.95 }}
                      transition={{ duration: 0.3 }}
                      className="flex gap-6 p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm hover:shadow-md transition-all group overflow-hidden relative"
                    >
                      <div className="w-32 h-44 overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800 flex-shrink-0 border border-slate-100 dark:border-slate-700 shadow-inner">
                        <img
                          src={item.product.image_url || "/placeholder.png"}
                          alt={item.product.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                          loading="lazy"
                        />
                      </div>

                      <div className="flex-1 flex flex-col justify-between py-1">
                        <div className="space-y-2">
                          <div className="flex justify-between items-start gap-4">
                            <h3 className="font-bold text-xl text-slate-900 dark:text-white group-hover:text-amber-600 transition-colors uppercase tracking-tight line-clamp-1">
                              {item.product.name}
                            </h3>
                            <p className="font-bold text-xl text-amber-600">
                              {formatCurrency(itemTotal)}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <Badge
                              variant="outline"
                              className="rounded-full px-3 py-1 bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-xs text-slate-500"
                            >
                              {item.product.category || "Collection"}
                            </Badge>
                            {item.variant?.size && (
                              <Badge
                                variant="outline"
                                className="rounded-full px-3 py-1 bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-800 text-xs text-amber-600"
                              >
                                Size: {item.variant.size}
                              </Badge>
                            )}
                          </div>

                          <p className="text-sm text-slate-400 font-medium">
                            Unit Price: {formatCurrency(itemPrice)}
                          </p>
                        </div>

                        <div className="flex items-center justify-between mt-auto">
                          <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl p-1 border border-slate-200 dark:border-slate-700">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-9 w-9 hover:bg-white dark:hover:bg-slate-700 rounded-lg transition-colors"
                              onClick={() =>
                                updateQuantity(item.id, item.quantity - 1)
                              }
                              disabled={item.quantity <= 1}
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                            <span className="w-12 text-center font-bold text-base">
                              {item.quantity}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-9 w-9 hover:bg-white dark:hover:bg-slate-700 rounded-lg transition-colors"
                              onClick={() =>
                                updateQuantity(item.id, item.quantity + 1)
                              }
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>

                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-all"
                            onClick={() => removeFromCart(item.id)}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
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

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[32px] p-8 sticky top-24 shadow-xl shadow-slate-200/50 dark:shadow-none"
              >
                <div className="flex items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-2xl font-display font-bold">Summary</h2>
                    <p className="text-sm text-slate-500 mt-1">
                      Review totals before confirming your selection.
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-slate-500">
                    {cartItems.length} {cartItems.length === 1 ? "item" : "items"}
                  </span>
                </div>

                <div className="space-y-5 mb-8">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Subtotal</span>
                    <span className="font-bold text-lg">
                      {formatCurrency(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Delivery</span>
                    <span className="font-bold text-lg">
                      <span className="text-amber-600 font-bold">
                        Calculated at checkout
                      </span>
                    </span>
                  </div>
                  <div className="h-px bg-slate-100 dark:bg-slate-800 my-2" />
                  <div className="flex justify-between items-end pt-2">
                    <span className="font-bold text-2xl tracking-tighter">
                      Grand Total
                    </span>
                    <span className="font-display font-bold text-3xl text-amber-600">
                      {formatCurrency(total)}
                    </span>
                  </div>
                </div>

                <Button
                  size="lg"
                  className="w-full h-16 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-lg font-bold shadow-lg shadow-amber-600/30 transition-all active:scale-[0.98]"
                  onClick={handleCheckout}
                >
                  Confirm Selection
                  <ArrowRight className="ml-3 h-6 w-6" />
                </Button>

                <div className="mt-8 flex flex-col items-center gap-4 text-xs text-slate-500 font-medium">
                  {subtotal >= 5000 ? (
                    <p className="text-center text-amber-600 font-bold">
                      Delivery is complimentary at checkout for orders over PKR 5,000.
                    </p>
                  ) : (
                    <p className="text-center">
                      Delivery cost will be calculated at checkout.
                    </p>
                  )}
                  <div className="flex items-center gap-3 uppercase tracking-[0.2em]">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    <span>Secure Encryption</span>
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    <span>Premium Packaging</span>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        )}
        {/* Cross-sell: keep users in the shopping loop */}
        {cartItems.length > 0 && (
          <>
            <TrendingProducts limit={6} />
            <RecentlyViewedProducts limit={4} />
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Cart;
