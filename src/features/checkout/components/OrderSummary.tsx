import { motion } from "framer-motion";
import { Bolt, Tag, ImageOff } from "lucide-react";
import { PromoCodeInput } from "@/shared/ui/PromoCodeInput";
import { formatCurrency } from "@/shared/lib/utils";
import { getProductThumbnailUrl } from "@/shared/lib/storage";
import { getEffectiveUnitPrice } from "@/entities/product/lib/price";

interface CartItem {
    id: string;
    product?: {
        name: string;
        price: number;
        sale_price?: number | null;
        sale_ends_at?: string | null;
        image_url?: string | null;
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
    selectedShippingMethod,
}: OrderSummaryProps) => {
    return (
        <div className="flex flex-col">
            <div className="p-6 md:p-8 space-y-5">
                <div className="flex items-center justify-between border-b border-border pb-4">
                    <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                        <Tag className="h-3 w-3 text-primary" />
                        <span>Order ({cartItems.length} {cartItems.length === 1 ? "item" : "items"})</span>
                    </div>
                    {selectedShippingMethod && (
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                            {selectedShippingMethod.name}
                        </span>
                    )}
                </div>

                <div className="space-y-3">
                    {cartItems.map((item) => {
                        const unitPrice = getEffectiveUnitPrice(item.product, item.variant);
                        const imgSrc = item.product?.image_url
                            ? getProductThumbnailUrl(item.product.image_url)
                            : null;

                        return (
                            <div key={item.id} className="flex gap-3 group">
                                <div className="w-14 h-14 md:w-16 md:h-16 rounded-xl bg-muted border border-border overflow-hidden shrink-0 flex items-center justify-center">
                                    {imgSrc ? (
                                        <img
                                            src={imgSrc}
                                            alt={item.product?.name ?? ""}
                                            className="w-full h-full object-cover"
                                            loading="lazy"
                                        />
                                    ) : (
                                        <ImageOff className="h-5 w-5 text-muted-foreground/40" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-foreground truncate uppercase tracking-tight">
                                        {item.product?.name}
                                    </p>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                        <span className="text-xs text-muted-foreground font-bold">Qty: {item.quantity}</span>
                                        {item.variant && (item.variant.size || item.variant.color) && (
                                            <>
                                                <div className="w-1 h-1 rounded-full bg-border" />
                                                <span className="text-[10px] text-muted-foreground font-medium uppercase">
                                                    {item.variant.size} {item.variant.color}
                                                </span>
                                            </>
                                        )}
                                    </div>
                                    <p className="text-sm font-bold text-foreground tabular-nums mt-0.5">
                                        {formatCurrency(unitPrice * item.quantity)}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="h-px bg-border" />

                <div className="space-y-3">
                    <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                        <Tag className="h-3 w-3 text-primary" />
                        <span>Promotions</span>
                    </div>
                    <PromoCodeInput
                        subtotal={subtotal}
                        onDiscountApplied={setAppliedDiscount}
                        onDiscountRemoved={() => setAppliedDiscount(undefined)}
                        appliedDiscount={appliedDiscount}
                    />
                </div>

                <div className="space-y-3 pt-2">
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">Subtotal</span>
                        <span className="font-bold text-foreground">{formatCurrency(subtotal)}</span>
                    </div>

                    {appliedDiscount && (
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="flex justify-between items-center text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/50"
                        >
                            <span className="font-bold text-xs flex items-center gap-1.5">
                                <Bolt className="h-3 w-3 fill-current" />
                                {appliedDiscount.code}
                            </span>
                            <span className="font-bold">-{formatCurrency(discountAmount)}</span>
                        </motion.div>
                    )}

                    <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">Delivery</span>
                        <span className="font-bold text-foreground">
                            {shipping === 0 ? <span className="text-primary font-bold">Free</span> : formatCurrency(shipping)}
                        </span>
                    </div>

                    <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">GST (17%)</span>
                        <span className="font-bold text-foreground">{formatCurrency(tax)}</span>
                    </div>
                </div>
            </div>

            <div className="bg-muted p-6 md:p-8 border-t border-border">
                <div className="flex justify-between items-center">
                    <span className="font-bold text-xl tracking-tight">Total</span>
                    <span className="font-display font-bold text-3xl text-primary tabular-nums">
                        {formatCurrency(total)}
                    </span>
                </div>
            </div>
        </div>
    );
};
