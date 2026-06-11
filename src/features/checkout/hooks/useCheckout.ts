import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import { toast } from "sonner";
import { useCart } from "@/app/providers/CartContext";
import { useAuth } from "@/app/providers/AuthContext";
import { localStorage, STORAGE_KEYS } from "@/shared/lib/storage";
import {
  checkoutSchema,
  CheckoutFormData,
} from "@/shared/lib/validation/checkout";
import {
  normalizePhoneNumber,
  getOperatorFromNumber,
  type Operator,
} from "@/shared/lib/phone";
import {
  trackBeginCheckout,
  formatProduct,
  trackAddShippingInfo,
  trackAddPaymentInfo,
} from "@/shared/lib/analytics";

const TAX_RATE = 0.17; // Pakistan GST — update via store settings in future

export interface CustomerAddress {
  id: string;
  full_name: string;
  phone: string | null;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean | null;
  address_type: string | null;
}

interface ShippingMethod {
  id: string;
  name: string;
  description: string | null;
  base_cost: number;
  estimated_days_min: number | null;
  estimated_days_max: number | null;
  active?: boolean | null;
}

export const useCheckout = () => {
  const navigate = useNavigate();
  const { cartItems, loading: cartLoading } = useCart();
  const { user } = useAuth();
  const [processing, setProcessing] = useState(false);
  const [appliedDiscount, setAppliedDiscount] = useState<
    | {
        code: string;
        amount: number;
        id?: string;
        type?: string;
        value?: number;
      }
    | undefined
  >();
  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "cod">("cod");
  const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
  const [selectedShippingMethod, setSelectedShippingMethod] =
    useState<ShippingMethod | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null,
  );
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileEmail, setProfileEmail] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [detectedOperator, setDetectedOperator] = useState<Operator | null>(
    null,
  );
  const [selectedOperator, setSelectedOperator] = useState<Operator | null>(
    null,
  );
  const [operatorVerified, setOperatorVerified] = useState(false);
  const [operatorError, setOperatorError] = useState<string | null>(null);

  const form = useForm<CheckoutFormData>({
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
      country: "Pakistan",
      deliveryNotes: "",
    },
  });

  const { reset, handleSubmit, getValues, watch } = form;

  const phoneValue = watch("phone");

  useEffect(() => {
    setSelectedOperator(null);
    setOperatorVerified(false);
    setOperatorError(null);

    if (!phoneValue) {
      setDetectedOperator(null);
      return;
    }

    const normalized = normalizePhoneNumber(phoneValue);
    if (normalized) {
      const operator = getOperatorFromNumber(normalized);
      setDetectedOperator(operator);
    } else {
      setDetectedOperator(null);
    }
  }, [phoneValue]);

  const handleOperatorSelect = async (op: Operator) => {
    setSelectedOperator(op);
    setOperatorError(null);

    try {
      const { data, error } = await supabase.functions.invoke(
        "verify-operator",
        {
          body: { phone: phoneValue, operator: op },
        },
      );

      if (error) throw error;

      if (data?.valid) {
        setOperatorVerified(true);
      } else {
        setOperatorVerified(false);
        setOperatorError(
          "Verification failed. Please select the correct network for this number.",
        );
      }
    } catch {
      setOperatorVerified(false);
      setOperatorError("Unable to verify operator. Please try again.");
    }
  };

  // Fetch shipping methods
  const shippingQuery = useQuery({
    queryKey: ["shipping-methods"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shipping_methods")
        .select("*")
        .eq("active", true)
        .order("base_cost", { ascending: true });

      if (!error && data && data.length > 0) {
        return data as ShippingMethod[];
      }
      return null;
    },
    staleTime: 300_000,
  });

  useEffect(() => {
    const methods = shippingQuery.data;
    const fallback: ShippingMethod[] = [
      {
        id: "standard",
        name: "Standard Delivery",
        description: "Delivered to your doorstep",
        base_cost: 0,
        estimated_days_min: 3,
        estimated_days_max: 5,
        active: true,
      },
    ];

    if (methods && methods.length > 0) {
      setShippingMethods(methods);
      setSelectedShippingMethod((prev) => prev ?? methods[0]);
    } else if (!shippingQuery.isLoading) {
      setShippingMethods(fallback);
      setSelectedShippingMethod((prev) => prev ?? fallback[0]);
    }
  }, [shippingQuery.data, shippingQuery.isLoading]);

  // Helper: apply address data to the form
  const applyAddressToForm = useCallback(
    (address: CustomerAddress | null, email: string, phone: string) => {
      if (address) {
        const [firstName = "", ...lastNameParts] = (
          address.full_name || ""
        ).split(" ");
        reset({
          email,
          phone: address.phone || phone || "",
          firstName,
          lastName: lastNameParts.join(" "),
          address: address.address_line1 || "",
          city: address.city || "",
          state: address.state || "",
          zip: address.postal_code || "",
          country: address.country || "Pakistan",
        });
      } else {
        // "New address" — clear shipping fields but keep contact info
        reset({
          email,
          phone: phone || "",
          firstName: "",
          lastName: "",
          address: "",
          city: "",
          state: "",
          zip: "",
          country: "Pakistan",
        });
      }
    },
    [reset],
  );

  // Auto-fill user data — fetch ALL saved addresses
  const profileQuery = useQuery({
    queryKey: ["checkout-profile", user?.id],
    queryFn: async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return null;

      const [profileResult, addressesResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .maybeSingle(),
        supabase
          .from("customer_addresses")
          .select("*")
          .eq("user_id", session.user.id)
          .order("is_default", { ascending: false })
          .order("created_at", { ascending: false }),
      ]);

      return {
        profile: profileResult.data ?? null,
        addresses: (addressesResult.data ?? []) as CustomerAddress[],
        session,
      };
    },
    staleTime: 60_000,
  });

  useEffect(() => {
    const profileData = profileQuery.data;
    if (!profileData) return;

    const { profile, addresses, session } = profileData;
    const email = profile?.email || session.user.email || "";
    const phone = profile?.phone || "";
    setProfileEmail(email);
    setProfilePhone(phone);

    if (addresses.length > 0) {
      setSavedAddresses(addresses);
      const defaultAddr = addresses[0];
      setSelectedAddressId(defaultAddr.id);
      applyAddressToForm(defaultAddr, email, phone);
    } else if (profile) {
      const fullName = profile.full_name || "";
      const [firstName = "", ...lastNameParts] = fullName.split(" ");
      reset({
        email,
        phone,
        firstName,
        lastName: lastNameParts.join(" "),
        address: profile.address_line1 || "",
        city: profile.city || "",
        state: profile.state || "",
        zip: profile.postal_code || "",
        country: profile.country || "Pakistan",
      });
    }

    setProfileLoading(false);
  }, [profileQuery.data, reset, applyAddressToForm]);

  // When user picks a different saved address, re-populate the form
  const handleSelectAddress = useCallback(
    (addressId: string | null) => {
      setSelectedAddressId(addressId);
      if (addressId === null) {
        // "Use a new address"
        applyAddressToForm(null, profileEmail, profilePhone);
        return;
      }
      const addr = savedAddresses.find((a) => a.id === addressId);
      if (addr) {
        applyAddressToForm(addr, profileEmail, profilePhone);
      }
    },
    [savedAddresses, profileEmail, profilePhone, applyAddressToForm],
  );

  // Analytics: Begin Checkout
  useEffect(() => {
    if (!cartLoading && cartItems.length > 0) {
      const items = cartItems.map((item, index) =>
        formatProduct(
          {
            id: item.product?.id,
            name: item.product?.name,
            price:
              (item.product?.price || 0) +
              (item.variant?.price_adjustment || 0),
          },
          item.quantity,
          index,
        ),
      );
      trackBeginCheckout(subtotal, items);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartLoading]);

  // Redirect if cart is empty
  useEffect(() => {
    if (!cartLoading && cartItems.length === 0) {
      navigate("/cart");
    }
  }, [cartLoading, cartItems.length, navigate]);

  const subtotal = cartItems.reduce((sum, item) => {
    const price = item.product?.price || 0;
    const adjustment = item.variant?.price_adjustment || 0;
    return sum + (price + adjustment) * item.quantity;
  }, 0);

  const shipping = selectedShippingMethod?.base_cost ?? 0;
  const discountAmount = appliedDiscount?.amount ?? 0;
  const tax = (subtotal - discountAmount) * TAX_RATE;
  const total = subtotal - discountAmount + shipping + tax;

  const handleStripeCheckout = async () => {
    setProcessing(true);

    let isValid = false;
    await handleSubmit(
      () => {
        isValid = true;
      },
      () => {
        isValid = false;
      },
    )();
    if (!isValid) {
      setProcessing(false);
      return;
    }

    if (!operatorVerified) {
      toast.error(
        "Please verify your phone number's network operator before proceeding.",
      );
      setProcessing(false);
      return;
    }

    const items = cartItems.map((item, index) =>
      formatProduct(
        {
          id: item.product?.id,
          name: item.product?.name,
          price:
            (item.product?.price || 0) + (item.variant?.price_adjustment || 0),
        },
        item.quantity,
        index,
      ),
    );
    trackAddPaymentInfo(total, "Stripe", items);
    trackAddShippingInfo(
      total,
      selectedShippingMethod?.name || "Standard",
      items,
    );

    const formData = getValues();

    try {
      const { data, error } = await supabase.functions.invoke(
        "stripe-checkout",
        {
          body: {
            discount_code: appliedDiscount?.code,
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
        },
      );

      if (error) throw error;
      if (data?.url) {
        window.location.href = data.url;
        return;
      }
      toast.error("Payment session could not be started. Please try again.");
    } catch (err: unknown) {
      const message =
        err &&
        typeof err === "object" &&
        "message" in err &&
        typeof (err as { message: unknown }).message === "string"
          ? (err as { message: string }).message
          : "Stripe checkout failed. Please try again.";
      toast.error(message);
    } finally {
      setProcessing(false);
    }
  };

  const handlePlaceOrder = async () => {
    setProcessing(true);

    let isValid = false;
    await handleSubmit(
      () => {
        isValid = true;
      },
      () => {
        isValid = false;
      },
    )();
    if (!isValid) {
      setProcessing(false);
      return;
    }

    if (!operatorVerified) {
      toast.error(
        "Please verify your phone number's network operator before proceeding.",
      );
      setProcessing(false);
      return;
    }

    const items = cartItems.map((item, index) =>
      formatProduct(
        {
          id: item.product?.id,
          name: item.product?.name,
          price:
            (item.product?.price || 0) + (item.variant?.price_adjustment || 0),
        },
        item.quantity,
        index,
      ),
    );
    trackAddPaymentInfo(total, "Cash on Delivery", items);
    trackAddShippingInfo(
      total,
      selectedShippingMethod?.name || "Standard",
      items,
    );

    const formData = getValues();

    try {
      const itemsPayload = cartItems.map((item) => ({
        product_id: item.product_id,
        variant_id: item.variant_id,
        quantity: item.quantity,
        price:
          (item.product?.price || 0) + (item.variant?.price_adjustment || 0),
      }));

      const { data, error } = await supabase.functions.invoke("checkout", {
        body: {
          items: itemsPayload,
          guest_shipping: {
            email: formData.email,
            phone: formData.phone,
            full_name: `${formData.firstName} ${formData.lastName}`.trim(),
            address_line1: formData.address,
            address_line2: formData.deliveryNotes || undefined,
            city: formData.city,
            state: formData.state,
            postal_code: formData.zip,
            country: formData.country,
            delivery_notes: formData.deliveryNotes || undefined,
          },
          discount_code: appliedDiscount?.code,
          // Only send real DB UUIDs; skip the local "standard" fallback id
          shipping_method_id:
            selectedShippingMethod?.id &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
              selectedShippingMethod.id,
            )
              ? selectedShippingMethod.id
              : undefined,
          delivery_notes: formData.deliveryNotes || undefined,
        },
      });

      if (error) throw error;
      const orderNum = data?.order_number;
      if (!orderNum) {
        toast.error(
          "Order was created but confirmation could not be loaded. Check your orders.",
        );
        setProcessing(false);
        return;
      }

      toast.success("Order placed successfully!");
      localStorage.removeItem(STORAGE_KEYS.GUEST_CART);
      navigate(`/order-success?order=${orderNum}`);
    } catch (err: unknown) {
      const message =
        err &&
        typeof err === "object" &&
        "message" in err &&
        typeof (err as { message: unknown }).message === "string"
          ? (err as { message: string }).message
          : "Checkout failed. Please try again.";
      toast.error(message);
    } finally {
      setProcessing(false);
    }
  };

  return {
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
  };
};
