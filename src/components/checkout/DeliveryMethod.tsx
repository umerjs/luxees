import { Truck, Zap } from "lucide-react";
import { motion } from "framer-motion";

interface ShippingMethod {
    id: string;
    name: string;
    description: string;
    base_cost: number;
    estimated_days_min: number;
    estimated_days_max: number;
}

interface DeliveryMethodProps {
    shippingMethods: ShippingMethod[];
    selectedMethod?: ShippingMethod;
    onSelect: (method: ShippingMethod) => void;
}

export const DeliveryMethod = ({ shippingMethods, selectedMethod, onSelect }: DeliveryMethodProps) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white/60 backdrop-blur-md border border-white/60 rounded-2xl p-8 shadow-sm"
        >
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 text-sm">3</div>
                Delivery Method
            </h2>
            <div className="space-y-3">
                {shippingMethods.map((method) => (
                    <div
                        key={method.id}
                        className={`border rounded-xl p-4 cursor-pointer transition-all ${selectedMethod?.id === method.id
                            ? "border-primary bg-primary/5 shadow-sm"
                            : "border-border/50 bg-white/40 hover:bg-white/60 hover:border-border"
                            }`}
                        onClick={() => onSelect(method)}
                    >
                        <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${selectedMethod?.id === method.id ? "border-primary" : "border-gray-300"}`}>
                                {selectedMethod?.id === method.id && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                            </div>
                            <div className="flex-1">
                                <div className="flex items-center gap-2">
                                    {method.name.toLowerCase().includes('express') ? (
                                        <Zap className="h-4 w-4 text-amber-500 fill-amber-500/20" />
                                    ) : (
                                        <Truck className="h-4 w-4 text-blue-500 fill-blue-500/20" />
                                    )}
                                    <h3 className="font-semibold">{method.name}</h3>
                                    <span className="ml-auto font-bold text-primary">
                                        ${method.base_cost.toFixed(2)}
                                    </span>
                                </div>
                                <p className="text-sm text-muted-foreground mt-1 ml-6">
                                    {method.description} ({method.estimated_days_min}-{method.estimated_days_max} business days)
                                </p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </motion.div>
    );
};
