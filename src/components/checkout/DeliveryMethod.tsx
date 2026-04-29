import { Truck, Zap, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { formatCurrency } from "@/lib/utils";

interface ShippingMethod {
    id: string;
    name: string;
    description: string | null;
    base_cost: number;
    estimated_days_min: number | null;
    estimated_days_max: number | null;
}

interface DeliveryMethodProps {
    shippingMethods: ShippingMethod[];
    selectedMethod?: ShippingMethod;
    onSelect: (method: ShippingMethod) => void;
}

export const DeliveryMethod = ({ shippingMethods, selectedMethod, onSelect }: DeliveryMethodProps) => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {shippingMethods.map((method) => (
                <button
                    key={method.id}
                    type="button"
                    className={`relative flex flex-col items-start p-6 rounded-2xl border-2 transition-all text-left ${selectedMethod?.id === method.id
                        ? "border-amber-600 bg-amber-50/50 dark:bg-amber-900/20"
                        : "border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-200 dark:hover:border-slate-700 shadow-sm"
                        }`}
                    onClick={() => onSelect(method)}
                >
                    <div className="flex items-center justify-between w-full mb-4">
                        <div className={`p-3 rounded-xl ${selectedMethod?.id === method.id ? 'bg-amber-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                            {method.name.toLowerCase().includes('express') ? (
                                <Zap className="h-6 w-6" />
                            ) : (
                                <Truck className="h-6 w-6" />
                            )}
                        </div>
                        {selectedMethod?.id === method.id && (
                            <div className="h-6 w-6 rounded-full bg-amber-600 text-white flex items-center justify-center">
                                <CheckCircle2 className="h-4 w-4" />
                            </div>
                        )}
                    </div>

                    <div className="w-full">
                        <div className="flex justify-between items-start mb-1">
                            <h3 className="font-bold text-lg">{method.name}</h3>
                            <span className="font-bold text-amber-600">
                                {method.base_cost === 0 ? 'FREE' : formatCurrency(method.base_cost)}
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed pr-8">
                            {method.description} • Est. {method.estimated_days_min}-{method.estimated_days_max} business days
                        </p>
                    </div>
                </button>
            ))}
        </div>
    );
};
