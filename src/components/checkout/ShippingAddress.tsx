import { UseFormRegister, FieldErrors } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { AlertCircle, Loader2, UserCheck } from "lucide-react";
import { CheckoutFormData } from "@/lib/validation/checkout";
import { motion, AnimatePresence } from "framer-motion";
import { SavedAddressSelector } from "./SavedAddressSelector";
import type { CustomerAddress } from "@/hooks/useCheckout";

interface ShippingAddressProps {
    register: UseFormRegister<CheckoutFormData>;
    errors: FieldErrors<CheckoutFormData>;
    savedAddresses?: CustomerAddress[];
    selectedAddressId?: string | null;
    onSelectAddress?: (id: string | null) => void;
    profileLoading?: boolean;
}

export const ShippingAddress = ({
    register,
    errors,
    savedAddresses = [],
    selectedAddressId,
    onSelectAddress,
    profileLoading = false,
}: ShippingAddressProps) => {
    const inputClasses = "h-12 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:ring-2 focus:ring-amber-500/20 transition-all rounded-xl";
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

    // Loading skeleton while profile is being fetched
    if (profileLoading) {
        return (
            <div className="space-y-6">
                <div className="flex items-center gap-3 py-8 justify-center">
                    <Loader2 className="h-5 w-5 animate-spin text-amber-500" />
                    <span className="text-sm font-medium text-slate-400">Loading your shipping details...</span>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Saved address picker — only shown when ≥2 addresses exist */}
            <AnimatePresence>
                {savedAddresses.length >= 2 && onSelectAddress && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                    >
                        <SavedAddressSelector
                            addresses={savedAddresses}
                            selectedId={selectedAddressId ?? null}
                            onSelect={onSelectAddress}
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Auto-filled banner — shown when an address was applied */}
            <AnimatePresence>
                {selectedAddressId && savedAddresses.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 overflow-hidden"
                    >
                        <UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            Auto-filled from your saved address — feel free to edit any field
                        </span>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Form fields */}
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
        </div>
    );
};
