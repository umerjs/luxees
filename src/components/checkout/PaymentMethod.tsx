import { Banknote, CreditCard, ShieldCheck, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface PaymentMethodProps {
    method: "cod" | "stripe";
    onSelect: (method: "cod" | "stripe") => void;
    processing: boolean;
    onPlaceOrder: () => void;
    onStripeCheckout: () => void;
    isCartEmpty: boolean;
}

export const PaymentMethod = ({
    method,
    onSelect,
    processing,
    onPlaceOrder,
    onStripeCheckout,
    isCartEmpty
}: PaymentMethodProps) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white/60 backdrop-blur-md border border-white/60 rounded-2xl p-8 shadow-sm"
        >
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 text-sm">4</div>
                Payment Method
            </h2>
            <div className="space-y-6">
                <div className="space-y-3">
                    <div
                        className={`border rounded-xl p-5 cursor-pointer transition-all ${method === "cod"
                            ? "border-primary bg-primary/5 shadow-sm"
                            : "border-border/50 bg-white/40 hover:bg-white/60 hover:border-border"
                            }`}
                        onClick={() => onSelect("cod")}
                    >
                        <div className="flex items-center gap-4">
                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 ${method === "cod" ? "border-primary" : "border-gray-300"}`}>
                                {method === "cod" && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                            </div>
                            <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                                <Banknote className="h-5 w-5 text-green-600" />
                            </div>
                            <div className="flex-1">
                                <h3 className="font-semibold text-lg">Cash on Delivery</h3>
                                <p className="text-sm text-muted-foreground">
                                    Pay with cash when your order is delivered to your doorstep
                                </p>
                            </div>
                        </div>
                    </div>

                    <div
                        className={`border rounded-xl p-5 cursor-pointer transition-all ${method === "stripe"
                            ? "border-primary bg-primary/5 shadow-sm"
                            : "border-border/50 bg-white/40 hover:bg-white/60 hover:border-border"
                            }`}
                        onClick={() => onSelect("stripe")}
                    >
                        <div className="flex items-center gap-4">
                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 ${method === "stripe" ? "border-primary" : "border-gray-300"}`}>
                                {method === "stripe" && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                            </div>
                            <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                                <CreditCard className="h-5 w-5 text-blue-600" />
                            </div>
                            <div className="flex-1">
                                <h3 className="font-semibold text-lg">Credit/Debit Card</h3>
                                <p className="text-sm text-muted-foreground">
                                    Secure online payment via Stripe (Credit Card, Debit Card)
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {method === "cod" ? (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="space-y-4"
                    >
                        <Alert className="bg-green-50/50 dark:bg-green-950/20 border-green-200 dark:border-green-800 rounded-xl">
                            <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                            <AlertDescription className="text-green-800 dark:text-green-200 ml-2">
                                You will pay in cash when your order arrives. Please keep the exact amount ready.
                            </AlertDescription>
                        </Alert>
                        <Button
                            type="button"
                            onClick={onPlaceOrder}
                            disabled={processing || isCartEmpty}
                            className="w-full h-12 text-lg gradient-primary btn-glow shadow-lg"
                            size="lg"
                        >
                            {processing ? "Processing Order..." : "Place Order Now"}
                        </Button>
                    </motion.div>
                ) : (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="space-y-4"
                    >
                        <Alert className="bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800 rounded-xl">
                            <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                            <AlertDescription className="text-blue-800 dark:text-blue-200 ml-2">
                                You'll be securely redirected to Stripe to complete your payment with full 256-bit encryption.
                            </AlertDescription>
                        </Alert>
                        <Button
                            type="button"
                            onClick={onStripeCheckout}
                            disabled={processing || isCartEmpty}
                            className="w-full h-12 text-lg gradient-primary btn-glow shadow-lg"
                            size="lg"
                        >
                            {processing ? "Connecting to Secure Gateway..." : "Proceed to Secure Payment"}
                        </Button>
                    </motion.div>
                )}
            </div>
        </motion.div>
    );
};
