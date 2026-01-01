import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useNavigate } from "react-router-dom";
import { useCart } from "@/hooks/useCart";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { AlertCircle, Truck, Zap } from "lucide-react";
import { PromoCodeInput } from "@/components/PromoCodeInput";

interface ShippingMethod {
  id: string;
  name: string;
  description: string;
  base_cost: number;
  estimated_days_min: number;
  estimated_days_max: number;
}

const Checkout = () => {
  const navigate = useNavigate();
  const { cartItems, loading } = useCart();
  const [processing, setProcessing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [appliedDiscount, setAppliedDiscount] = useState<{
    id: string;
    amount: number;
    type: string;
    value: number;
    code: string;
  } | undefined>();
  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "cod">("cod");
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [selectedShippingMethod, setSelectedShippingMethod] = useState<ShippingMethod | null>(null);
  const [formData, setFormData] = useState({
    email: "",
    phone: "",
    firstName: "",
    lastName: "",
    address: "",
    city: "",
    state: "",
    zip: "",
    country: "",
  });

  // Fetch shipping methods
  useEffect(() => {
    const fetchShippingMethods = async () => {
      const { data, error } = await supabase
        .from('shipping_methods')
        .select('*')
        .eq('active', true)
        .order('base_cost', { ascending: true });
      
      if (!error && data) {
        setShippingMethods(data);
        if (data.length > 0) {
          setSelectedShippingMethod(data[0]); // Default to cheapest
        }
      }
    };
    
    fetchShippingMethods();
  }, []);

  // Auto-fill user data from database
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) return;

        // Fetch user profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .maybeSingle();

        // Fetch default address or first available address
        const { data: addresses } = await supabase
          .from('customer_addresses')
          .select('*')
          .eq('user_id', session.user.id)
          .order('is_default', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(1);

        const defaultAddress = addresses?.[0];

        // Auto-fill form with profile and address data
        if (profile || defaultAddress) {
          const fullName = defaultAddress?.full_name || profile?.full_name || "";
          const [firstName = "", ...lastNameParts] = fullName.split(" ");
          const lastName = lastNameParts.join(" ");

          setFormData({
            email: profile?.email || session.user.email || "",
            phone: defaultAddress?.phone || profile?.phone || "",
            firstName: firstName,
            lastName: lastName,
            address: defaultAddress?.address_line1 || profile?.address_line1 || "",
            city: defaultAddress?.city || profile?.city || "",
            state: defaultAddress?.state || profile?.state || "",
            zip: defaultAddress?.postal_code || profile?.postal_code || "",
            country: defaultAddress?.country || profile?.country || "",
          });

          if (profile || defaultAddress) {
            toast.success("Your information has been loaded", { duration: 2000 });
          }
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    };

    fetchUserData();
  }, []);

  useEffect(() => {
    if (!loading && cartItems.length === 0) {
      toast.error("Your cart is empty");
      navigate("/cart");
    }
  }, [loading, cartItems, navigate]);

  const subtotal = cartItems.reduce((sum, item) => {
    const price = item.product?.price || 0;
    const adjustment = item.variant?.price_adjustment || 0;
    return sum + (price + adjustment) * item.quantity;
  }, 0);

  const shipping = selectedShippingMethod?.base_cost ?? 9.99;
  const discountAmount = appliedDiscount?.amount ?? 0;
  const tax = (subtotal - discountAmount) * 0.08;
  const total = subtotal - discountAmount + shipping + tax;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setFormData({ ...formData, [id]: value });
    
    // Clear error when user starts typing
    if (errors[id]) {
      setErrors({ ...errors, [id]: "" });
    }
  };

  const validateField = (field: string, value: string): string => {
    switch (field) {
      case "email":
        if (!value) return "Email is required";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Invalid email format";
        return "";
      case "firstName":
      case "lastName":
        if (!value) return "This field is required";
        if (value.length < 2) return "Must be at least 2 characters";
        return "";
      case "address":
        if (!value) return "Address is required";
        if (value.length < 5) return "Address must be at least 5 characters";
        return "";
      case "city":
      case "state":
      case "country":
        if (!value) return "This field is required";
        return "";
      case "zip":
        if (!value) return "ZIP code is required";
        if (!/^\d{5}(-\d{4})?$/.test(value)) return "Invalid ZIP code format";
        return "";
      default:
        return "";
    }
  };

  const validateForm = (): boolean => {
    const required = ["email", "firstName", "lastName", "address", "city", "state", "zip", "country"];
    const newErrors: Record<string, string> = {};
    
    required.forEach(field => {
      const error = validateField(field, formData[field as keyof typeof formData]);
      if (error) newErrors[field] = error;
    });
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleStripeCheckout = async () => {
    // Validate form before processing
    if (!validateForm()) {
      toast.error("Please fill in all required fields correctly");
      return;
    }

    setProcessing(true);

    try {
      // Call Stripe checkout edge function
      const { data, error } = await supabase.functions.invoke('stripe-checkout', {
        body: {
          guest_shipping: {
            email: formData.email,
            phone: formData.phone,
            full_name: `${formData.firstName} ${formData.lastName}`.trim(),
            address_line1: formData.address,
            city: formData.city,
            state: formData.state,
            postal_code: formData.zip,
            country: formData.country,
          },
        },
      });

      if (error) {
        console.error('Stripe checkout error:', error);
        toast.error(error.message || "Failed to create checkout session");
        setProcessing(false);
        return;
      }

      if (data?.url) {
        // Redirect to Stripe checkout
        window.location.href = data.url;
      } else {
        toast.error("Failed to get checkout URL");
        setProcessing(false);
      }
    } catch (error) {
      console.error('Checkout error:', error);
      toast.error("An error occurred during checkout");
      setProcessing(false);
    }
  };

  const handlePlaceOrder = async () => {
    // Validate form before processing
    if (!validateForm()) {
      toast.error("Please fill in all required fields correctly");
      return;
    }

    setProcessing(true);

    try {
      const items = cartItems.map(item => ({
        product_id: item.product_id,
        variant_id: item.variant_id,
        quantity: item.quantity,
        price: (item.product?.price || 0) + (item.variant?.price_adjustment || 0),
      }));

      const { data, error } = await supabase.functions.invoke("checkout", {
        body: {
          items,
          guest_shipping: {
            email: formData.email,
            phone: formData.phone,
            full_name: `${formData.firstName} ${formData.lastName}`.trim(),
            address_line1: formData.address,
            city: formData.city,
            state: formData.state,
            postal_code: formData.zip,
            country: formData.country,
          },
          discount_code: appliedDiscount?.code,
          shipping_method_id: selectedShippingMethod?.id,
        },
      });

      if (error) {
        if (error.message?.includes("400") || error.message?.includes("Validation")) {
          toast.error("Invalid order data. Please check your information.");
          return;
        }
        throw error;
      }

      // Cash on Delivery - order is created, redirect to success
      toast.success("Order placed successfully! Pay on delivery.");
      
      // Clear local guest cart
      localStorage.removeItem('guest_cart');
      
      navigate(`/order-success?order=${data.order_number}`);
      
    } catch (error: any) {
      toast.error(error.message || "Checkout failed. Please try again.");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold mb-8">Checkout</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Checkout Form */}
          <div className="lg:col-span-2 space-y-8">
            {/* Contact Information */}
            <div className="border rounded-lg p-6">
              <h2 className="text-xl font-bold mb-6">Contact Information</h2>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input 
                    id="email" 
                    type="email" 
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={errors.email ? "border-destructive" : ""}
                    required
                  />
                  {errors.email && (
                    <p className="text-sm text-destructive mt-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.email}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input 
                    id="phone" 
                    type="tel" 
                    placeholder="+1 (555) 000-0000"
                    value={formData.phone}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            <div className="border rounded-lg p-6">
              <h2 className="text-xl font-bold mb-6">Shipping Address</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input 
                    id="firstName" 
                    placeholder="John"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    className={errors.firstName ? "border-destructive" : ""}
                    required
                  />
                  {errors.firstName && (
                    <p className="text-sm text-destructive mt-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.firstName}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input 
                    id="lastName" 
                    placeholder="Doe"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    className={errors.lastName ? "border-destructive" : ""}
                    required
                  />
                  {errors.lastName && (
                    <p className="text-sm text-destructive mt-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.lastName}
                    </p>
                  )}
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="address">Address *</Label>
                  <Input 
                    id="address" 
                    placeholder="123 Main St"
                    value={formData.address}
                    onChange={handleInputChange}
                    className={errors.address ? "border-destructive" : ""}
                    required
                  />
                  {errors.address && (
                    <p className="text-sm text-destructive mt-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.address}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="city">City *</Label>
                  <Input 
                    id="city" 
                    placeholder="New York"
                    value={formData.city}
                    onChange={handleInputChange}
                    className={errors.city ? "border-destructive" : ""}
                    required
                  />
                  {errors.city && (
                    <p className="text-sm text-destructive mt-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.city}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="state">State *</Label>
                  <Input 
                    id="state" 
                    placeholder="NY"
                    value={formData.state}
                    onChange={handleInputChange}
                    className={errors.state ? "border-destructive" : ""}
                    required
                  />
                  {errors.state && (
                    <p className="text-sm text-destructive mt-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.state}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="zip">ZIP Code *</Label>
                  <Input 
                    id="zip" 
                    placeholder="10001"
                    value={formData.zip}
                    onChange={handleInputChange}
                    className={errors.zip ? "border-destructive" : ""}
                    required
                  />
                  {errors.zip && (
                    <p className="text-sm text-destructive mt-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.zip}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="country">Country *</Label>
                  <Input 
                    id="country" 
                    placeholder="United States"
                    value={formData.country}
                    onChange={handleInputChange}
                    className={errors.country ? "border-destructive" : ""}
                    required
                  />
                  {errors.country && (
                    <p className="text-sm text-destructive mt-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.country}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Delivery Method */}
            <div className="border rounded-lg p-6">
              <h2 className="text-xl font-bold mb-6">Delivery Method</h2>
              <div className="space-y-3">
                {shippingMethods.map((method) => (
                  <div
                    key={method.id}
                    className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                      selectedShippingMethod?.id === method.id
                        ? "border-primary bg-primary/5"
                        : "border-muted hover:border-muted-foreground/50"
                    }`}
                    onClick={() => setSelectedShippingMethod(method)}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shippingMethod"
                        value={method.id}
                        checked={selectedShippingMethod?.id === method.id}
                        onChange={() => setSelectedShippingMethod(method)}
                        className="w-4 h-4 text-primary cursor-pointer"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          {method.name.toLowerCase().includes('express') ? (
                            <Zap className="h-4 w-4 text-amber-500" />
                          ) : (
                            <Truck className="h-4 w-4 text-blue-500" />
                          )}
                          <h3 className="font-semibold">{method.name}</h3>
                          <span className="ml-auto font-bold text-primary">
                            ${method.base_cost.toFixed(2)}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          {method.description} ({method.estimated_days_min}-{method.estimated_days_max} business days)
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Method */}
            <div className="border rounded-lg p-6">
              <h2 className="text-xl font-bold mb-6">Payment Method</h2>
              <div className="space-y-6">
                {/* Payment Method Selection */}
                <div className="space-y-3">
                  <div 
                    className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                      paymentMethod === "cod" 
                        ? "border-primary bg-primary/5" 
                        : "border-muted hover:border-muted-foreground/50"
                    }`}
                    onClick={() => setPaymentMethod("cod")}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="cod"
                        checked={paymentMethod === "cod"}
                        onChange={() => setPaymentMethod("cod")}
                        className="w-4 h-4 text-primary cursor-pointer"
                      />
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg">Cash on Delivery</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          Pay with cash when your order is delivered to your doorstep
                        </p>
                      </div>
                    </div>
                  </div>

                  <div 
                    className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                      paymentMethod === "stripe" 
                        ? "border-primary bg-primary/5" 
                        : "border-muted hover:border-muted-foreground/50"
                    }`}
                    onClick={() => setPaymentMethod("stripe")}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="stripe"
                        checked={paymentMethod === "stripe"}
                        onChange={() => setPaymentMethod("stripe")}
                        className="w-4 h-4 text-primary cursor-pointer"
                      />
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg">Credit/Debit Card</h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          Secure online payment via Stripe (Credit Card, Debit Card)
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Payment Action Button */}
                {paymentMethod === "cod" ? (
                  <div className="space-y-3">
                    <Button
                      onClick={handlePlaceOrder}
                      disabled={processing || cartItems.length === 0}
                      className="w-full"
                      size="lg"
                    >
                      {processing ? "Processing..." : "Place Order (Cash on Delivery)"}
                    </Button>
                    <Alert className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
                      <AlertCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                      <AlertDescription className="text-green-800 dark:text-green-200">
                        You will pay in cash when your order arrives. Please keep the exact amount ready.
                      </AlertDescription>
                    </Alert>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <Button
                      onClick={handleStripeCheckout}
                      disabled={processing || cartItems.length === 0}
                      className="w-full"
                      size="lg"
                    >
                      {processing ? "Processing..." : "Proceed to Secure Payment"}
                    </Button>
                    <Alert className="bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
                      <AlertCircle className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      <AlertDescription className="text-blue-800 dark:text-blue-200">
                        You'll be securely redirected to Stripe to complete your payment. Your cart will be preserved.
                      </AlertDescription>
                    </Alert>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="border rounded-lg p-6 sticky top-24">
              <h2 className="text-xl font-bold mb-6">Order Summary</h2>
              
              <div className="space-y-2 mb-4">
                {cartItems.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span>
                      {item.product?.name} x {item.quantity}
                      {item.variant && ` (${item.variant.size || ""} ${item.variant.color || ""})`}
                    </span>
                    <span>${((item.product?.price || 0) + (item.variant?.price_adjustment || 0)) * item.quantity}</span>
                  </div>
                ))}
              </div>

              {/* Promo Code */}
              <div className="mb-6 pb-4 border-b">
                <label className="text-sm font-medium mb-2 block">Promo Code</label>
                <PromoCodeInput 
                  subtotal={subtotal} 
                  onDiscountApplied={setAppliedDiscount} 
                  onDiscountRemoved={() => setAppliedDiscount(undefined)} 
                  appliedDiscount={appliedDiscount} 
                />
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-semibold">${subtotal.toFixed(2)}</span>
                </div>
                {appliedDiscount && (
                  <div className="flex justify-between text-accent">
                    <span>Discount ({appliedDiscount.code})</span>
                    <span>-${discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Shipping ({selectedShippingMethod?.name || 'Standard'})
                  </span>
                  <span className="font-semibold">${shipping.toFixed(2)}</span>
                </div>
                {selectedShippingMethod && (
                  <div className="text-xs text-muted-foreground">
                    Est. delivery: {selectedShippingMethod.estimated_days_min}-{selectedShippingMethod.estimated_days_max} business days
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax (8%)</span>
                  <span className="font-semibold">${tax.toFixed(2)}</span>
                </div>
                <div className="border-t pt-3 flex justify-between text-lg">
                  <span className="font-bold">Total</span>
                  <span className="font-bold">${total.toFixed(2)}</span>
                </div>
              </div>

              <div className="text-center text-sm text-muted-foreground">
                Proceed to checkout to complete your purchase
              </div>
              
              <p className="text-xs text-muted-foreground text-center mt-4">
                By placing your order, you agree to our Terms & Conditions
              </p>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Checkout;
