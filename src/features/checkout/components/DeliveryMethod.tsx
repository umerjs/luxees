import { Truck, Zap, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { formatCurrency } from "@/shared/lib/utils";

interface ShippingMethod {
    id: string;
    name: string;
    description: string;
    base_cost: number;
    estimated_days_min: number;
    estimated_days_max: number;
}

interface DeliveryMethodProps {
    shippingMethods: any[];
    selectedMethod?: any;
    onSelect: (method: any) => void;
}

export const DeliveryMethod = ({ shippingMethods, selectedMethod, onSelect }: DeliveryMethodProps) => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {shippingMethods.map((method) => (
                <button
                    key={method.id}
                    type="button"
                    className={`relative flex flex-col items-start p-6 rounded-2xl border-2 transition-all text-left ${selectedMethod?.id === method.id
                        ? "border-primary bg-primary/5"
                        : "border-border bg-card hover:border-primary/30 shadow-sm"
                        }`}
                    onClick={() => onSelect(method)}
                >
                    <div className="flex items-center justify-between w-full mb-4">
                        <div className={`p-3 rounded-xl ${selectedMethod?.id === method.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                            {method.name.toLowerCase().includes('express') ? (
                                <Zap className="h-6 w-6" />
                            ) : (
                                <Truck className="h-6 w-6" />
                            )}
                        </div>
                        {selectedMethod?.id === method.id && (
                            <div className="h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                                <CheckCircle2 className="h-4 w-4" />
                            </div>
                        )}
                    </div>

                    <div className="w-full">
                        <div className="flex justify-between items-start mb-1">
                            <h3 className="font-bold text-lg">{method.name}</h3>
                            <span className="font-bold text-primary">
                                {method.base_cost === 0 ? 'FREE' : formatCurrency(method.base_cost)}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed pr-8">
                            {method.description} • Est. {method.estimated_days_min}-{method.estimated_days_max} business days
                        </p>
                    </div>
                </button>
            ))}
        </div>
    );
};
