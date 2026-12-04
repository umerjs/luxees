"use client";

import { useState, useCallback } from "react";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { RouteGuard } from "@/app/router/RouteGuard";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { SEOHead } from "@/shared/ui/SEOHead";
import { InlineLoader } from "@/shared/ui/loading";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { CheckoutProgress } from "@/features/checkout/components/CheckoutProgress";
import { ContactInformation } from "@/features/checkout/components/ContactInformation";
import { ShippingAddress } from "@/features/checkout/components/ShippingAddress";
import { DeliveryMethod } from "@/features/checkout/components/DeliveryMethod";
import { PaymentMethod } from "@/features/checkout/components/PaymentMethod";
import { OrderSummary } from "@/features/checkout/components/OrderSummary";
import { useCheckout } from "@/features/checkout/hooks/useCheckout";

const CHECKOUT_STEPS = [
  { label: "Contact", description: "Your details" },
  { label: "Shipping", description: "Delivery address" },
  { label: "Delivery", description: "Shipping method" },
  { label: "Payment", description: "Review & place order" },
];

export default function CheckoutPage() {
  return (
    <RouteGuard>
      <CheckoutContent />
    </RouteGuard>
  );
}

function CheckoutContent() {
  const {
    form,
    cartItems,
    cartLoading,
    processing,
    appliedDiscount,
    setAppliedDiscount,
    paymentMethod,
    shippingMethods,
    selectedShippingMethod,
    setSelectedShippingMethod,
    subtotal,
    shipping,
    discountAmount,
    tax,
    total,
    handlePlaceOrder,
    savedAddresses,
    selectedAddressId,
    handleSelectAddress,
    profileLoading,
    geolocation,
    handleUseCurrentLocation,
  } = useCheckout();

  const [step, setStep] = useState(1);
  const {
    register,
    trigger,
    formState: { errors },
  } = form;

  const handleBack = useCallback(() => {
    setStep((prev) => Math.max(1, prev - 1));
  }, []);

  const handleContinue = useCallback(async () => {
    if (step === 1) {
      const ok = await trigger(["email", "phone"]);
      if (!ok) return;
    } else if (step === 2) {
      const ok = await trigger([
        "firstName",
        "lastName",
        "area",
        "address",
        "zip",
      ]);
      if (!ok) return;
    } else if (step === 3) {
      if (!selectedShippingMethod) return;
    }
    setStep((prev) => Math.min(4, prev + 1));
  }, [step, trigger, selectedShippingMethod]);

  if (cartLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <InlineLoader text="Loading your bag..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-muted/30 dark:bg-card">
      <SEOHead
        title="Checkout | LUXE"
        description="Complete your purchase securely with our step-by-step checkout."
        noIndex
      />
      <Navigation />

      <main className="container mx-auto px-4 py-6 md:py-10 flex-1">
        <div className="mb-8 md:mb-10">
          <h1 className="text-xl md:text-3xl font-display font-bold tracking-tight text-center mb-8">
            Checkout
          </h1>
          <CheckoutProgress steps={CHECKOUT_STEPS} currentStep={step} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-8 items-start max-w-6xl mx-auto">
          <div>
            <Card className="rounded-3xl border-border shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold shadow-sm">
                    {step}
                  </div>
                  {CHECKOUT_STEPS[step - 1].label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {step === 1 && (
                  <ContactInformation register={register} errors={errors} />
                )}

                {step === 2 && (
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
                    hasGeolocation={!!geolocation.area}
                  />
                )}

                {step === 3 && (
                  <DeliveryMethod
                    shippingMethods={shippingMethods}
                    selectedMethod={selectedShippingMethod}
                    onSelect={setSelectedShippingMethod}
                  />
                )}

                {step === 4 && (
                  <PaymentMethod
                    method={paymentMethod}
                    onSelect={() => {}}
                    processing={processing}
                    onPlaceOrder={handlePlaceOrder}
                    isCartEmpty={cartItems.length === 0}
                    hasShippingMethod={!!selectedShippingMethod}
                  />
                )}
              </CardContent>
            </Card>

            <div className="flex justify-between mt-6">
              <Button
                type="button"
                variant="ghost"
                onClick={handleBack}
                disabled={step === 1 || processing}
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back
              </Button>
              {step < 4 && (
                <Button
                  type="button"
                  onClick={handleContinue}
                  disabled={step === 3 && !selectedShippingMethod}
                >
                  {step === 1
                    ? "Proceed to Shipping"
                    : step === 2
                      ? "Proceed to Delivery"
                      : "Proceed to Payment"}
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              )}
            </div>
          </div>

          <Card className="rounded-3xl border-border shadow-sm overflow-hidden lg:sticky lg:top-24">
            <OrderSummary
              cartItems={cartItems}
              subtotal={subtotal}
              shipping={shipping}
              tax={tax}
              total={total}
              appliedDiscount={appliedDiscount}
              discountAmount={discountAmount}
              setAppliedDiscount={setAppliedDiscount}
              selectedShippingMethod={selectedShippingMethod}
            />
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}
