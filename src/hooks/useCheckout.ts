import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useCart } from "@/hooks/useCart";
import { localStorage, STORAGE_KEYS } from "@/lib/storage";
import { checkoutSchema, CheckoutFormData } from "@/lib/validation/checkout";
import { trackBeginCheckout, formatProduct, trackAddShippingInfo, trackAddPaymentInfo } from "@/lib/analytics";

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
                        country: defaultAddress?.country || profile?.country || "Pakistan",
                    });
                }
            } catch (error) {
                console.error("Error fetching user data:", error);
            }
        };

        fetchUserData();
    }, [reset]);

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
        handlePlaceOrder
    };
};
