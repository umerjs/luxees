import { Banknote, CreditCard, ShieldCheck, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useStoreSettings } from "@/contexts/StoreSettingsContext";
import React from "react";

interface PaymentMethodProps {
    method: "cod" | "stripe";
    onSelect: (method: "cod" | "stripe") => void;
    processing: boolean;
    onPlaceOrder: () => void;
    onStripeCheckout: () => void;
    isCartEmpty: boolean;
    hasShippingMethod: boolean;
}

export const PaymentMethod = ({
    method,
    onSelect,
    processing,
    onPlaceOrder,
    onStripeCheckout,
    isCartEmpty,
    hasShippingMethod,
}: PaymentMethodProps) => {
    const { settings } = useStoreSettings();

    // Auto-select first available payment method if none selected
    React.useEffect(() => {
        if (!method) {
            if (settings.cod_enabled) {
                onSelect("cod");
            } else if (settings.stripe_enabled) {
                onSelect("stripe");
            }
        }
    }, [method, settings.cod_enabled, settings.stripe_enabled, onSelect]);

    // Fallback if both are disabled
    if (!settings.cod_enabled && !settings.stripe_enabled) {
        return (
            <Alert variant="destructive">
                <AlertDescription>
                    No payment methods are currently available. Please contact support.
                </AlertDescription>
            </Alert>
        );
    }

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {settings.cod_enabled && (
                    <button
                        type="button"
                        onClick={() => onSelect("cod")}
                        aria-pressed={method === "cod"}
                        aria-label="Pay with Cash on Delivery"
                        className={`relative flex flex-col items-start p-6 rounded-2xl border-2 transition-all text-left ${method === "cod"
                            ? "border-amber-600 bg-amber-50/50 dark:bg-amber-900/20"
                            : "border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-200 dark:hover:border-slate-700 shadow-sm"
                            }`}
                    >
                        <div className="flex items-center justify-between w-full mb-4">
                            <div className={`p-3 rounded-xl ${method === 'cod' ? 'bg-amber-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                                <Banknote className="h-6 w-6" />
                            </div>
                            {method === 'cod' && (
                                <div className="h-6 w-6 rounded-full bg-amber-600 text-white flex items-center justify-center">
                                    <CheckCircle2 className="h-4 w-4" />
                                </div>
                            )}
                        </div>
                        <div>
                            <h3 className="font-bold text-lg mb-1">Cash on Delivery</h3>
                            <p className="text-xs text-slate-500 leading-relaxed">
                                Pay securely upon arrival. Pakistan's most trusted payment preference.
                            </p>
                        </div>
                    </button>
                )}

                {settings.stripe_enabled && (
                    <button
                        type="button"
                        onClick={() => onSelect("stripe")}
                        aria-pressed={method === "stripe"}
                        aria-label="Pay with card via Stripe"
                        className={`relative flex flex-col items-start p-6 rounded-2xl border-2 transition-all text-left ${method === "stripe"
                            ? "border-amber-600 bg-amber-50/50 dark:bg-amber-900/20"
                            : "border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-200 dark:hover:border-slate-700 shadow-sm"
                            }`}
                    >
                        <div className="flex items-center justify-between w-full mb-4">
                            <div className={`p-3 rounded-xl ${method === 'stripe' ? 'bg-amber-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                                <CreditCard className="h-6 w-6" />
                            </div>
                            {method === 'stripe' && (
                                <div className="h-6 w-6 rounded-full bg-amber-600 text-white flex items-center justify-center">
                                    <CheckCircle2 className="h-4 w-4" />
                                </div>
                            )}
                        </div>
                        <div>
                            <h3 className="font-bold text-lg mb-1">Digital Payment</h3>
                            <p className="text-xs text-slate-500 leading-relaxed">
                                Pay with Credit/Debit card via Stripe. 100% secure encrypted gateway.
                            </p>
                        </div>
                    </button>
                )}
            </div>

            <AnimatePresence mode="wait">
                <motion.div
                    key={method}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6"
                >
                    <Alert className={`rounded-2xl border shadow-sm ${method === 'cod'
                        ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-800'
                        : 'bg-amber-50 dark:bg-amber-950/20 border-amber-100 dark:border-amber-800'
                        }`}>
                        {method === 'cod' ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                            <ShieldCheck className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        )}
                        <AlertDescription className={`ml-3 font-medium ${method === 'cod' ? 'text-emerald-800 dark:text-emerald-200' : 'text-amber-800 dark:text-amber-200'
                            }`}>
                            {method === 'cod'
                                ? "Hand over the exact amount to the delivery partner upon receiving your package."
                                : "You will be redirected to a secure Stripe portal to finalize your premium transaction."}
                        </AlertDescription>
                    </Alert>

                    {!hasShippingMethod && (
                        <p className="text-sm text-amber-700 dark:text-amber-300 font-medium">
                            Please select a delivery method above before placing your order.
                        </p>
                    )}
                    <Button
                        type="button"
                        onClick={method === "cod" ? onPlaceOrder : onStripeCheckout}
                        disabled={processing || isCartEmpty || !hasShippingMethod}
                        aria-busy={processing}
                        aria-disabled={processing || isCartEmpty || !hasShippingMethod}
                        className={`w-full h-16 rounded-2xl text-lg font-bold shadow-xl transition-all active:scale-[0.98] ${method === "cod"
                            ? "bg-slate-900 hover:bg-black text-white dark:bg-white dark:hover:bg-slate-100 dark:text-black shadow-slate-200 dark:shadow-none disabled:opacity-60"
                            : "bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/30 disabled:opacity-60"
                            }`}
                        size="lg"
                    >
                        {processing ? (
                            <div className="flex items-center gap-3" role="status" aria-live="polite">
                                <div className="h-5 w-5 border-2 border-current border-t-transparent animate-spin rounded-full" aria-hidden />
                                <span>Securing order…</span>
                            </div>
                        ) : (
                            <span>{method === "cod" ? "Place order (COD)" : "Pay with card (Stripe)"}</span>
                        )}
                    </Button>
                </motion.div>
            </AnimatePresence>
        </div>
    );
};
