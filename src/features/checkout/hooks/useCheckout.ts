"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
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
} from "@/shared/lib/phone";
import {
  trackBeginCheckout,
  formatProduct,
  trackAddShippingInfo,
  trackAddPaymentInfo,
} from "@/shared/lib/analytics";
import { useGeolocation } from "./useGeolocation";
import { getEffectiveUnitPrice } from "@/entities/product/lib/price";
import { getCSRFToken } from "@/features/auth/lib/csrf";

const TAX_RATE = 0.08;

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
  const router = useRouter();
  const { cartItems, loading: cartLoading, clearCart } = useCart();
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
  const paymentMethod = "cod" as const;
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

  const geolocation = useGeolocation(user?.id);

  const form = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      email: "",
      phone: "",
      firstName: "",
      lastName: "",
      area: "",
      address: "",
      apartment: "",
      zip: "",
      deliveryNotes: "",
    },
  });

  const { reset, handleSubmit, getValues } = form;

  const shippingQuery = useQuery({
    queryKey: ["shipping-methods"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shipping_methods")
        .select("*")
        .eq("active", true)
        .order("base_cost", { ascending: true });

      if (error) throw error;
      return (data ?? []) as ShippingMethod[];
    },
    staleTime: 300_000,
  });

  useEffect(() => {
    const methods = shippingQuery.data ?? [];
    setShippingMethods(methods);
    setSelectedShippingMethod((prev) =>
      prev && methods.some((method) => method.id === prev.id)
        ? prev
        : methods[0] ?? null,
    );
  }, [shippingQuery.data]);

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
          area: "",
          address: address.address_line1 || "",
          apartment: address.address_line2 || "",
          zip: address.postal_code || "",
        });
      } else {
        reset({
          email,
          phone: phone || "",
          firstName: "",
          lastName: "",
          area: "",
          address: "",
          apartment: "",
          zip: "",
        });
      }
    },
    [reset],
  );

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
    if (profileQuery.isLoading) return;
    const profileData = profileQuery.data;
    if (!profileData) {
      setProfileLoading(false);
      return;
    }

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
        area: "",
        address: profile.address_line1 || "",
        apartment: profile.address_line2 || "",
        zip: profile.postal_code || "",
      });
    } else {
      reset({
        email,
        phone,
        firstName: "",
        lastName: "",
        area: "",
        address: "",
        apartment: "",
        zip: "",
      });
    }

    setProfileLoading(false);
  }, [profileQuery.isLoading, profileQuery.data, reset, applyAddressToForm]);

  const handleSelectAddress = useCallback(
    (addressId: string | null) => {
      setSelectedAddressId(addressId);
      if (addressId === null) {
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

  const handleUseCurrentLocation = useCallback(() => {
    if (geolocation.area) {
      form.setValue("area", geolocation.area);
      toast.success("Area auto-filled from your location");
    }
  }, [geolocation.area, form]);

  useEffect(() => {
    if (!cartLoading && cartItems.length > 0) {
      const items = cartItems.map((item, index) =>
        formatProduct(
          {
            id: item.product?.id,
            name: item.product?.name,
            price: getEffectiveUnitPrice(item.product, item.variant),
          },
          item.quantity,
          index,
        ),
      );
      trackBeginCheckout(subtotal, items);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartLoading]);

  useEffect(() => {
    if (!cartLoading && cartItems.length === 0) {
      router.push("/cart");
    }
  }, [cartLoading, cartItems.length, router]);

  const subtotal = cartItems.reduce((sum, item) => {
    const price = getEffectiveUnitPrice(item.product, item.variant);
    return sum + price * item.quantity;
  }, 0);

  const shipping = selectedShippingMethod?.base_cost ?? 0;
  const discountAmount = appliedDiscount?.amount ?? 0;
  const tax = (subtotal - discountAmount) * TAX_RATE;
  const total = subtotal - discountAmount + shipping + tax;

  const isProcessingRef = useRef(false);

  const handlePlaceOrder = async () => {
    if (isProcessingRef.current) {
      toast.error("Already processing your checkout. Please wait.");
      return;
    }
    if (shippingQuery.isLoading) {
      toast.error("Shipping methods are still loading. Please try again.");
      return;
    }
    if (shippingQuery.isError || !selectedShippingMethod) {
      toast.error("Please select an available shipping method before placing your order.");
      return;
    }
    isProcessingRef.current = true;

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
      isProcessingRef.current = false;
      return;
    }

    const snapshotItems = [...cartItems];
    const snapshotTotal = total;

    const items = snapshotItems.map((item, index) =>
      formatProduct(
        {
          id: item.product?.id,
          name: item.product?.name,
          price: getEffectiveUnitPrice(item.product, item.variant),
        },
        item.quantity,
        index,
      ),
    );
    trackAddPaymentInfo(snapshotTotal, "Cash on Delivery", items);
    trackAddShippingInfo(
      snapshotTotal,
      selectedShippingMethod.name,
      items,
    );

    const formData = getValues();
    const normalizedPhone =
      normalizePhoneNumber(formData.phone) || formData.phone;

    try {
      const itemsPayload = snapshotItems.map((item) => ({
        product_id: item.product_id,
        variant_id: item.variant_id,
        quantity: item.quantity,
      }));

      const selectedSavedAddr = savedAddresses.find(
        (a) => a.id === selectedAddressId,
      );

      const { data, error } = await supabase.functions.invoke("checkout", {
        body: {
          _csrf: getCSRFToken(),
          items: itemsPayload,
          guest_shipping: {
            email: formData.email,
            phone: normalizedPhone,
            full_name: `${formData.firstName} ${formData.lastName}`.trim(),
            address_line1: `${formData.area}, ${formData.address}`,
            address_line2: formData.apartment,
            city: selectedSavedAddr?.city || "Karachi",
            state: selectedSavedAddr?.state || "Sindh",
            postal_code: formData.zip,
            country: selectedSavedAddr?.country || "Pakistan",
            delivery_notes: formData.deliveryNotes || undefined,
          },
          discount_code: appliedDiscount?.code,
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
        isProcessingRef.current = false;
        return;
      }

      toast.success("Order placed successfully!");
      localStorage.removeItem(STORAGE_KEYS.GUEST_CART);
      await clearCart();
      router.push(`/order-success?order=${orderNum}`);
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
      isProcessingRef.current = false;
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
  };
};
