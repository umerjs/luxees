import { motion } from "framer-motion";
import { Bolt, Tag } from "lucide-react";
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
        price_adjustment: number | null;
    } | null;
    quantity: number;
}

export interface AppliedDiscount {
    id?: string;
    amount: number;
    type?: string;
    value?: number;
    code: string;
}

interface OrderSummaryProps {
    cartItems: CartItem[];
    subtotal: number;
    shipping: number;
    tax: number;
    total: number;
    appliedDiscount?: AppliedDiscount;
    discountAmount: number;
    setAppliedDiscount: (discount: AppliedDiscount | undefined) => void;
    selectedShippingMethod?: { id: string; name: string; estimated_days_min?: number | null; estimated_days_max?: number | null } | null;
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
        <div className="flex flex-col">
            <div className="p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-6">
                    <div>
                        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 mb-2">
                            <Tag className="h-3 w-3 text-amber-500" />
                            <span>Order snapshot</span>
                        </div>
                        <p className="text-sm text-slate-500">
                            Confirm quantity, shipping, and promotions before payment.
                        </p>
                    </div>
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {cartItems.length} {cartItems.length === 1 ? "item" : "items"}
                    </span>
                </div>

                {selectedShippingMethod && (
                    <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/80 p-4 border border-slate-100 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-300">
                        <span className="font-semibold text-slate-900 dark:text-white">Delivery plan:</span>{" "}
                        {selectedShippingMethod.name}
                    </div>
                )}

                <div className="space-y-4">
                    {cartItems.map((item) => (
                        <div key={item.id} className="flex justify-between items-start gap-4 text-sm group">
                            <div className="flex-1 min-w-0">
                                <p className="font-bold text-slate-900 dark:text-white truncate uppercase tracking-tight group-hover:text-amber-600 transition-colors">
                                    {item.product?.name}
                                </p>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs text-slate-400 font-bold">Qty: {item.quantity}</span>
                                    {item.variant && (item.variant.size || item.variant.color) && (
                                        <>
                                            <div className="w-1 h-1 rounded-full bg-slate-300" />
                                            <span className="text-[10px] text-slate-500 font-medium uppercase">
                                                {item.variant.size} {item.variant.color}
                                            </span>
                                        </>
                                    )}
                                </div>
                            </div>
                            <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                                {formatCurrency(((item.product?.price || 0) + (item.variant?.price_adjustment || 0)) * item.quantity)}
                            </span>
                        </div>
                    ))}
                </div>

                <div className="h-px bg-slate-100 dark:bg-slate-800" />

                <div className="space-y-4">
                    <div className="flex items-center gap-2 mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                        <Tag className="h-3 w-3 text-amber-500" />
                        <span>Promotions</span>
                    </div>
                    <PromoCodeInput
                        subtotal={subtotal}
                        onDiscountApplied={setAppliedDiscount}
                        onDiscountRemoved={() => setAppliedDiscount(undefined)}
                        appliedDiscount={appliedDiscount}
                    />
                </div>

                <div className="space-y-4 pt-4">
                    <div className="flex justify-between items-center">
                        <span className="text-slate-500 font-medium">Subtotal</span>
                        <span className="font-bold text-slate-900 dark:text-white">{formatCurrency(subtotal)}</span>
                    </div>

                    {appliedDiscount && (
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="flex justify-between items-center text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 p-3 rounded-2xl border border-emerald-100 dark:border-emerald-900/50"
                        >
                            <span className="font-bold text-xs flex items-center gap-2">
                                <Bolt className="h-3 w-3 fill-current" />
                                {appliedDiscount.code}
                            </span>
                            <span className="font-bold">-{formatCurrency(discountAmount)}</span>
                        </motion.div>
                    )}

                    <div className="flex justify-between items-center">
                        <span className="text-slate-500 font-medium">Delivery</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                            {shipping === 0 ? <span className="text-amber-600">Free</span> : formatCurrency(shipping)}
                        </span>
                    </div>

                    <div className="flex justify-between items-center">
                        <span className="text-slate-500 font-medium">Estimated Tax</span>
                        <span className="font-bold text-slate-900 dark:text-white">{formatCurrency(tax)}</span>
                    </div>
                </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 p-8 border-t border-slate-100 dark:border-slate-800">
                <div className="flex justify-between items-center">
                    <span className="font-bold text-xl tracking-tight uppercase">Total</span>
                    <span className="font-display font-bold text-3xl text-amber-600 tabular-nums">
                        {formatCurrency(total)}
                    </span>
                </div>
            </div>
        </div>
    );
};
