import { UseFormRegister, FieldErrors } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { AlertCircle } from "lucide-react";
import { CheckoutFormData } from "@/lib/validation/checkout";
import { motion } from "framer-motion";

interface ContactInformationProps {
    register: UseFormRegister<CheckoutFormData>;
    errors: FieldErrors<CheckoutFormData>;
}

export const ContactInformation = ({ register, errors }: ContactInformationProps) => {
    const inputClasses = "bg-white/50 border-white/60 focus:bg-white focus:ring-2 focus:ring-amber-500/20 transition-all backdrop-blur-sm";
    const labelClasses = "text-sm font-semibold text-gray-700 pl-1";

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/60 backdrop-blur-md border border-white/60 rounded-2xl p-8 shadow-sm"
        >
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 text-sm">1</div>
                Contact Information
            </h2>
            <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="email" className={labelClasses}>Email *</Label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="you@example.com"
                            {...register("email")}
                            className={errors.email ? `${inputClasses} border-destructive` : inputClasses}
                        />
                        {errors.email && (
                            <p className="text-sm text-destructive mt-1 flex items-center gap-1">
                                <AlertCircle className="h-3 w-3" />
                                {errors.email.message}
                            </p>
                        )}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="phone" className={labelClasses}>Phone</Label>
                        <Input
                            id="phone"
                            type="tel"
                            placeholder="+1 (555) 000-0000"
                            {...register("phone")}
                            className={inputClasses}
                        />
                    </div>
                </div>
            </div>
        </motion.div>
    );
};
