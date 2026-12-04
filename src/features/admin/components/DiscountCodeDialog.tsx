import { useState, useEffect } from "react";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Switch } from "@/shared/ui/switch";
import { toast } from "sonner";
import { supabase } from "@/shared/lib/supabase/client";
import { z } from "zod";
import { logger } from "@/shared/lib/logger";

const discountCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Code must be at least 2 characters")
    .max(50, "Code too long"),
  discount_type: z.union([z.literal("percentage"), z.literal("fixed")]),
  discount_value: z.number().min(0.01, "Value must be greater than 0"),
  minimum_purchase: z.number().min(0, "Cannot be negative").optional(),
  usage_limit: z.number().int().min(1, "Must be at least 1").optional(),
  valid_from: z.string().min(1, "Start date required"),
  valid_until: z.string().optional(),
  active: z.boolean(),
  description: z.string().optional(),
});

interface DiscountCodeData {
  id?: string;
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  minimum_purchase?: number;
  usage_limit?: number;
  valid_from: string;
  valid_until?: string;
  active: boolean;
  description?: string;
}

interface DiscountCodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  discountCode?: DiscountCodeData;
  onSuccess: () => void;
}

export function DiscountCodeDialog({
  open,
  onOpenChange,
  discountCode,
  onSuccess,
}: DiscountCodeDialogProps) {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState<DiscountCodeData>({
    code: "",
    discount_type: "percentage",
    discount_value: 10,
    minimum_purchase: undefined,
    usage_limit: undefined,
    valid_from: new Date().toISOString().split("T")[0],
    valid_until: "",
    active: true,
    description: "",
  });

  useEffect(() => {
    if (discountCode) {
      setFormData({
        ...discountCode,
        valid_from: discountCode.valid_from?.split("T")[0] || "",
        valid_until: discountCode.valid_until?.split("T")[0] || "",
      });
    } else {
      setFormData({
        code: "",
        discount_type: "percentage",
        discount_value: 10,
        minimum_purchase: undefined,
        usage_limit: undefined,
        valid_from: new Date().toISOString().split("T")[0],
        valid_until: "",
        active: true,
        description: "",
      });
    }
    setErrors({});
  }, [discountCode, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    try {
      const validated = discountCodeSchema.parse(formData);

      setLoading(true);

      const dataToSave = {
        code: validated.code.toUpperCase(),
        active: validated.active,
        discount_type: validated.discount_type,
        discount_value: validated.discount_value,
        usage_limit: validated.usage_limit || null,
        minimum_purchase: validated.minimum_purchase || 0,
        valid_from: validated.valid_from
          ? new Date(validated.valid_from).toISOString()
          : new Date().toISOString(),
        valid_until: validated.valid_until
          ? new Date(validated.valid_until).toISOString()
          : null,
        description: validated.description || null,
      };

      if (discountCode?.id) {
        const { error } = await supabase
          .from("discount_codes")
          .update(dataToSave)
          .eq("id", discountCode.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("discount_codes")
          .insert(dataToSave);

        if (error) throw error;
      }

      toast.success(
        discountCode
          ? "Discount code updated successfully"
          : "Discount code created successfully",
      );
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      if (error instanceof z.ZodError) {
        const fieldErrors: Record<string, string> = {};
        error.issues.forEach((err) => {
          if (err.path[0]) {
            fieldErrors[err.path[0].toString()] = err.message;
          }
        });
        setErrors(fieldErrors);
      } else {
        logger.error("Error saving discount code", error);
        toast.error("Failed to save discount code");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {discountCode ? "Edit Discount Code" : "Create Discount Code"}
          </DialogTitle>
          <DialogDescription>
            {discountCode
              ? "Update the discount code details below"
              : "Create a new discount code for your customers"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="code">
                Code <span className="text-destructive">*</span>
              </Label>
              <Input
                id="code"
                value={formData.code}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    code: e.target.value.toUpperCase(),
                  })
                }
                placeholder="SAVE10"
                maxLength={50}
                disabled={loading}
              />
              {errors.code && (
                <p className="text-sm text-destructive">{errors.code}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="discount_type">
                Type <span className="text-destructive">*</span>
              </Label>
              <Select
                value={formData.discount_type}
                onValueChange={(value: "percentage" | "fixed") =>
                  setFormData({ ...formData, discount_type: value })
                }
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Percentage (%)</SelectItem>
                  <SelectItem value="fixed">Fixed Amount ($)</SelectItem>
                </SelectContent>
              </Select>
              {errors.discount_type && (
                <p className="text-sm text-destructive">
                  {errors.discount_type}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="discount_value">
                {formData.discount_type === "percentage"
                  ? "Percentage"
                  : "Amount"}{" "}
                <span className="text-destructive">*</span>
              </Label>
              <Input
                id="discount_value"
                type="number"
                step="0.01"
                min="0.01"
                max={
                  formData.discount_type === "percentage" ? "100" : undefined
                }
                value={formData.discount_value}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    discount_value: parseFloat(e.target.value) || 0,
                  })
                }
                disabled={loading}
              />
              {errors.discount_value && (
                <p className="text-sm text-destructive">
                  {errors.discount_value}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="minimum_purchase">Minimum Purchase ($)</Label>
              <Input
                id="minimum_purchase"
                type="number"
                step="0.01"
                min="0"
                value={formData.minimum_purchase || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    minimum_purchase: e.target.value
                      ? parseFloat(e.target.value)
                      : undefined,
                  })
                }
                disabled={loading}
              />
              {errors.minimum_purchase && (
                <p className="text-sm text-destructive">
                  {errors.minimum_purchase}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Input
              id="description"
              value={formData.description || ""}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="10% off for new customers"
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="usage_limit">Usage Limit (Optional)</Label>
            <Input
              id="usage_limit"
              type="number"
              min="1"
              value={formData.usage_limit || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  usage_limit: e.target.value
                    ? parseInt(e.target.value, 10)
                    : undefined,
                })
              }
              placeholder="Unlimited"
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">
              Leave empty for unlimited uses
            </p>
            {errors.usage_limit && (
              <p className="text-sm text-destructive">{errors.usage_limit}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="valid_from">
                Valid From <span className="text-destructive">*</span>
              </Label>
              <Input
                id="valid_from"
                type="date"
                value={formData.valid_from}
                onChange={(e) =>
                  setFormData({ ...formData, valid_from: e.target.value })
                }
                disabled={loading}
              />
              {errors.valid_from && (
                <p className="text-sm text-destructive">{errors.valid_from}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="valid_until">Valid Until (Optional)</Label>
              <Input
                id="valid_until"
                type="date"
                value={formData.valid_until}
                onChange={(e) =>
                  setFormData({ ...formData, valid_until: e.target.value })
                }
                min={formData.valid_from}
                disabled={loading}
              />
              <p className="text-xs text-muted-foreground">
                Leave empty for no expiration
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Switch
              id="active"
              checked={formData.active}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, active: checked })
              }
              disabled={loading}
            />
            <Label htmlFor="active" className="cursor-pointer">
              Active
            </Label>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : discountCode ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
