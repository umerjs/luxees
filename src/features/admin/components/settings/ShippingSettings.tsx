import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Label } from "@/shared/ui/label";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import { Badge } from "@/shared/ui/badge";
import { Switch } from "@/shared/ui/switch";
import { supabase } from "@/shared/lib/supabase/client";
import { formatCurrency } from "@/shared/lib/utils";
import { logger } from "@/shared/lib/logger";
import { toast } from "sonner";
import { Truck, Plus, Trash2, Edit, Package } from "lucide-react";

interface ShippingMethod {
  id: string;
  name: string;
  description: string | null;
  base_cost: number;
  estimated_days_min: number | null;
  estimated_days_max: number | null;
  active: boolean | null;
}

export function ShippingSettings() {
  const [loading, setLoading] = useState(false);
  const [methods, setMethods] = useState<ShippingMethod[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<Partial<ShippingMethod>>({
    name: "",
    description: "",
    base_cost: 0,
    estimated_days_min: 3,
    estimated_days_max: 7,
    active: true,
  });

  useEffect(() => {
    fetchMethods();
  }, []);

  const fetchMethods = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("shipping_methods")
        .select("*")
        .order("name");

      if (error) throw error;
      setMethods(data || []);
    } catch (error) {
      logger.error("Error fetching shipping methods", error);
      toast.error("Failed to load shipping methods");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveMethod = async () => {
    try {
      if (!editingMethod.name) {
        toast.error("Method name is required");
        return;
      }

      if (editingMethod.id) {
        const { error } = await supabase
          .from("shipping_methods")
          .update({
            name: editingMethod.name,
            description: editingMethod.description,
            base_cost: editingMethod.base_cost || 0,
            estimated_days_min: editingMethod.estimated_days_min,
            estimated_days_max: editingMethod.estimated_days_max,
            active: editingMethod.active,
          })
          .eq("id", editingMethod.id);
        if (error) throw error;
        toast.success("Shipping method updated");
      } else {
        const { error } = await supabase.from("shipping_methods").insert([
          {
            name: editingMethod.name,
            description: editingMethod.description,
            base_cost: editingMethod.base_cost || 0,
            estimated_days_min: editingMethod.estimated_days_min,
            estimated_days_max: editingMethod.estimated_days_max,
            active: editingMethod.active ?? true,
          },
        ]);
        if (error) throw error;
        toast.success("Shipping method created");
      }

      setDialogOpen(false);
      fetchMethods();
      setEditingMethod({
        name: "",
        description: "",
        base_cost: 0,
        estimated_days_min: 3,
        estimated_days_max: 7,
        active: true,
      });
    } catch (error) {
      logger.error("Error saving shipping method", error);
      toast.error("Failed to save shipping method");
    }
  };

  const handleDeleteMethod = async (id: string) => {
    if (!confirm("Are you sure you want to delete this shipping method?"))
      return;

    try {
      const { error } = await supabase
        .from("shipping_methods")
        .delete()
        .eq("id", id);
      if (error) throw error;
      toast.success("Shipping method deleted");
      fetchMethods();
    } catch (error) {
      toast.error("Failed to delete shipping method");
    }
  };

  const handleToggleActive = async (id: string, active: boolean) => {
    try {
      const { error } = await supabase
        .from("shipping_methods")
        .update({ active })
        .eq("id", id);
      if (error) throw error;
      setMethods(methods.map((m) => (m.id === id ? { ...m, active } : m)));
      toast.success(`Shipping method ${active ? "enabled" : "disabled"}`);
    } catch (error) {
      toast.error("Failed to update shipping method");
    }
  };

  if (loading) return <div className="p-4">Loading shipping methods...</div>;

  return (
    <Card className="border-border dark:border-border shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-amber-500" />
            Shipping Methods
          </CardTitle>
          <CardDescription>
            Configure shipping options and rates
          </CardDescription>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button
              onClick={() =>
                setEditingMethod({
                  name: "",
                  description: "",
                  base_cost: 0,
                  estimated_days_min: 3,
                  estimated_days_max: 7,
                  active: true,
                })
              }
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Method
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingMethod.id
                  ? "Edit Shipping Method"
                  : "New Shipping Method"}
              </DialogTitle>
              <DialogDescription>
                Configure shipping rates and delivery times.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label>Method Name</Label>
                <Input
                  value={editingMethod.name || ""}
                  onChange={(e) =>
                    setEditingMethod({ ...editingMethod, name: e.target.value })
                  }
                  placeholder="e.g. Standard Shipping, Express"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input
                  value={editingMethod.description || ""}
                  onChange={(e) =>
                    setEditingMethod({
                      ...editingMethod,
                      description: e.target.value,
                    })
                  }
                  placeholder="e.g. Free shipping on orders over PKR 5000"
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Base Cost (PKR)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editingMethod.base_cost || 0}
                    onChange={(e) =>
                      setEditingMethod({
                        ...editingMethod,
                        base_cost: Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Min Days</Label>
                  <Input
                    type="number"
                    min="1"
                    value={editingMethod.estimated_days_min || ""}
                    onChange={(e) =>
                      setEditingMethod({
                        ...editingMethod,
                        estimated_days_min: Number(e.target.value) || null,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Max Days</Label>
                  <Input
                    type="number"
                    min="1"
                    value={editingMethod.estimated_days_max || ""}
                    onChange={(e) =>
                      setEditingMethod({
                        ...editingMethod,
                        estimated_days_max: Number(e.target.value) || null,
                      })
                    }
                  />
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="method-active"
                  checked={editingMethod.active ?? true}
                  onCheckedChange={(checked) =>
                    setEditingMethod({ ...editingMethod, active: checked })
                  }
                />
                <Label htmlFor="method-active">Active</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveMethod}>Save Method</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {methods.map((method) => (
            <div
              key={method.id}
              className="flex items-center justify-between p-4 border rounded-lg bg-muted/50"
            >
              <div className="flex items-center gap-4">
                <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                  <Package className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-sm">{method.name}</h4>
                    <Badge variant={method.active ? "default" : "secondary"}>
                      {formatCurrency(method.base_cost)}
                    </Badge>
                    {!method.active && (
                      <Badge variant="outline" className="text-xs">
                        Disabled
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {method.description ||
                      `${method.estimated_days_min}-${method.estimated_days_max} business days`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={method.active ?? true}
                  onCheckedChange={(checked) =>
                    handleToggleActive(method.id, checked)
                  }
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setEditingMethod(method);
                    setDialogOpen(true);
                  }}
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-red-500 hover:text-red-600 hover:bg-red-500/10"
                  onClick={() => handleDeleteMethod(method.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
          {methods.length === 0 && (
            <div className="text-center py-6 text-muted-foreground">
              No shipping methods defined. Add one to get started.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
