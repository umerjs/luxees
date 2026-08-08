import { useState, useEffect } from "react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Tag, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/shared/lib/supabase/client";
import { logger } from "@/shared/lib/logger";
import { formatCurrency } from "@/shared/lib/utils";

interface PromoCodeInputProps {
  subtotal: number;
  onDiscountApplied: (discount: {
    id?: string;
    amount: number;
    type?: string;
    value?: number;
    code: string;
  }) => void;
  onDiscountRemoved: () => void;
  appliedDiscount?: {
    id?: string;
    amount: number;
    type?: string;
    value?: number;
    code: string;
  };
}

export const PromoCodeInput = ({
  subtotal,
  onDiscountApplied,
  onDiscountRemoved,
  appliedDiscount,
}: PromoCodeInputProps) => {
  const [promoCode, setPromoCode] = useState("");
  const [isApplying, setIsApplying] = useState(false);

  // Recalculate discount when subtotal changes
  useEffect(() => {
    if (appliedDiscount) {
      let newAmount = 0;
      if (
        appliedDiscount.type === "percentage" &&
        appliedDiscount.value != null
      ) {
        newAmount = (subtotal * appliedDiscount.value) / 100;
      } else if (
        appliedDiscount.type === "fixed" &&
        appliedDiscount.value != null
      ) {
        newAmount = Math.min(appliedDiscount.value, subtotal);
      }

      // Only update if amount changed
      if (Math.abs(newAmount - appliedDiscount.amount) > 0.01) {
        onDiscountApplied({
          ...appliedDiscount,
          amount: newAmount,
        });
      }
    }
  }, [subtotal, appliedDiscount, onDiscountApplied]);

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) {
      toast.error("Please enter a promo code");
      return;
    }

    setIsApplying(true);

    try {
      const { data, error } = await supabase.rpc("apply_discount_code", {
        p_code: promoCode.toUpperCase(),
        p_order_amount: subtotal,
      });

      if (error) throw error;

      type DiscountResult = {
        discount_id: string;
        discount_amount: number;
        discount_type: string;
        discount_value: number;
        error_message: string | null;
      };

      const results = data as DiscountResult[] | null;
      if (results && results.length > 0) {
        const result = results[0];

        if (result.error_message) {
          toast.error(result.error_message);
        } else {
          onDiscountApplied({
            id: result.discount_id,
            amount: result.discount_amount,
            type: result.discount_type,
            value: result.discount_value,
            code: promoCode.toUpperCase(),
          });
          toast.success(
            `Promo code applied! ${formatCurrency(result.discount_amount)} discount added.`,
          );
          setPromoCode("");
        }
      }
    } catch (error) {
      logger.error("Error applying promo code", error);
      toast.error("Failed to apply promo code");
    } finally {
      setIsApplying(false);
    }
  };

  const handleRemoveDiscount = () => {
    onDiscountRemoved();
    toast.success("Promo code removed");
  };

  if (appliedDiscount) {
    return (
      <div className="flex items-center justify-between p-3 bg-accent/50 rounded-xl border border-border shadow-sm animate-in fade-in slide-in-from-bottom-2">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <Tag className="w-4 h-4" />
          </div>
          <div>
            <span className="font-semibold text-foreground tracking-wide">
              {appliedDiscount.code}
            </span>
            <div className="text-xs text-primary font-medium">
              -{formatCurrency(appliedDiscount.amount)} savings
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleRemoveDiscount}
          className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <div className="relative flex-1">
        <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
        <Input
          placeholder="Enter promo code"
          value={promoCode}
          onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === "Enter" && handleApplyPromo()}
          className="pl-9 bg-background border-border focus:ring-2 focus:ring-primary/20 transition-all h-10 rounded-xl"
          disabled={isApplying}
        />
      </div>
      <Button
        onClick={handleApplyPromo}
        disabled={isApplying || !promoCode.trim()}
        variant="outline"
        className="bg-background border-border hover:bg-muted hover:border-primary/50 transition-all rounded-xl shadow-sm"
      >
        {isApplying ? "..." : "Apply"}
      </Button>
    </div>
  );
};
