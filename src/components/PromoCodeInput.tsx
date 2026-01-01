import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tag } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/lib/logger";

interface PromoCodeInputProps {
  subtotal: number;
  onDiscountApplied: (discount: {
    id: string;
    amount: number;
    type: string;
    value: number;
    code: string;
  }) => void;
  onDiscountRemoved: () => void;
  appliedDiscount?: {
    id: string;
    amount: number;
    type: string;
    value: number;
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
      if (appliedDiscount.type === 'percentage') {
        newAmount = (subtotal * appliedDiscount.value) / 100;
      } else if (appliedDiscount.type === 'fixed') {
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

      if (data && data.length > 0) {
        const result = data[0];
        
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
          toast.success(`Promo code applied! $${result.discount_amount.toFixed(2)} discount added.`);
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
      <div className="flex items-center justify-between p-4 bg-accent/10 rounded-lg border border-accent/20">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-accent" />
          <span className="font-medium">{appliedDiscount.code}</span>
          <span className="text-sm text-muted-foreground">
            (-${appliedDiscount.amount.toFixed(2)})
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleRemoveDiscount}
        >
          Remove
        </Button>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <div className="relative flex-1">
        <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Enter promo code"
          value={promoCode}
          onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === "Enter" && handleApplyPromo()}
          className="pl-10"
          disabled={isApplying}
        />
      </div>
      <Button
        onClick={handleApplyPromo}
        disabled={isApplying || !promoCode.trim()}
        variant="outline"
      >
        {isApplying ? "Applying..." : "Apply"}
      </Button>
    </div>
  );
};
