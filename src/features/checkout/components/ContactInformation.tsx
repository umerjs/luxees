import { UseFormRegister, FieldErrors } from "react-hook-form";
import { Label } from "@/shared/ui/label";
import { Input } from "@/shared/ui/input";
import { AlertCircle, CheckCircle2, Smartphone } from "lucide-react";
import { CheckoutFormData } from "@/shared/lib/validation/checkout";
import { OPERATORS, type Operator } from "@/shared/lib/phone";

interface ContactInformationProps {
  register: UseFormRegister<CheckoutFormData>;
  errors: FieldErrors<CheckoutFormData>;
  detectedOperator: Operator | null;
  selectedOperator: Operator | null;
  operatorVerified: boolean;
  operatorError: string | null;
  onOperatorSelect: (op: Operator) => void;
}

export const ContactInformation = ({
  register,
  errors,
  detectedOperator,
  selectedOperator,
  operatorVerified,
  operatorError,
  onOperatorSelect,
}: ContactInformationProps) => {
  const inputClasses = "h-12 bg-background border-border focus:ring-2 focus:ring-primary/20 transition-all rounded-xl";
  const labelClasses = "text-xs font-bold text-muted-foreground uppercase tracking-widest pl-1";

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
          <div className="relative">
            <Input
              id="phone"
              type="tel"
              placeholder="03001234567"
              autoComplete="tel"
              aria-label="Phone number"
              {...register("phone")}
              className={
                errors.phone
                  ? `${inputClasses} border-rose-500 pr-10`
                  : detectedOperator && !errors.phone
                    ? `${inputClasses} border-emerald-500 pr-10`
                    : inputClasses
              }
            />
            {detectedOperator && !errors.phone && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              </div>
            )}
          </div>
          {errors.phone && (
            <p className="text-[10px] text-rose-500 font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {errors.phone.message}
            </p>
          )}
        </div>
      </div>

      {detectedOperator && !errors.phone && (
        <div className="border-t border-border pt-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-amber-500" />
              <Label className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                SIM Operator Verification
              </Label>
            </div>
            <p className="text-sm text-muted-foreground">
              Which mobile network is this number registered with?
            </p>

            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Select mobile network operator">
              {OPERATORS.map((op) => {
                const isSelected = selectedOperator === op;
                const isCorrect = isSelected && operatorVerified;
                const isWrong = isSelected && !operatorVerified && operatorError;

                return (
                  <button
                    key={op}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={`${op} network`}
                    onClick={() => onOperatorSelect(op)}
                    className={`relative flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all text-left ${
                      isCorrect
                        ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20"
                        : isWrong
                          ? "border-rose-500 bg-rose-50 dark:bg-rose-950/20"
                          : isSelected
                            ? "border-primary bg-primary/5"
                            : "border-border bg-background hover:border-primary/40"
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      isCorrect
                        ? "border-emerald-500"
                        : isWrong
                          ? "border-rose-500"
                          : isSelected
                            ? "border-primary"
                            : "border-muted-foreground"
                    }`}>
                      {isSelected && (
                        <div className={`w-2 h-2 rounded-full ${
                          isCorrect ? "bg-emerald-500" : isWrong ? "bg-rose-500" : "bg-primary"
                        }`} />
                      )}
                    </div>
                    <span className="text-sm font-semibold">{op}</span>
                    {isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-500 ml-auto" />}
                  </button>
                );
              })}
            </div>

            {operatorError && (
              <p className="text-xs text-rose-500 font-bold uppercase tracking-wider flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                {operatorError}
              </p>
            )}

            {operatorVerified && (
              <p className="text-xs text-emerald-600 font-bold uppercase tracking-wider flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" />
                Number verified
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
