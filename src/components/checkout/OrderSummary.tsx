import { motion } from "framer-motion";
import { Zap, CreditCard, ShieldCheck } from "lucide-react";
import { PromoCodeInput } from "@/components/PromoCodeInput";
import { formatCurrency } from "@/lib/utils";

interface CartItem {
    id: string;
    product?: {
        name: string;
        price: number;
    };
    variant?: {
        size: string | null;
        color: string | null;
        price_adjustment: number;
    };
    quantity: number;
}

interface OrderSummaryProps {
    cartItems: CartItem[];
    subtotal: number;
    shipping: number;
    tax: number;
    total: number;
    appliedDiscount?: any;
    discountAmount: number;
    setAppliedDiscount: (discount: any) => void;
    selectedShippingMethod?: any;
}

export const OrderSummary = ({
    cartItems,
    subtotal,
    shipping,
    tax,
    total,
    appliedDiscount,
    discountAmount,
    setAppliedDiscount,
    selectedShippingMethod
}: OrderSummaryProps) => {
    return (
        <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white/70 backdrop-blur-xl border border-white/60 rounded-3xl p-6 sticky top-24 shadow-lg shadow-amber-500/5"
        >
            <h2 className="text-2xl font-display font-bold mb-6">Order Summary</h2>

            <div className="space-y-3 mb-6 bg-white/40 p-4 rounded-xl border border-white/40">
                {cartItems.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm py-2 border-b border-dashed border-gray-200 last:border-0">
                        <span className="font-medium pr-2">
                            {item.product?.name} <span className="text-muted-foreground text-xs">x{item.quantity}</span>
                            <div className="text-xs text-muted-foreground truncate max-w-[150px]">
                                {item.variant && `${item.variant.size || ""} ${item.variant.color || ""}`}
                            </div>
                        </span>
                        <span>{formatCurrency(((item.product?.price || 0) + (item.variant?.price_adjustment || 0)) * item.quantity)}</span>
                    </div>
                ))}
            </div>

            <div className="mb-6 pb-6 border-b border-dashed border-gray-300">
                <label className="text-sm font-semibold mb-2 block text-gray-700">Have a Promo Code?</label>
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
                    <span className="font-semibold text-foreground">{formatCurrency(subtotal)}</span>
                </div>
                {appliedDiscount && (
                    <div className="flex justify-between text-amber-600 bg-amber-50 p-2 rounded-lg">
                        <span className="font-medium flex items-center gap-1"><Zap className="h-3 w-3" /> Discount ({appliedDiscount.code})</span>
                        <span>-{formatCurrency(discountAmount)}</span>
                    </div>
                )}
                <div className="flex justify-between">
                    <span className="text-muted-foreground">
                        Shipping ({selectedShippingMethod?.name || 'Standard'})
                    </span>
                    <span className="font-semibold text-foreground">{formatCurrency(shipping)}</span>
                </div>
                {selectedShippingMethod && (
                    <div className="text-xs text-muted-foreground text-right -mt-1">
                        Est: {selectedShippingMethod.estimated_days_min}-{selectedShippingMethod.estimated_days_max} days
                    </div>
                )}
                <div className="flex justify-between">
                    <span className="text-muted-foreground">Tax (8%)</span>
                    <span className="font-semibold text-foreground">{formatCurrency(tax)}</span>
                </div>
                <div className="border-t border-gray-200 pt-4 mt-2 flex justify-between items-end">
                    <span className="font-bold text-lg">Total</span>
                    <span className="font-bold text-3xl bg-gradient-to-r from-amber-600 to-pink-600 bg-clip-text text-transparent">
                        {formatCurrency(total)}
                    </span>
                </div>
            </div>

            <div className="text-center text-xs text-muted-foreground bg-gray-50 p-3 rounded-lg border border-gray-100">
                <p>Proceed to checkout to complete your purchase.</p>
                <p className="mt-1">By placing your order, you agree to our Terms & Conditions</p>
            </div>

            <div className="mt-6 flex items-center justify-center gap-4 text-gray-400">
                <CreditCard className="h-6 w-6" />
                <ShieldCheck className="h-6 w-6" />
            </div>
        </motion.div>
    );
};
