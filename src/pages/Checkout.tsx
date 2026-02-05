import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useCart } from "@/hooks/useCart";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { trackBeginCheckout, formatProduct, trackAddShippingInfo, trackAddPaymentInfo } from "@/lib/analytics";
import { ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { checkoutSchema, CheckoutFormData } from "@/lib/validation/checkout";

// Sub-components
import { ContactInformation } from "@/components/checkout/ContactInformation";
import { ShippingAddress } from "@/components/checkout/ShippingAddress";
import { DeliveryMethod } from "@/components/checkout/DeliveryMethod";
import { PaymentMethod } from "@/components/checkout/PaymentMethod";
import { OrderSummary } from "@/components/checkout/OrderSummary";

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
  const [appliedDiscount, setAppliedDiscount] = useState<any>();
  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "cod">("cod");
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [selectedShippingMethod, setSelectedShippingMethod] = useState<ShippingMethod | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    getValues
  } = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      email: "",
      phone: "",
      firstName: "",
      lastName: "",
      address: "",
      city: "",
      state: "",
      zip: "",
      country: "United States",
    }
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
          setSelectedShippingMethod(data[0]);
        }
      }
    };

    fetchShippingMethods();
  }, []);

  // Auto-fill user data
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) return;

        const [{ data: profile }, { data: addresses }] = await Promise.all([
          supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle(),
          supabase.from('customer_addresses')
            .select('*')
            .eq('user_id', session.user.id)
            .order('is_default', { ascending: false })
            .limit(1)
        ]);

        const defaultAddress = addresses?.[0];
        if (profile || defaultAddress) {
          const fullName = defaultAddress?.full_name || profile?.full_name || "";
          const [firstName = "", ...lastNameParts] = fullName.split(" ");

          reset({
            email: profile?.email || session.user.email || "",
            phone: defaultAddress?.phone || profile?.phone || "",
            firstName,
            lastName: lastNameParts.join(" "),
            address: defaultAddress?.address_line1 || profile?.address_line1 || "",
            city: defaultAddress?.city || profile?.city || "",
            state: defaultAddress?.state || profile?.state || "",
            zip: defaultAddress?.postal_code || profile?.postal_code || "",
            country: defaultAddress?.country || profile?.country || "United States",
          });
          toast.success("Profile information loaded");
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    };

    fetchUserData();
  }, [reset]);

  useEffect(() => {
    if (!loading && cartItems.length > 0) {
      const items = cartItems.map((item, index) =>
        formatProduct({
          id: item.product?.id,
          name: item.product?.name,
          price: (item.product?.price || 0) + (item.variant?.price_adjustment || 0),
        }, item.quantity, index)
      );
      trackBeginCheckout(subtotal, items);
    }
  }, [loading, cartItems.length === 0]);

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

  const shipping = selectedShippingMethod?.base_cost ?? 0;
  const discountAmount = appliedDiscount?.amount ?? 0;
  const tax = (subtotal - discountAmount) * 0.08;
  const total = subtotal - discountAmount + shipping + tax;

  const handleStripeCheckout = async () => {
    setProcessing(true);

    const items = cartItems.map((item, index) =>
      formatProduct({
        id: item.product?.id,
        name: item.product?.name,
        price: (item.product?.price || 0) + (item.variant?.price_adjustment || 0),
      }, item.quantity, index)
    );
    trackAddPaymentInfo(total, "Stripe", items);
    trackAddShippingInfo(total, selectedShippingMethod?.name || "Standard", items);

    let isValid = false;
    await handleSubmit(
      () => { isValid = true; },
      () => { isValid = false; }
    )();
    if (!isValid) return;

    const formData = getValues();

    try {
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
            delivery_notes: formData.deliveryNotes,
          },
        },
      });

      if (error) throw error;
      if (data?.url) window.location.href = data.url;
    } catch (error: any) {
      toast.error(error.message || "Stripe checkout failed");
    } finally {
      setProcessing(false);
    }
  };

  const handlePlaceOrder = async () => {
    setProcessing(true);

    const items = cartItems.map((item, index) =>
      formatProduct({
        id: item.product?.id,
        name: item.product?.name,
        price: (item.product?.price || 0) + (item.variant?.price_adjustment || 0),
      }, item.quantity, index)
    );
    trackAddPaymentInfo(total, "Cash on Delivery", items);
    trackAddShippingInfo(total, selectedShippingMethod?.name || "Standard", items);

    let isValid = false;
    await handleSubmit(
      () => { isValid = true; },
      () => { isValid = false; }
    )();
    if (!isValid) return;

    const formData = getValues();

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
          delivery_notes: formData.deliveryNotes,
        },
      });

      if (error) throw error;

      toast.success("Order placed successfully!");
      localStorage.removeItem('guest_cart');
      navigate(`/order-success?order=${data.order_number}`);
    } catch (error: any) {
      toast.error(error.message || "Checkout failed");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50/50 to-pink-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-amber-50 via-orange-50/50 to-pink-50">
      <Navigation />

      <div className="container mx-auto px-4 py-12 flex-1">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4 mb-8"
        >
          <Button variant="ghost" size="icon" className="rounded-full bg-white/40 hover:bg-white/60" onClick={() => navigate("/cart")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-4xl font-display font-bold">Checkout</h1>
        </motion.div>

        <form onSubmit={(e) => e.preventDefault()} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <ContactInformation register={register} errors={errors} />
            <ShippingAddress register={register} errors={errors} />

            <DeliveryMethod
              shippingMethods={shippingMethods}
              selectedMethod={selectedShippingMethod || undefined}
              onSelect={setSelectedShippingMethod}
            />

            <PaymentMethod
              method={paymentMethod}
              onSelect={setPaymentMethod}
              processing={processing}
              onPlaceOrder={handlePlaceOrder}
              onStripeCheckout={handleStripeCheckout}
              isCartEmpty={cartItems.length === 0}
            />
          </div>

          <div className="lg:col-span-1">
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
          </div>
        </form>
      </div>

      <Footer />
    </div>
  );
};

export default Checkout;
