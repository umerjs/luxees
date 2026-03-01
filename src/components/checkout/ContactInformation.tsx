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
    const inputClasses = "h-12 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:ring-2 focus:ring-amber-500/20 transition-all rounded-xl";
    const labelClasses = "text-xs font-bold text-slate-400 uppercase tracking-widest pl-1";

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                    <Label htmlFor="email" className={labelClasses}>Email Address</Label>
                    <Input
                        id="email"
                        type="email"
                        placeholder="excellence@luxee.com"
                        {...register("email")}
                        className={errors.email ? `${inputClasses} border-rose-500` : inputClasses}
                    />
                    {errors.email && (
                        <p className="text-[10px] text-rose-500 font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.email.message}
                        </p>
                    )}
                </div>
                <div className="space-y-3">
                    <Label htmlFor="phone" className={labelClasses}>Phone Number</Label>
                    <Input
                        id="phone"
                        type="tel"
                        placeholder="03001234567"
                        autoComplete="tel"
                        {...register("phone")}
                        className={errors.phone ? `${inputClasses} border-rose-500` : inputClasses}
                    />
                    {errors.phone && (
                        <p className="text-[10px] text-rose-500 font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.phone.message}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};
