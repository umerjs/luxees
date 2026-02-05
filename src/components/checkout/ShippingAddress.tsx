import { UseFormRegister, FieldErrors } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { AlertCircle } from "lucide-react";
import { CheckoutFormData } from "@/lib/validation/checkout";
import { motion } from "framer-motion";

interface ShippingAddressProps {
    register: UseFormRegister<CheckoutFormData>;
    errors: FieldErrors<CheckoutFormData>;
}

export const ShippingAddress = ({ register, errors }: ShippingAddressProps) => {
    const inputClasses = "bg-white/50 border-white/60 focus:bg-white focus:ring-2 focus:ring-amber-500/20 transition-all backdrop-blur-sm";
    const labelClasses = "text-sm font-semibold text-gray-700 pl-1";

    const fields: Array<{ id: keyof CheckoutFormData; label: string; placeholder: string; fullWidth?: boolean }> = [
        { id: "firstName", label: "First Name *", placeholder: "John" },
        { id: "lastName", label: "Last Name *", placeholder: "Doe" },
        { id: "address", label: "Address *", placeholder: "123 Main St", fullWidth: true },
        { id: "city", label: "City *", placeholder: "New York" },
        { id: "state", label: "State *", placeholder: "NY" },
        { id: "zip", label: "ZIP Code *", placeholder: "10001" },
        { id: "country", label: "Country *", placeholder: "United States" },
        { id: "deliveryNotes", label: "Delivery Instructions (Optional)", placeholder: "Gate code, leave at front desk, etc.", fullWidth: true },
    ];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white/60 backdrop-blur-md border border-white/60 rounded-2xl p-8 shadow-sm"
        >
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 text-sm">2</div>
                Shipping Address
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {fields.map((field) => (
                    <div key={field.id} className={`${field.fullWidth ? "md:col-span-2" : ""} space-y-2`}>
                        <Label htmlFor={field.id} className={labelClasses}>{field.label}</Label>
                        <Input
                            id={field.id}
                            placeholder={field.placeholder}
                            {...register(field.id)}
                            className={errors[field.id] ? `${inputClasses} border-destructive` : inputClasses}
                        />
                        {errors[field.id] && (
                            <p className="text-sm text-destructive mt-1 flex items-center gap-1">
                                <AlertCircle className="h-3 w-3" />
                                {errors[field.id]?.message}
                            </p>
                        )}
                    </div>
                ))}
            </div>
        </motion.div>
    );
};
