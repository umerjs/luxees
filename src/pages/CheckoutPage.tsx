import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/shared/lib/supabase/client";
import { useAuth } from "@/app/providers/AuthContext";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import { SEOHead } from "@/shared/ui/SEOHead";
import { InlineLoader } from "@/shared/ui/loading";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/shared/ui/input-otp";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { toast } from "sonner";
import {
  Check,
  ArrowLeft,
  CreditCard,
  MapPin,
  User,
  Loader2,
  RefreshCw,
  Phone,
  Mail,
  CircleUser,
  Crosshair,
  AlertCircle,
  Pencil,
  DollarSign,
  Truck,
  ShoppingBag,
} from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { pkPhoneSchema } from "@/shared/lib/validation/schemas";
import { useCart } from "@/app/providers/CartContext";

const STANDARD_DELIVERY_FEE = 0;
const EXPRESS_DELIVERY_FEE = 250;

interface CheckoutFormState {
  name: string;
  email: string;
  phone: string;
  phoneVerified: boolean;
  city: string;
  area: string;
  street: string;
  landmark: string;
  deliveryMethod: "standard" | "express";
}

interface CheckoutContextValue {
  form: CheckoutFormState;
  updateForm: <K extends keyof CheckoutFormState>(
    key: K,
    value: CheckoutFormState[K],
  ) => void;
}

const defaultForm: CheckoutFormState = {
  name: "",
  email: "",
  phone: "",
  phoneVerified: false,
  city: "",
  area: "",
  street: "",
  landmark: "",
  deliveryMethod: "standard",
};

const CheckoutFormContext = createContext<CheckoutContextValue | undefined>(
  undefined,
);

function CheckoutFormProvider({ children }: { children: ReactNode }) {
  const [form, setForm] = useState<CheckoutFormState>(defaultForm);
  const { user } = useAuth();

  useEffect(() => {
    if (user?.email) {
      setForm((prev) => {
        if (prev.email) return prev;
        return { ...prev, email: user.email! };
      });
    }
  }, [user?.email]);

  const updateForm = <K extends keyof CheckoutFormState>(
    key: K,
    value: CheckoutFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <CheckoutFormContext.Provider value={{ form, updateForm }}>
      {children}
    </CheckoutFormContext.Provider>
  );
}

function useCheckoutStore() {
  const ctx = useContext(CheckoutFormContext);
  if (!ctx)
    throw new Error(
      "useCheckoutStore must be used within CheckoutFormProvider",
    );
  return ctx;
}

const STEPS = [
  { num: 1, label: "Personal Info", icon: User },
  { num: 2, label: "Delivery Location", icon: MapPin },
  { num: 3, label: "Payment", icon: CreditCard },
] as const;

function StepProgress({ currentStep }: { currentStep: number }) {
  return (
    <div className="flex items-center w-full max-w-2xl mx-auto sm:flex flex-direction-row sm:gap-0 gap-4 mb-8">
      {STEPS.map((step, i) => {
        const isCompleted = step.num < currentStep;
        const isActive = step.num === currentStep;
        const isLast = i === STEPS.length - 1;

        return (
          <div key={step.num} className="flex items-center flex-1">
            <div className="flex flex-col items-center gap-2 min-w-0 flex-1 text-center">
              <div
                className={cn(  
                  "flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all duration-300",
                  isCompleted &&
                    "bg-primary border-primary text-primary-foreground",
                  isActive && "border-primary bg-primary/10 text-primary",
                  !isCompleted &&
                    !isActive &&
                    "border-muted-foreground/30 bg-muted text-muted-foreground",
                )}
              >
                {isCompleted ? (
                  <Check className="h-5 w-5" />
                ) : (
                  <span className="text-sm font-bold">{step.num}</span>
                )}
              </div>
              <div className="flex flex-col items-center gap-0.5 w-full">
                <span
                  className={cn(
                    "text-xs font-bold uppercase tracking-wider transition-colors duration-300 hidden sm:block",
                    isActive || isCompleted
                      ? "text-foreground"
                      : "text-muted-foreground/50",
                  )}
                >
                  {step.label}
                </span>
              </div>
            </div>
            {!isLast && (
              <div className="flex-1 mx-4 mb-8">
                <div
                  className={cn(
                    "h-0.5 rounded-full transition-all duration-500",
                    isCompleted ? "bg-primary" : "bg-border",
                  )}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function formatPhoneForApi(raw: string): string | null {
  const parsed = pkPhoneSchema.safeParse(raw);
  if (!parsed.success) return null;
  return parsed.data;
}

function PersonalInfoStep() {
  const { form, updateForm } = useCheckoutStore();

  const [otpSent, setOtpSent] = useState(false);
  const [otpValue, setOtpValue] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [phoneInputError, setPhoneInputError] = useState<string | null>(null);
  const verifyingRef = useRef(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const normalizedPhone = formatPhoneForApi(form.phone);
  const isPhoneValid = normalizedPhone !== null;

  const handleSendOtp = useCallback(async () => {
    setPhoneInputError(null);
    setOtpError(null);

    const normalized = formatPhoneForApi(form.phone);
    if (!normalized) {
      setPhoneInputError("Please enter a valid Pakistani mobile number");
      return;
    }

    setIsSendingOtp(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone: normalized,
      });

      if (error) {
        const msg = error.message.toLowerCase();
        const errMsg = msg.includes("expired")
          ? "OTP expired. Please request a new one"
          : msg.includes("rate") || msg.includes("too many")
            ? "Too many requests. Please try again later."
            : msg.includes("network") || msg.includes("fetch")
              ? "Something went wrong. Please try again"
              : error.message;
        setOtpError(errMsg);
        toast.error(errMsg);
        return;
      }

      setOtpSent(true);
      setResendCooldown(60);
      toast.success("Verification code sent!");
    } catch {
      setOtpError("Something went wrong. Please try again");
      toast.error("Something went wrong. Please try again");
    } finally {
      setIsSendingOtp(false);
    }
  }, [form.phone]);

  const handleVerifyOtp = useCallback(async () => {
    if (verifyingRef.current) return;
    if (otpValue.length !== 6) return;

    const normalized = formatPhoneForApi(form.phone);
    if (!normalized) return;

    verifyingRef.current = true;
    setIsVerifyingOtp(true);
    setOtpError(null);

    try {
      const { error } = await supabase.auth.verifyOtp({
        phone: normalized,
        token: otpValue,
        type: "sms",
      });

      if (error) {
        const msg = error.message.toLowerCase();
        if (msg.includes("invalid") || msg.includes("incorrect")) {
          setOtpError("Invalid OTP, please try again");
          toast.error("Invalid OTP, please try again");
        } else if (msg.includes("expired")) {
          setOtpError("OTP expired. Please request a new one");
          toast.error("OTP expired. Please request a new one");
        } else if (msg.includes("rate") || msg.includes("too many")) {
          setOtpError("Too many attempts. Please wait before trying again.");
          toast.error("Too many attempts. Please wait before trying again.");
        } else if (msg.includes("network") || msg.includes("fetch")) {
          setOtpError("Something went wrong. Please try again");
          toast.error("Something went wrong. Please try again");
        } else {
          setOtpError(error.message);
          toast.error(error.message);
        }
        return;
      }

      updateForm("phoneVerified", true);
      setOtpSent(false);
      setOtpValue("");
      toast.success("Phone verified successfully!");
    } catch {
      setOtpError("Something went wrong. Please try again");
      toast.error("Something went wrong. Please try again");
    } finally {
      verifyingRef.current = false;
      setIsVerifyingOtp(false);
    }
  }, [otpValue, form.phone, updateForm]);

  const handleResend = useCallback(() => {
    if (resendCooldown > 0) return;
    setOtpValue("");
    setOtpError(null);
    handleSendOtp();
  }, [resendCooldown, handleSendOtp]);

  const handlePhoneChange = useCallback(
    (value: string) => {
      const digits = value.replace(/\D/g, "");
      if (digits.length <= 11) {
        updateForm("phone", digits);
        if (form.phoneVerified) {
          updateForm("phoneVerified", false);
        }
        setOtpSent(false);
        setOtpValue("");
        setOtpError(null);
        setPhoneInputError(null);
      }
    },
    [updateForm, form.phoneVerified],
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-2 w-full">
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
          <User className="h-4 w-4 text-primary" />
        </div>
        <span className="text-sm font-semibold text-muted-foreground flex-1  align-middle justify-center">
          Your Details
        </span>
      </div>

      <div className="space-y-2">
        <Label htmlFor="name" className="flex items-center gap-1.5">
          <CircleUser className="h-3.5 w-3.5 text-muted-foreground" />
          Full Name <span className="text-destructive">*</span>
        </Label>
        <Input
          id="name"
          placeholder="John Doe"
          value={form.name}
          onChange={(e) => updateForm("name", e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="email" className="flex items-center gap-1.5">
          <Mail className="h-3.5 w-3.5 text-muted-foreground" />
          Email <span className="text-destructive">*</span>
        </Label>
        <Input
          id="email"
          type="email"
          placeholder="john@example.com"
          value={form.email}
          onChange={(e) => updateForm("email", e.target.value)}
        />
      </div>

      <Separator />

      <div className="space-y-3">
        <Label htmlFor="phone" className="flex items-center gap-1.5">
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
              value={form.phone}
              onChange={(e) => handlePhoneChange(e.target.value)}
              disabled={form.phoneVerified}
              className={cn(
                phoneInputError &&
                  "border-destructive focus:ring-destructive/30 focus:border-destructive",
              )}
            />
          </div>
          {!form.phoneVerified ? (
            <Button
              type="button"
              variant="outline"
              onClick={handleSendOtp}
              disabled={!isPhoneValid || isSendingOtp}
              className="shrink-0"
            >
              {isSendingOtp ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending
                </>
              ) : otpSent ? (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Resend
                </>
              ) : (
                "Send OTP"
              )}
            </Button>
          ) : (
            <div className="flex items-center gap-2 shrink-0 bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 rounded-xl px-4 py-2">
              <Check className="h-4 w-4" />
              <span className="text-sm font-semibold">Verified</span>
            </div>
          )}
        </div>

        {phoneInputError && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {phoneInputError}
          </p>
        )}

        {otpSent && !form.phoneVerified && (
          <div className="space-y-3 pt-2">
            <Label>Enter 6-digit verification code</Label>
            <div className="flex flex-col items-start gap-3">
              <InputOTP
                maxLength={6}
                value={otpValue}
                disabled={isVerifyingOtp}
                pattern={REGEXP_ONLY_DIGITS}
                inputMode="numeric"
                onChange={(value) => {
                  setOtpValue(value);
                  setOtpError(null);
                }}
                onComplete={handleVerifyOtp}
              >
                <InputOTPGroup className="gap-2">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <InputOTPSlot
                      key={i}
                      index={i}
                      className={cn(
                        "h-12 w-10 text-lg border-border bg-background focus:border-primary focus:ring-1 focus:ring-primary",
                        otpError && "border-destructive",
                      )}
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>

              {otpError && (
                <p
                  role="alert"
                  className="text-sm font-medium text-destructive"
                >
                  {otpError}
                </p>
              )}

              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  size="sm"
                  onClick={handleVerifyOtp}
                  disabled={otpValue.length !== 6 || isVerifyingOtp}
                >
                  {isVerifyingOtp ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Verifying
                    </>
                  ) : (
                    "Verify Code"
                  )}
                </Button>

                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resendCooldown > 0 || isSendingOtp}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80 transition-colors disabled:text-muted-foreground disabled:cursor-not-allowed"
                >
                  <RefreshCw
                    className={cn(
                      "h-3.5 w-3.5",
                      isSendingOtp && "animate-spin",
                    )}
                  />
                  {resendCooldown > 0
                    ? `Resend in ${resendCooldown}s`
                    : "Resend code"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

type GeoStatus = "idle" | "detecting" | "success" | "denied" | "error";

interface NominatimAddress {
  city?: string;
  town?: string;
  village?: string;
  county?: string;
  suburb?: string;
  neighbourhood?: string;
  residential?: string;
  hamlet?: string;
  state?: string;
}

function DeliveryLocationStep() {
  const { form, updateForm } = useCheckoutStore();
  const [geoStatus, setGeoStatus] = useState<GeoStatus>("idle");
  const [cityAreaLocked, setCityAreaLocked] = useState(true);
  const geoInitRef = useRef(false);

  useEffect(() => {
    if (geoInitRef.current) return;
    geoInitRef.current = true;

    if (!navigator.geolocation) {
      setGeoStatus("denied");
      return;
    }

    setGeoStatus("detecting");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`,
            { headers: { "Accept-Language": "en" } },
          );
          if (!res.ok) throw new Error("Geocode fetch failed");
          const data: { address?: NominatimAddress } = await res.json();
          const addr = data.address;

          const detectedCity =
            addr?.city || addr?.town || addr?.village || addr?.county || "";
          const detectedArea =
            addr?.suburb ||
            addr?.neighbourhood ||
            addr?.residential ||
            addr?.hamlet ||
            "";

          if (detectedCity) updateForm("city", detectedCity);
          if (detectedArea) updateForm("area", detectedArea);
          setGeoStatus("success");
        } catch {
          setGeoStatus("error");
        }
      },
      () => {
        setGeoStatus("denied");
      },
      { timeout: 10000, enableHighAccuracy: false },
    );
  }, [updateForm]);

  const isAutoDetected = geoStatus === "success" && !!form.city;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
          <MapPin className="h-4 w-4 text-primary" />
        </div>
        <span className="text-sm font-semibold text-muted-foreground">
          Where to Deliver
        </span>
      </div>

      {geoStatus === "detecting" && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted rounded-xl px-4 py-3">
          <Crosshair className="h-4 w-4 animate-pulse text-primary" />
          <span>Detecting your location...</span>
        </div>
      )}

      {geoStatus === "denied" && (
        <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/5 border border-destructive/20 rounded-xl px-4 py-3">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>Location access denied — please fill in manually</span>
        </div>
      )}

      {geoStatus === "error" && (
        <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-500/5 border border-amber-500/20 rounded-xl px-4 py-3">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>Could not detect location — please fill in manually</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="city" className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
            City <span className="text-destructive">*</span>
          </Label>
          <div className="relative">
            <Input
              id="city"
              placeholder="e.g. Karachi"
              value={form.city}
              onChange={(e) => updateForm("city", e.target.value)}
              readOnly={isAutoDetected && cityAreaLocked}
              className={cn(isAutoDetected && cityAreaLocked && "pr-9")}
            />
            {isAutoDetected && cityAreaLocked && (
              <button
                type="button"
                onClick={() => setCityAreaLocked(false)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                title="Tap to edit"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          {isAutoDetected && cityAreaLocked && (
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Crosshair className="h-3 w-3 text-primary" />
              Detected automatically —
              <button
                type="button"
                onClick={() => setCityAreaLocked(false)}
                className="text-primary hover:underline underline-offset-2"
              >
                tap to edit
              </button>
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="area" className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
            Area / Colony <span className="text-destructive">*</span>
          </Label>
          <div className="relative">
            <Input
              id="area"
              placeholder="e.g. Gulshan-e-Iqbal, Block 13"
              value={form.area}
              onChange={(e) => updateForm("area", e.target.value)}
              readOnly={isAutoDetected && cityAreaLocked}
              className={cn(isAutoDetected && cityAreaLocked && "pr-9")}
            />
            {isAutoDetected && cityAreaLocked && (
              <button
                type="button"
                onClick={() => setCityAreaLocked(false)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                title="Tap to edit"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="street" className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
          Street Address <span className="text-destructive">*</span>
        </Label>
        <Input
          id="street"
          placeholder="Street number, building name"
          value={form.street}
          onChange={(e) => updateForm("street", e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="landmark" className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
          Landmark / Gate{" "}
          <span className="text-muted-foreground font-normal">(optional)</span>
        </Label>
        <Input
          id="landmark"
          placeholder="Near main gate, opposite to..."
          value={form.landmark}
          onChange={(e) => updateForm("landmark", e.target.value)}
        />
      </div>
    </div>
  );
}

function PaymentStep({
  onPlaceOrder,
  processing,
}: {
  onPlaceOrder: () => void;
  processing: boolean;
}) {
  const { form, updateForm } = useCheckoutStore();
  const { cartItems } = useCart();

  const subtotal = cartItems.reduce((sum, item) => {
    const price = item.product?.price || 0;
    const adjustment = item.variant?.price_adjustment || 0;
    return sum + (price + adjustment) * item.quantity;
  }, 0);

  const deliveryFee =
    form.deliveryMethod === "express"
      ? EXPRESS_DELIVERY_FEE
      : STANDARD_DELIVERY_FEE;
  const grandTotal = subtotal + deliveryFee;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
          <CreditCard className="h-4 w-4 text-primary" />
        </div>
        <span className="text-sm font-semibold text-muted-foreground">
          Payment Method
        </span>
      </div>

      <div className="rounded-2xl border-2 border-primary bg-primary/5 p-5 cursor-default">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
            <DollarSign className="h-3.5 w-3.5 text-primary-foreground" />
          </div>
          <span className="font-semibold">Cash on Delivery</span>
          <div className="ml-auto">
            <Check className="h-4 w-4 text-primary" />
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Pay when your order arrives at your door
        </p>
      </div>

      <Separator />

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Truck className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-semibold">Delivery Method</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => updateForm("deliveryMethod", "standard")}
            className={cn(
              "flex flex-col gap-1 rounded-xl border-2 p-4 transition-all cursor-pointer text-left",
              form.deliveryMethod === "standard"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50",
            )}
          >
            <span className="text-sm font-semibold">Standard Delivery</span>
            <span className="text-xs text-muted-foreground">
              3\u20135 business days
            </span>
            <span className="text-xs font-semibold text-emerald-500 mt-1">
              Free
            </span>
          </button>
          <button
            type="button"
            onClick={() => updateForm("deliveryMethod", "express")}
            className={cn(
              "flex flex-col gap-1 rounded-xl border-2 p-4 transition-all cursor-pointer text-left",
              form.deliveryMethod === "express"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50",
            )}
          >
            <span className="text-sm font-semibold">Express Delivery</span>
            <span className="text-xs text-muted-foreground">
              Same day / Next day
            </span>
            <span className="text-xs font-semibold text-amber-500 mt-1">
              +Rs. {EXPRESS_DELIVERY_FEE}
            </span>
          </button>
        </div>
      </div>

      <Separator />

      <div className="space-y-3 text-sm">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-4 w-4 text-muted-foreground" />
          <span className="font-semibold text-sm">Order Summary</span>
        </div>

        <div className="space-y-2 max-h-48 overflow-y-auto">
          {cartItems.length === 0 ? (
            <p className="text-muted-foreground text-xs">No items in cart</p>
          ) : (
            cartItems.map((item) => {
              const itemPrice =
                (item.product?.price || 0) +
                (item.variant?.price_adjustment || 0);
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
            })
          )}
        </div>

        <Separator />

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
          <Separator />
          <div className="flex justify-between font-semibold text-base">
            <span>Grand Total</span>
            <span>Rs. {grandTotal.toLocaleString()}</span>
          </div>
        </div>
      </div>

      <Separator />

      <Button
        type="button"
        className="w-full h-14 text-base font-bold"
        onClick={onPlaceOrder}
        disabled={processing}
      >
        {processing ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Placing Order...
          </>
        ) : (
          `Place Order \u2014 Rs. ${grandTotal.toLocaleString()}`
        )}
      </Button>
    </div>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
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

function CheckoutStepper() {
  const [step, setStep] = useState(1);
  const [processing, setProcessing] = useState(false);
  const { form } = useCheckoutStore();
  const { cartItems, clearCart } = useCart();
  const navigate = useNavigate();

  const canContinueStep1 =
    form.name.trim().length > 0 &&
    form.email.trim().length > 0 &&
    form.phoneVerified;
  const canContinueStep2 =
    form.city.trim().length > 0 &&
    form.area.trim().length > 0 &&
    form.street.trim().length > 0;

  const isContinueDisabled =
    (step === 1 && !canContinueStep1) || (step === 2 && !canContinueStep2);

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleContinue = () => {
    if (step < 3) setStep(step + 1);
  };

  const handlePlaceOrder = useCallback(async () => {
    setProcessing(true);
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) throw new Error("Not authenticated");

      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 9).toUpperCase()}`;

      const subtotal = cartItems.reduce((sum, item) => {
        const price = item.product?.price || 0;
        const adjustment = item.variant?.price_adjustment || 0;
        return sum + (price + adjustment) * item.quantity;
      }, 0);

      const deliveryFee =
        form.deliveryMethod === "express"
          ? EXPRESS_DELIVERY_FEE
          : STANDARD_DELIVERY_FEE;
      const total = subtotal + deliveryFee;

      const metadataNotes = JSON.stringify({
        name: form.name,
        email: form.email,
        phone: form.phone,
        delivery_method: form.deliveryMethod,
        payment_method: "cod",
      });

      const { data: orderData, error: orderError } = await supabase
        .from("orders")
        .insert({
          user_id: user.id,
          order_number: orderNumber,
          subtotal,
          shipping_cost: deliveryFee,
          total_amount: total,
          status: "pending",
          shipping_address_line1: form.street,
          shipping_address_line2: form.landmark || null,
          shipping_city: form.city,
          shipping_state: form.area,
          shipping_postal_code: "",
          shipping_country: "Pakistan",
          notes: metadataNotes,
          created_at: new Date().toISOString(),
        })
        .select("id")
        .single();

      if (orderError) throw orderError;

      const orderItems = cartItems.map((item) => ({
        order_id: orderData.id,
        product_id: item.product_id,
        quantity: item.quantity,
        price:
          (item.product?.price || 0) + (item.variant?.price_adjustment || 0),
        product_name: item.product?.name || "Unknown",
        size: item.variant?.size || null,
        color: item.variant?.color || null,
      }));

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(orderItems);

      if (itemsError) throw itemsError;

      await clearCart();
      navigate(`/order-confirmation?orderId=${orderData.id}`);
    } catch {
      toast.error("Failed to place order. Please try again.");
    } finally {
      setProcessing(false);
    }
  }, [form, cartItems, clearCart, navigate]);

  return (
    <div className="min-h-screen flex flex-col bg-muted dark:bg-card">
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
          <StepProgress currentStep={step} />
        </div>

        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold shadow-sm">
                  {step}
                </div>
                {STEPS[step - 1].label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {step === 1 && <PersonalInfoStep />}
              {step === 2 && <DeliveryLocationStep />}
              {step === 3 && (
                <PaymentStep
                  onPlaceOrder={handlePlaceOrder}
                  processing={processing}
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
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            {step === 1 || step === 2 ? (
              <Button
                type="button"
                onClick={handleContinue}
                disabled={isContinueDisabled}
              >
                Continue
              </Button>
            ) : null}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <RequireAuth>
      <CheckoutFormProvider>
        <CheckoutStepper />
      </CheckoutFormProvider>
    </RequireAuth>
  );
}
