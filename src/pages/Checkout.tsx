import { useEffect, useRef } from "react";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { Button } from "@/shared/ui/button";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ShieldCheck, Lock, CreditCard, Truck, ShoppingBag } from "lucide-react";
import { motion } from "framer-motion";
import { useCheckout } from "@/features/checkout/hooks/useCheckout";
import { CheckoutSkeleton } from "@/entities/product/ui/ProductSkeleton";
import { SEOHead } from "@/shared/ui/SEOHead";

// Sub-components
import { ContactInformation } from "@/features/checkout/components/ContactInformation";
import { ShippingAddress } from "@/features/checkout/components/ShippingAddress";
import { DeliveryMethod } from "@/features/checkout/components/DeliveryMethod";
import { PaymentMethod } from "@/features/checkout/components/PaymentMethod";
import { OrderSummary } from "@/features/checkout/components/OrderSummary";

const Checkout = () => {
  const navigate = useNavigate();
  const {
    form,
    cartItems,
    cartLoading,
    processing,
    appliedDiscount,
    setAppliedDiscount,
    paymentMethod,
    setPaymentMethod,
    shippingMethods,
    selectedShippingMethod,
    setSelectedShippingMethod,
    subtotal,
    shipping,
    discountAmount,
    tax,
    total,
    handleStripeCheckout,
    handlePlaceOrder,
    savedAddresses,
    selectedAddressId,
    handleSelectAddress,
    profileLoading,
    detectedOperator,
    selectedOperator,
    operatorVerified,
    operatorError,
    handleOperatorSelect,
    geolocation,
    handleUseCurrentLocation,
  } = useCheckout();

  const {
    register,
    formState: { errors, isSubmitted },
  } = form;
  const formSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isSubmitted && Object.keys(errors).length > 0 && formSectionRef.current) {
      formSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [isSubmitted, errors]);

  if (cartLoading) {
    return (
      <div className="min-h-screen bg-muted dark:bg-card">
        <Navigation />
        <CheckoutSkeleton />
        <Footer />
      </div>
    );
  }

  if (!cartItems.length) {
    return (
      <div className="min-h-screen flex flex-col bg-muted dark:bg-card">
        <Navigation />
        <main className="container mx-auto px-4 py-20 flex-1 flex flex-col items-center justify-center text-center">
          <ShoppingBag className="h-16 w-16 text-muted-foreground mb-6" />
          <h2 className="text-2xl font-bold mb-2">Your cart is empty</h2>
          <p className="text-muted-foreground mb-8 max-w-md">
            Add some items to your cart before checking out.
          </p>
          <Button
            size="lg"
            className="rounded-2xl"
            onClick={() => navigate("/products")}
          >
            Continue Shopping
          </Button>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-muted dark:bg-card text-foreground dark:text-muted-foreground">
      <SEOHead
        title="Checkout | LUXE Secure Payment"
        description="Complete your purchase with our secure and elegant checkout experience."
      />
      <Navigation />

      <main className="container mx-auto px-4 py-6 md:py-12 flex-1">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-6 mb-8 md:mb-12 border-b border-border pb-6 md:pb-8"
        >
          <div className="flex items-center gap-5">
            <Button
              variant="outline"
              size="icon"
              className="rounded-2xl bg-background shadow-sm hover:shadow-md transition-all h-12 w-12 border-border"
              onClick={() => navigate("/cart")}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl md:text-4xl font-display font-bold tracking-tight">
                Checkout
              </h1>
              <p className="text-muted-foreground font-medium mt-1">
                Review your selection and secure your pieces
              </p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span>Secure Transaction</span>
            </div>
            <div className="w-1 h-1 rounded-full bg-muted" />
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-amber-500" />
              <span>Encrypted Data</span>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Main Checkout Form */}
          <div className="lg:col-span-8 space-y-6 md:space-y-10" ref={formSectionRef}>
            <section className="space-y-8" aria-label="Contact and shipping">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-full bg-amber-600 text-white flex items-center justify-center text-sm font-bold shadow-lg shadow-amber-600/20">
                  1
                </div>
                <h2 className="text-xl font-bold uppercase tracking-tight">
                  Contact & Shipping
                </h2>
              </div>

              <div className="bg-background p-5 md:p-8 rounded-2xl md:rounded-[32px] border border-border shadow-sm space-y-6 md:space-y-8">
                <ContactInformation
                  register={register}
                  errors={errors}
                  detectedOperator={detectedOperator}
                  selectedOperator={selectedOperator}
                  operatorVerified={operatorVerified}
                  operatorError={operatorError}
                  onOperatorSelect={handleOperatorSelect}
                />
                <div className="h-px bg-secondary" />
                <ShippingAddress
                  register={register}
                  errors={errors}
                  savedAddresses={savedAddresses}
                  selectedAddressId={selectedAddressId}
                  onSelectAddress={handleSelectAddress}
                  profileLoading={profileLoading}
                  detectedArea={geolocation.area}
                  isOutsideKarachi={geolocation.isOutsideKarachi}
                  onUseCurrentLocation={handleUseCurrentLocation}
                  hasGeolocation={geolocation.lat !== null && !geolocation.permissionDenied}
                />
              </div>
            </section>

            <section className="space-y-8">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-full bg-amber-600 text-white flex items-center justify-center text-sm font-bold shadow-lg shadow-amber-600/20">
                  2
                </div>
                <h2 className="text-xl font-bold uppercase tracking-tight">
                  Delivery Method
                </h2>
              </div>

              <div className="bg-background p-5 md:p-8 rounded-2xl md:rounded-[32px] border border-border shadow-sm">
                <DeliveryMethod
                  shippingMethods={shippingMethods}
                  selectedMethod={selectedShippingMethod || undefined}
                  onSelect={setSelectedShippingMethod}
                />
              </div>
            </section>

            <section className="space-y-8">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-full bg-amber-600 text-white flex items-center justify-center text-sm font-bold shadow-lg shadow-amber-600/20">
                  3
                </div>
                <h2 className="text-xl font-bold uppercase tracking-tight">
                  Payment Selection
                </h2>
              </div>

              <PaymentMethod
                method={paymentMethod}
                onSelect={setPaymentMethod}
                processing={processing}
                onPlaceOrder={handlePlaceOrder}
                onStripeCheckout={handleStripeCheckout}
                isCartEmpty={cartItems.length === 0}
                hasShippingMethod={!!selectedShippingMethod}
              />
            </section>
          </div>

          {/* Sticky Sidebar Summary */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 h-fit">
            <div className="bg-background rounded-[32px] border border-border shadow-xl shadow-sm dark:shadow-none overflow-hidden">
              <div className="p-8 pb-0">
                <h2 className="text-2xl font-bold mb-6">Order Summary</h2>
              </div>

              <OrderSummary
                cartItems={cartItems as never}
                subtotal={subtotal}
                shipping={shipping}
                tax={tax}
                total={total}
                appliedDiscount={appliedDiscount}
                discountAmount={discountAmount}
                setAppliedDiscount={setAppliedDiscount}
                selectedShippingMethod={selectedShippingMethod}
              />

              <div className="p-8 pt-0 space-y-6">
                <div className="flex flex-col gap-4 p-4 bg-muted/50 rounded-2xl border border-border dark:border-border">
                  <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                    <Truck className="h-4 w-4 text-amber-500" />
                    <span>
                      Est. Delivery:{" "}
                      {selectedShippingMethod?.estimated_days_min || 3}-
                      {selectedShippingMethod?.estimated_days_max || 5} Days
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                    <CreditCard className="h-4 w-4 text-amber-500" />
                    <span>
                      Payment:{" "}
                      {paymentMethod === "cod"
                        ? "Cash on Delivery"
                        : "Secure Card Payment"}
                    </span>
                  </div>
                </div>

                <p className="text-[10px] text-center text-muted-foreground font-medium px-4">
                  By confirming selection, you agree to our Terms of Service and
                  Privacy Policy. All prices are inclusive of local taxes where
                  applicable.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Checkout;
