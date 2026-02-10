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
    const inputClasses = "h-12 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:ring-2 focus:ring-indigo-500/20 transition-all rounded-xl";
    const labelClasses = "text-xs font-bold text-slate-400 uppercase tracking-widest pl-1";

    const fields: Array<{ id: keyof CheckoutFormData; label: string; placeholder: string; fullWidth?: boolean }> = [
        { id: "firstName", label: "First Name", placeholder: "Umer" },
        { id: "lastName", label: "Last Name", placeholder: "Memon" },
        { id: "address", label: "Delivery Address", placeholder: "House #123, Street #1, Phase 6, DHA", fullWidth: true },
        { id: "city", label: "City", placeholder: "Karachi" },
        { id: "state", label: "Province", placeholder: "Sindh" },
        { id: "zip", label: "Postal Code", placeholder: "75500" },
        { id: "country", label: "Country", placeholder: "Pakistan" },
        { id: "deliveryNotes", label: "Special Instructions", placeholder: "Near landmark, leave at gate, etc.", fullWidth: true },
    ];

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {fields.map((field) => (
                <div key={field.id} className={`${field.fullWidth ? "md:col-span-2" : ""} space-y-3`}>
                    <Label htmlFor={field.id} className={labelClasses}>{field.label}</Label>
                    <Input
                        id={field.id}
                        placeholder={field.placeholder}
                        {...register(field.id)}
                        className={errors[field.id] ? `${inputClasses} border-rose-500` : inputClasses}
                    />
                    {errors[field.id] && (
                        <p className="text-[10px] text-rose-500 font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors[field.id]?.message}
                        </p>
                    )}
                </div>
            ))}
        </div>
    );
};
