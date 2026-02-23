import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useCart } from "@/hooks/useCart";
import { localStorage, STORAGE_KEYS } from "@/lib/storage";
import { checkoutSchema, CheckoutFormData } from "@/lib/validation/checkout";
import { trackBeginCheckout, formatProduct, trackAddShippingInfo, trackAddPaymentInfo } from "@/lib/analytics";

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
    const [processing, setProcessing] = useState(false);
    const [appliedDiscount, setAppliedDiscount] = useState<any>();
    const [paymentMethod, setPaymentMethod] = useState<"stripe" | "cod">("cod");
    const [shippingMethods, setShippingMethods] = useState<ShippingMethod[]>([]);
    const [selectedShippingMethod, setSelectedShippingMethod] = useState<ShippingMethod | null>(null);
    const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
    const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
    const [profileLoading, setProfileLoading] = useState(true);
    const [profileEmail, setProfileEmail] = useState("");
    const [profilePhone, setProfilePhone] = useState("");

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
            country: "Pakistan", // Changed to Pakistan as primary market
        }
    });

    const { reset, handleSubmit, getValues } = form;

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

    // Helper: apply address data to the form
    const applyAddressToForm = useCallback(
        (address: CustomerAddress | null, email: string, phone: string) => {
            if (address) {
                const [firstName = "", ...lastNameParts] = (address.full_name || "").split(" ");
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
    useEffect(() => {
        const fetchUserData = async () => {
            setProfileLoading(true);
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (!session) return;

                const [{ data: profile }, { data: addresses }] = await Promise.all([
                    supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle(),
                    supabase.from('customer_addresses')
                        .select('*')
                        .eq('user_id', session.user.id)
                        .order('is_default', { ascending: false })
                        .order('created_at', { ascending: false }),
                ]);

                const email = profile?.email || session.user.email || "";
                const phone = profile?.phone || "";
                setProfileEmail(email);
                setProfilePhone(phone);

                if (addresses && addresses.length > 0) {
                    setSavedAddresses(addresses);
                    // Auto-select the default (first) address
                    const defaultAddr = addresses[0];
                    setSelectedAddressId(defaultAddr.id);
                    applyAddressToForm(defaultAddr, email, phone);
                } else if (profile) {
                    // No saved addresses — populate from profile fields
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
            } catch (error) {
                console.error("Error fetching user data:", error);
            } finally {
                setProfileLoading(false);
            }
        };

        fetchUserData();
    }, [reset, applyAddressToForm]);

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
                formatProduct({
                    id: item.product?.id,
                    name: item.product?.name,
                    price: (item.product?.price || 0) + (item.variant?.price_adjustment || 0),
                }, item.quantity, index)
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
    const tax = (subtotal - discountAmount) * 0; // Tax often included or handled differently in PKR market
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
        if (!isValid) {
            setProcessing(false);
            return;
        }

        const formData = getValues();

        try {
            const { data, error } = await supabase.functions.invoke('stripe-checkout', {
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
            });

            if (error) throw error;
            if (data?.url) window.location.href = data.url;
        } catch (error: any) {
            toast.error(error.message || "Stripe checkout failed");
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
        if (!isValid) {
            setProcessing(false);
            return;
        }

        const formData = getValues();

        try {
            const itemsPayload = cartItems.map(item => ({
                product_id: item.product_id,
                variant_id: item.variant_id,
                quantity: item.quantity,
                price: (item.product?.price || 0) + (item.variant?.price_adjustment || 0),
            }));

            const { data, error } = await supabase.functions.invoke("checkout", {
                body: {
                    items: itemsPayload,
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
            localStorage.removeItem(STORAGE_KEYS.GUEST_CART);
            navigate(`/order-success?order=${data.order_number}`);
        } catch (error: any) {
            toast.error(error.message || "Checkout failed");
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
    };
};
