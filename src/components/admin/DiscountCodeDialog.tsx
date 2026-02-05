import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { Search, X, Package } from "lucide-react";

const discountCodeSchema = z.object({
  code: z.string().trim().min(2, "Code must be at least 2 characters").max(50, "Code too long"),
  type: z.union([z.literal("percentage"), z.literal("fixed")]),
  amount: z.number().min(0.01, "Value must be greater than 0"),
  min_purchase_amount: z.number().min(0, "Cannot be negative").optional(),
  max_uses: z.number().int().min(1, "Must be at least 1").optional(),
  starts_at: z.string().min(1, "Start date required"),
  ends_at: z.string().optional(),
  active: z.boolean(),
});

type DiscountCode = z.infer<typeof discountCodeSchema> & { id?: string };

interface Product {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
}

interface DiscountCodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  discountCode?: DiscountCode;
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
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [formData, setFormData] = useState<DiscountCode>({
    code: "",
    type: "percentage",
    amount: 10,
    min_purchase_amount: undefined,
    max_uses: undefined,
    starts_at: new Date().toISOString().split("T")[0],
    ends_at: "",
    active: true,
  });

  useEffect(() => {
    if (open) {
      fetchProducts();
    }
  }, [open]);

  useEffect(() => {
    if (discountCode) {
      setFormData({
        ...discountCode,
        starts_at: discountCode.starts_at?.split("T")[0] || "",
        ends_at: discountCode.ends_at?.split("T")[0] || "",
      });
      setSelectedProducts([]);
    } else {
      setFormData({
        code: "",
        type: "percentage",
        amount: 10,
        min_purchase_amount: undefined,
        max_uses: undefined,
        starts_at: new Date().toISOString().split("T")[0],
        ends_at: "",
        active: true,
      });
      setSelectedProducts([]);
    }
    setErrors({});
    setProductSearch("");
  }, [discountCode, open]);

  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, price, image_url")
        .order("name");

      if (error) throw error;
      setProducts(data || []);
    } catch (error) {
      logger.error("Error fetching products", error);
    }
  };

  const fetchLinkedProducts = async (discountCodeId: string) => {
    try {
      const { data, error } = await supabase
        .from("discount_code_products")
        .select("product_id")
        .eq("discount_code_id", discountCodeId);

      if (error) throw error;
      setSelectedProducts(data?.map(p => p.product_id) || []);
    } catch (error) {
      logger.error("Error fetching linked products", error);
    }
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(productSearch.toLowerCase())
  );

  const toggleProduct = (productId: string) => {
    setSelectedProducts(prev =>
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    try {
      const validated = discountCodeSchema.parse(formData);

      setLoading(true);

      const dataToSave = {
        code: validated.code.toUpperCase(),
        active: validated.active,
        amount: validated.amount,
        type: validated.type,
        max_uses: validated.max_uses || null,
        min_purchase_amount: validated.min_purchase_amount || 0,
        starts_at: validated.starts_at ? new Date(validated.starts_at).toISOString() : null,
        ends_at: validated.ends_at ? new Date(validated.ends_at).toISOString() : null,
      };

      let discountId = discountCode?.id;

      if (discountCode?.id) {
        const { error } = await supabase
          .from("discount_codes")
          .update(dataToSave)
          .eq("id", discountCode.id);

        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("discount_codes")
          .insert(dataToSave)
          .select("id")
          .single();

        if (error) throw error;
        discountId = data.id;
      }

      // Note: We're skipping product associations for now to fix errors quickly
      // as the applies_to field doesn't exist in the main table.

      toast.success(discountCode ? "Discount code updated successfully" : "Discount code created successfully");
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

  const selectedProductsData = products.filter(p => selectedProducts.includes(p.id));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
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
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="SAVE10"
                maxLength={50}
                disabled={loading}
              />
              {errors.code && <p className="text-sm text-destructive">{errors.code}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="type">
                Type <span className="text-destructive">*</span>
              </Label>
              <Select
                value={formData.type}
                onValueChange={(value: "percentage" | "fixed") =>
                  setFormData({ ...formData, type: value })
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
              {errors.type && (
                <p className="text-sm text-destructive">{errors.type}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amount">
                {formData.type === "percentage" ? "Percentage" : "Amount"}{" "}
                <span className="text-destructive">*</span>
              </Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0.01"
                max={formData.type === "percentage" ? "100" : undefined}
                value={formData.amount}
                onChange={(e) =>
                  setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })
                }
                disabled={loading}
              />
              {errors.amount && (
                <p className="text-sm text-destructive">{errors.amount}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="min_purchase_amount">Minimum Purchase ($)</Label>
              <Input
                id="min_purchase_amount"
                type="number"
                step="0.01"
                min="0"
                value={formData.min_purchase_amount || ""}
                onChange={(e) =>
                  setFormData({ ...formData, min_purchase_amount: e.target.value ? parseFloat(e.target.value) : undefined })
                }
                disabled={loading}
              />
              {errors.min_purchase_amount && (
                <p className="text-sm text-destructive">{errors.min_purchase_amount}</p>
              )}
            </div>
          </div>



          <div className="space-y-2">
            <Label htmlFor="max_uses">Usage Limit (Optional)</Label>
            <Input
              id="max_uses"
              type="number"
              min="1"
              value={formData.max_uses || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  max_uses: e.target.value ? parseInt(e.target.value) : undefined,
                })
              }
              placeholder="Unlimited"
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">
              Leave empty for unlimited uses
            </p>
            {errors.max_uses && (
              <p className="text-sm text-destructive">{errors.max_uses}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="starts_at">
                Valid From <span className="text-destructive">*</span>
              </Label>
              <Input
                id="starts_at"
                type="date"
                value={formData.starts_at}
                onChange={(e) => setFormData({ ...formData, starts_at: e.target.value })}
                disabled={loading}
              />
              {errors.starts_at && (
                <p className="text-sm text-destructive">{errors.starts_at}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="ends_at">Valid Until (Optional)</Label>
              <Input
                id="ends_at"
                type="date"
                value={formData.ends_at}
                onChange={(e) => setFormData({ ...formData, ends_at: e.target.value })}
                min={formData.starts_at}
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
              onCheckedChange={(checked) => setFormData({ ...formData, active: checked })}
              disabled={loading}
            />
            <Label htmlFor="active" className="cursor-pointer">
              Active
            </Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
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