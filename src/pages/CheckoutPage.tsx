import { useState, useEffect, useCallback } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/shared/lib/supabase/client";
import { useAuth } from "@/app/providers/AuthContext";
import { useCart } from "@/app/providers/CartContext";
import { useGeolocation } from "@/features/checkout/hooks/useGeolocation";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { SEOHead } from "@/shared/ui/SEOHead";
import { InlineLoader } from "@/shared/ui/loading";
import { toast } from "sonner";
import {
  Check,
  ArrowLeft,
  ArrowRight,
  User,
  Loader2,
  Phone,
  Mail,
  Crosshair,
  AlertCircle,
  MapPin,
  ShoppingBag,
  Truck,
  CreditCard,
} from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { pkPhoneSchema } from "@/shared/lib/validation/schemas";
import { CheckoutProgress } from "@/features/checkout/components/CheckoutProgress";
import { OrderSummary } from "@/features/checkout/components/OrderSummary";
import { PaymentMethod } from "@/features/checkout/components/PaymentMethod";
import { getEffectiveUnitPrice } from "@/entities/product/lib/price";

const STANDARD_DELIVERY_FEE = 0;
const EXPRESS_DELIVERY_FEE = 250;

const CHECKOUT_STEPS = [
  { label: "Contact", description: "Your details" },
  { label: "Delivery", description: "Shipping address & area" },
  { label: "Payment", description: "Review & place order" },
];

function formatPhoneForApi(raw: string): string | null {
  const parsed = pkPhoneSchema.safeParse(raw);
  if (!parsed.success) return null;
  return parsed.data;
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <InlineLoader text="Loading..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent("/checkout")}`}
        state={{ redirect: "/checkout" }}
        replace
      />
    );
  }

  return <>{children}</>;
}

export default function CheckoutPage() {
  return (
    <RequireAuth>
      <CheckoutContent />
    </RequireAuth>
  );
}

function CheckoutContent() {
  const { user } = useAuth();
  const { cartItems, clearCart } = useCart();
  const navigate = useNavigate();
  const geolocation = useGeolocation(user?.id);

  const [step, setStep] = useState(1);
  const [processing, setProcessing] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneInputError, setPhoneInputError] = useState<string | null>(null);

  const [city, setCity] = useState("");
  const [area, setArea] = useState("");
  const [street, setStreet] = useState("");
  const [landmark, setLandmark] = useState("");

  const [deliveryMethod, setDeliveryMethod] = useState<"standard" | "express">(
    "standard",
  );

  useEffect(() => {
    if (user?.email && !email) {
      setEmail(user.email);
    }
  }, [user?.email, email]);

  useEffect(() => {
    if (geolocation.area && !area) {
      setArea(geolocation.area);
    }
  }, [geolocation.area, area]);

  useEffect(() => {
    if (!cartItems.length) {
      navigate("/cart");
    }
  }, [cartItems.length, navigate]);

  const subtotal = cartItems.reduce((sum, item) => {
    const price =
      item.product != null
        ? getEffectiveUnitPrice(item.product, item.variant)
        : 0;
    return sum + price * item.quantity;
  }, 0);

  const deliveryFee =
    deliveryMethod === "express" ? EXPRESS_DELIVERY_FEE : STANDARD_DELIVERY_FEE;
  const total = subtotal + deliveryFee;

  const normalizedPhone = formatPhoneForApi(phone);
  const isPhoneValid = normalizedPhone !== null;

  const handlePhoneChange = useCallback((value: string) => {
    const digits = value.replace(/\D/g, "");
    if (digits.length <= 11) {
      setPhone(digits);
      setPhoneInputError(null);
    }
  }, []);

  /* ── Step Navigation ── */
  const canContinueStep1 =
    name.trim().length > 0 && email.trim().length > 0 && isPhoneValid;
  const canContinueStep2 =
    city.trim().length > 0 &&
    area.trim().length > 0 &&
    street.trim().length > 0;

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleContinue = () => {
    if (step < 3) setStep(step + 1);
  };

  /* ── Place Order ── */
  const handlePlaceOrder = useCallback(async () => {
    setProcessing(true);
    try {
      const {
        data: { user: currentUser },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !currentUser) throw new Error("Not authenticated");

      const normalizedPhone = formatPhoneForApi(phone) ?? phone;

      const itemsPayload = cartItems.map((item) => ({
        product_id: item.product_id,
        variant_id: item.variant_id,
        quantity: item.quantity,
        price: item.product
          ? getEffectiveUnitPrice(item.product, item.variant)
          : 0,
      }));

      const { data, error } = await supabase.functions.invoke("checkout", {
        body: {
          items: itemsPayload,
          guest_shipping: {
            email: email,
            phone: normalizedPhone,
            full_name: name,
            address_line1: `${area}, ${street}`,
            address_line2: landmark || undefined,
            city: city,
            state: "Sindh",
            postal_code: "74000",
            country: "Pakistan",
            delivery_notes: undefined,
          },
          delivery_notes: undefined,
        },
      });

      if (error) throw error;

      const orderNum = data?.order_number;
      if (!orderNum) {
        toast.error("Order created but confirmation could not be loaded.");
        setProcessing(false);
        return;
      }

      toast.success("Order placed successfully!");
      await clearCart();
      navigate(`/order-success?order=${orderNum}`);
    } catch (err: unknown) {
      const message =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: unknown }).message)
          : "Failed to place order. Please try again.";
      toast.error(message);
    } finally {
      setProcessing(false);
    }
  }, [
    name,
    email,
    phone,
    area,
    street,
    landmark,
    city,
    cartItems,
    clearCart,
    navigate,
  ]);

  /* ── Geo status messages ── */
  const showGeoDetecting = geolocation.loading;
  const showGeoDenied = geolocation.permissionDenied && !geolocation.loading;
  const showGeoError =
    !!geolocation.error &&
    !geolocation.loading &&
    !geolocation.permissionDenied;

  return (
    <div className="min-h-screen flex flex-col bg-muted/30 dark:bg-card">
      <SEOHead
        title="Checkout | LUXE"
        description="Complete your purchase securely with our 3-step checkout."
      />
      <Navigation />

      <main className="container mx-auto px-4 py-6 md:py-10 flex-1">
        <div className="mb-8 md:mb-10">
          <h1 className="text-xl md:text-3xl font-display font-bold tracking-tight text-center mb-8">
            Checkout
          </h1>
          <CheckoutProgress steps={CHECKOUT_STEPS} currentStep={step} />
        </div>

        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold shadow-sm">
                  {step}
                </div>
                {CHECKOUT_STEPS[step - 1].label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* ── Step 1: Personal Info ── */}
              {step === 1 && (
                <div className="space-y-6">
                  <div className="space-y-4">
                    <Label htmlFor="name" className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-muted-foreground" />
                      Full Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="name"
                      placeholder="John Doe"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>

                  <div className="space-y-4">
                    <Label
                      htmlFor="email"
                      className="flex items-center gap-1.5"
                    >
                      <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                      Email <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="john@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>

                  <hr className="border-border" />

                  <div className="space-y-4">
                    <Label
                      htmlFor="phone"
                      className="flex items-center gap-1.5"
                    >
                      <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                      Phone Number <span className="text-destructive">*</span>
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Enter your Pakistani mobile number (e.g. 0312 3456789)
                    </p>

                    <div className="flex gap-2">
                      <div className="flex-1">
                        <Input
                          id="phone"
                          type="tel"
                          placeholder="03XXXXXXXXX"
                          value={phone}
                          onChange={(e) => handlePhoneChange(e.target.value)}
                          className={cn(
                            phoneInputError &&
                              "border-destructive focus:ring-destructive/30 focus:border-destructive",
                          )}
                        />
                      </div>
                    </div>

                    {phoneInputError && (
                      <p
                        role="alert"
                        className="text-sm font-medium text-destructive"
                      >
                        {phoneInputError}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* ── Step 2: Delivery Location ── */}
              {step === 2 && (
                <div className="space-y-5">
                  {showGeoDetecting && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted rounded-xl px-4 py-3">
                      <Crosshair className="h-4 w-4 animate-pulse text-primary" />
                      <span>Detecting your location...</span>
                    </div>
                  )}

                  {showGeoDenied && (
                    <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/5 border border-destructive/20 rounded-xl px-4 py-3">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>
                        Location access denied — please fill in manually
                      </span>
                    </div>
                  )}

                  {showGeoError && (
                    <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-500/5 border border-amber-500/20 rounded-xl px-4 py-3">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>
                        Could not detect location — please fill in manually
                      </span>
                    </div>
                  )}

                  {geolocation.area && !area && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        geolocation.area && setArea(geolocation.area)
                      }
                      className="w-full h-12 border-primary/30 hover:bg-primary/10 text-primary font-semibold rounded-xl"
                    >
                      <MapPin className="h-4 w-4 mr-2" />
                      Use detected location: {geolocation.area}
                    </Button>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label
                        htmlFor="city"
                        className="flex items-center gap-1.5"
                      >
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                        City <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="city"
                        placeholder="e.g. Karachi"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label
                        htmlFor="area"
                        className="flex items-center gap-1.5"
                      >
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                        Area / Colony{" "}
                        <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="area"
                        placeholder="e.g. Gulshan-e-Iqbal, Block 13"
                        value={area}
                        onChange={(e) => setArea(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label
                      htmlFor="street"
                      className="flex items-center gap-1.5"
                    >
                      <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                      Street Address <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="street"
                      placeholder="House #123, Street #1"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label
                      htmlFor="landmark"
                      className="flex items-center gap-1.5"
                    >
                      <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                      Landmark / Gate{" "}
                      <span className="text-muted-foreground font-normal">
                        (optional)
                      </span>
                    </Label>
                    <Input
                      id="landmark"
                      placeholder="Near main gate, opposite to..."
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* ── Step 3: Payment ── */}
              {step === 3 && (
                <div className="space-y-6">
                  {/* Delivery Method Selector */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Truck className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-semibold">
                        Delivery Method
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setDeliveryMethod("standard")}
                        className={cn(
                          "flex flex-col gap-1 rounded-xl border-2 p-4 transition-all cursor-pointer text-left",
                          deliveryMethod === "standard"
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/50",
                        )}
                      >
                        <span className="text-sm font-semibold">Standard</span>
                        <span className="text-xs text-muted-foreground">
                          3\u20135 business days
                        </span>
                        <span className="text-xs font-semibold text-emerald-500 mt-1">
                          Free
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeliveryMethod("express")}
                        className={cn(
                          "flex flex-col gap-1 rounded-xl border-2 p-4 transition-all cursor-pointer text-left",
                          deliveryMethod === "express"
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/50",
                        )}
                      >
                        <span className="text-sm font-semibold">Express</span>
                        <span className="text-xs text-muted-foreground">
                          Same day / Next day
                        </span>
                        <span className="text-xs font-semibold text-amber-500 mt-1">
                          +Rs. {EXPRESS_DELIVERY_FEE}
                        </span>
                      </button>
                    </div>
                  </div>

                  <hr className="border-border" />

                  {/* Order Summary */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                      <span className="font-semibold text-sm">
                        Order Summary
                      </span>
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {cartItems.map((item) => {
                        const itemPrice = item.product
                          ? getEffectiveUnitPrice(item.product, item.variant)
                          : 0;
                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2"
                          >
                            <div className="flex-1 min-w-0">
                              <p className="text-sm truncate font-medium">
                                {item.product?.name || "Unknown"}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Qty: {item.quantity}
                              </p>
                            </div>
                            <span className="text-sm font-medium shrink-0">
                              Rs. {(itemPrice * item.quantity).toLocaleString()}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <hr className="border-border" />
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Subtotal</span>
                        <span>Rs. {subtotal.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Delivery</span>
                        <span>
                          {deliveryFee === 0 ? (
                            <span className="text-emerald-500">Free</span>
                          ) : (
                            `Rs. ${deliveryFee}`
                          )}
                        </span>
                      </div>
                      <hr className="border-border" />
                      <div className="flex justify-between font-semibold text-base">
                        <span>Total</span>
                        <span>Rs. {total.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  <hr className="border-border" />

                  {/* Payment Method - COD Only */}
                  <div className="rounded-2xl border-2 border-primary bg-primary/5 p-5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                        <CreditCard className="h-4 w-4 text-primary-foreground" />
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold">Cash on Delivery</p>
                        <p className="text-sm text-muted-foreground">
                          Pay when your order arrives
                        </p>
                      </div>
                      <Check className="h-5 w-5 text-primary" />
                    </div>
                  </div>

                  <Button
                    type="button"
                    className="w-full h-14 text-base font-bold"
                    onClick={handlePlaceOrder}
                    disabled={processing}
                  >
                    {processing ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Placing Order...
                      </>
                    ) : (
                      `Place Order \u2014 Rs. ${total.toLocaleString()}`
                    )}
                  </Button>
                </div>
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
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            {step < 3 ? (
              <Button
                type="button"
                onClick={handleContinue}
                disabled={
                  (step === 1 && !canContinueStep1) ||
                  (step === 2 && !canContinueStep2)
                }
              >
                Continue
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            ) : null}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
