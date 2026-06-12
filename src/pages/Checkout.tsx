import { useEffect, useRef, useState, useCallback } from "react";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { Button } from "@/shared/ui/button";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ShoppingBag,
  ShieldCheck,
  Lock,
  RotateCcw,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useCheckout } from "@/features/checkout/hooks/useCheckout";
import { CheckoutSkeleton } from "@/entities/product/ui/ProductSkeleton";
import { SEOHead } from "@/shared/ui/SEOHead";
import { pkPhoneSchema } from "@/shared/lib/validation/schemas";
import { usePhoneOtp } from "@/features/auth/hooks/usePhoneOtp";
import { PhoneOtpModal } from "@/features/auth/components/PhoneOtpModal";
import { useCarrierDetect } from "@/features/auth/hooks/useCarrierDetect";
import { CheckoutProgress } from "@/features/checkout/components/CheckoutProgress";

import { ContactInformation } from "@/features/checkout/components/ContactInformation";
import { ShippingAddress } from "@/features/checkout/components/ShippingAddress";
import { DeliveryMethod } from "@/features/checkout/components/DeliveryMethod";
import { PaymentMethod } from "@/features/checkout/components/PaymentMethod";
import { OrderSummary } from "@/features/checkout/components/OrderSummary";

const STEPS = [
  { label: "Contact", description: "Your details" },
  { label: "Delivery", description: "Shipping method" },
  { label: "Payment", description: "Complete order" },
];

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
    getValues,
    setValue,
    watch,
  } = form;

  const [currentStep, setCurrentStep] = useState(1);
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const formSectionRef = useRef<HTMLDivElement>(null);

  const handleCheckoutPhoneVerified = useCallback(
    (verifiedPhone: string) => {
      setIsPhoneVerified(true);
      setValue("phone", verifiedPhone);
    },
    [setValue],
  );

  const {
    isSending: isPhoneSending,
    isVerifying: isPhoneVerifying,
    isModalOpen: isPhoneModalOpen,
    resendCooldown: phoneResendCooldown,
    sendOtp,
    verifyOtp,
    closeModal: closePhoneModal,
    error: phoneError,
  } = usePhoneOtp({
    context: "checkout",
    onVerified: handleCheckoutPhoneVerified,
  });

  const { carrier, isChecking: isCheckingCarrier } = useCarrierDetect(
    watch("phone") ?? "",
  );

  const handleSendPhoneOtp = useCallback(() => {
    const phoneValue = getValues("phone");
    const parsed = pkPhoneSchema.safeParse(phoneValue);
    if (!parsed.success) return;
    sendOtp(parsed.data);
  }, [getValues, sendOtp]);

  const scrollToTop = useCallback(() => {
    formSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, []);

  const goToStep = useCallback(
    (step: number) => {
      setCurrentStep(step);
      setTimeout(scrollToTop, 100);
    },
    [scrollToTop],
  );

  const advanceStep = useCallback(() => {
    if (currentStep < 3) {
      goToStep(currentStep + 1);
    }
  }, [currentStep, goToStep]);

  useEffect(() => {
    if (
      isSubmitted &&
      Object.keys(errors).length > 0 &&
      formSectionRef.current
    ) {
      formSectionRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [isSubmitted, errors]);

  const sectionVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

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
    <div className="min-h-screen flex flex-col bg-muted dark:bg-card">
      <SEOHead
        title="Checkout | Luxee Secure Payment"
        description="Complete your purchase with our secure and elegant checkout experience."
      />
      <Navigation />

      <main className="container mx-auto px-4 py-6 md:py-10 flex-1">
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="icon"
              className="rounded-xl bg-background shadow-sm h-10 w-10 border-border"
              onClick={() => navigate("/cart")}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-xl md:text-3xl font-display font-bold tracking-tight">
                Checkout
              </h1>
              <p className="text-xs md:text-sm text-muted-foreground font-medium">
                {currentStep === 1 && "Who's this order for?"}
                {currentStep === 2 && "Choose your delivery speed"}
                {currentStep === 3 && "Select payment method & place order"}
              </p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Secure</span>
            </div>
            <div className="w-1 h-1 rounded-full bg-border" />
            <div className="flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-amber-500" />
              <span>Encrypted</span>
            </div>
          </div>
        </div>

        <div className="mb-8 md:mb-10">
          <CheckoutProgress steps={STEPS} currentStep={currentStep} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          <div className="lg:col-span-8 space-y-6" ref={formSectionRef}>
            <AnimatePresence mode="wait">
              {currentStep === 1 && (
                <motion.div
                  key="step1"
                  variants={sectionVariants}
                  initial="hidden"
                  animate="visible"
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  className="bg-background p-5 md:p-8 rounded-2xl md:rounded-[32px] border border-border shadow-sm"
                >
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold shadow-sm">
                      1
                    </div>
                    <div>
                      <h2 className="text-lg font-bold tracking-tight">
                        Contact & Shipping
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Who's receiving this order?
                      </p>
                    </div>
                  </div>

                  <ContactInformation
                    register={register}
                    errors={errors}
                    detectedOperator={detectedOperator}
                    selectedOperator={selectedOperator}
                    operatorVerified={operatorVerified}
                    operatorError={operatorError}
                    onOperatorSelect={handleOperatorSelect}
                    isPhoneVerified={isPhoneVerified}
                    isPhoneSending={isPhoneSending}
                    onSendPhoneOtp={handleSendPhoneOtp}
                    carrier={carrier}
                    isCheckingCarrier={isCheckingCarrier}
                  />

                  <div className="h-px bg-border my-6" />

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
                    hasGeolocation={
                      geolocation.lat !== null && !geolocation.permissionDenied
                    }
                  />

                  <div className="mt-8 pt-6 border-t border-border flex justify-end">
                    <Button
                      type="button"
                      size="lg"
                      onClick={advanceStep}
                      className="h-12 px-8 rounded-xl"
                    >
                      Continue to Delivery
                    </Button>
                  </div>
                </motion.div>
              )}

              {currentStep === 2 && (
                <motion.div
                  key="step2"
                  variants={sectionVariants}
                  initial="hidden"
                  animate="visible"
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                  className="bg-background p-5 md:p-8 rounded-2xl md:rounded-[32px] border border-border shadow-sm"
                >
                  <div className="flex items-center gap-3 mb-6">
                    <button
                      type="button"
                      onClick={() => goToStep(1)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Edit contact
                    </button>
                  </div>

                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold shadow-sm">
                      2
                    </div>
                    <div>
                      <h2 className="text-lg font-bold tracking-tight">
                        Delivery Method
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Choose how fast you want it
                      </p>
                    </div>
                  </div>

                  <DeliveryMethod
                    shippingMethods={shippingMethods}
                    selectedMethod={selectedShippingMethod || undefined}
                    onSelect={setSelectedShippingMethod}
                  />

                  <div className="mt-8 pt-6 border-t border-border flex justify-between">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => goToStep(1)}
                      className="h-12 px-6"
                    >
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      Back
                    </Button>
                    <Button
                      type="button"
                      size="lg"
                      onClick={advanceStep}
                      disabled={!selectedShippingMethod}
                      className="h-12 px-8 rounded-xl"
                    >
                      Continue to Payment
                    </Button>
                  </div>
                </motion.div>
              )}

              {currentStep === 3 && (
                <motion.div
                  key="step3"
                  variants={sectionVariants}
                  initial="hidden"
                  animate="visible"
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="flex items-center gap-3 mb-6 px-1">
                    <button
                      type="button"
                      onClick={() => goToStep(2)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Edit delivery
                    </button>
                  </div>

                  <div className="bg-background p-5 md:p-8 rounded-2xl md:rounded-[32px] border border-border shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold shadow-sm">
                        3
                      </div>
                      <div>
                        <h2 className="text-lg font-bold tracking-tight">
                          Payment Selection
                        </h2>
                        <p className="text-xs text-muted-foreground">
                          Almost done! Choose how to pay
                        </p>
                      </div>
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
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex items-center justify-center gap-6 text-[10px] font-bold uppercase tracking-widest text-muted-foreground pt-2 pb-4 md:hidden">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                <span>Secure Transaction</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-amber-500" />
                <span>Encrypted</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 lg:sticky lg:top-24 h-fit">
            <div className="bg-background rounded-[32px] border border-border shadow-xl shadow-sm dark:shadow-none overflow-hidden">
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

              <div className="p-6 md:p-8 pt-0 space-y-5">
                <div className="flex flex-col gap-3 p-4 bg-muted/50 rounded-2xl border border-border dark:border-border">
                  <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                    <span>100% Secure Checkout</span>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                    <RotateCcw className="h-3.5 w-3.5 text-amber-500" />
                    <span>Easy 7-Day Returns</span>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                    <Lock className="h-3.5 w-3.5 text-amber-500" />
                    <span>SSL Encrypted Payment</span>
                  </div>
                </div>

                <p className="text-[10px] text-center text-muted-foreground font-medium px-2">
                  By confirming, you agree to our Terms of Service and Privacy
                  Policy. Prices include GST where applicable.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <PhoneOtpModal
        open={isPhoneModalOpen}
        phone={getValues("phone")}
        isVerifying={isPhoneVerifying}
        resendCooldown={phoneResendCooldown}
        error={phoneError}
        onVerify={verifyOtp}
        onResend={() => {
          const phoneValue = getValues("phone");
          const parsed = pkPhoneSchema.safeParse(phoneValue);
          if (parsed.success) sendOtp(parsed.data);
        }}
        onClose={closePhoneModal}
      />

      <Footer />
    </div>
  );
};

export default Checkout;
