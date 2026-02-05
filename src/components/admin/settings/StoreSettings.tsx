import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Store, Save } from "lucide-react";

interface TaxRate {
  id: string;
  name: string;
  rate: number;
  country: string;
  state: string | null;
  active: boolean | null;
}

export function StoreSettings() {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
  const [newTaxRate, setNewTaxRate] = useState({
    name: "",
    rate: 0,
    country: "US",
    state: "",
  });

  // Store info is managed via environment/branding
  const [storeInfo] = useState({
    store_name: "Luxee Store",
    store_email: "support@luxee.com",
    currency: "PKR",
  });

  useEffect(() => {
    fetchTaxRates();
  }, []);

  const fetchTaxRates = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("tax_rates")
        .select("*")
        .order("country");

      if (error) throw error;
      setTaxRates(data || []);
    } catch (error) {
      console.error("Error fetching tax rates:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTaxRate = async () => {
    if (!newTaxRate.name || newTaxRate.rate <= 0) {
      toast.error("Please enter a valid tax name and rate");
      return;
    }

    try {
      setSaving(true);
      const { error } = await supabase.from("tax_rates").insert([{
        name: newTaxRate.name,
        rate: newTaxRate.rate,
        country: newTaxRate.country,
        state: newTaxRate.state || null,
        active: true,
      }]);

      if (error) throw error;

      toast.success("Tax rate added successfully");
      setNewTaxRate({ name: "", rate: 0, country: "US", state: "" });
      fetchTaxRates();
    } catch (error) {
      console.error("Error adding tax rate:", error);
      toast.error("Failed to add tax rate");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTaxRate = async (id: string) => {
    try {
      const { error } = await supabase.from("tax_rates").delete().eq("id", id);
      if (error) throw error;
      toast.success("Tax rate deleted");
      fetchTaxRates();
    } catch (error) {
      toast.error("Failed to delete tax rate");
    }
  };

  if (loading) {
    return <div className="p-4">Loading settings...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Store Info Card */}
      <Card className="border-slate-200 dark:border-slate-700 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Store className="h-5 w-5 text-indigo-500" />
            Store Information
          </CardTitle>
          <CardDescription>
            Basic store information and branding
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="storeName">Store Name</Label>
              <Input
                id="storeName"
                value={storeInfo.store_name}
                disabled
                className="bg-slate-50"
              />
              <p className="text-xs text-muted-foreground">Contact support to change store name</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="storeEmail">Support Email</Label>
              <Input
                id="storeEmail"
                type="email"
                value={storeInfo.store_email}
                disabled
                className="bg-slate-50"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="currency">Currency</Label>
              <Select value={storeInfo.currency} disabled>
                <SelectTrigger className="bg-slate-50">
                  <SelectValue placeholder="Select currency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PKR">Pakistani Rupee (PKR)</SelectItem>
                  <SelectItem value="USD">US Dollar (USD)</SelectItem>
                  <SelectItem value="EUR">Euro (EUR)</SelectItem>
                  <SelectItem value="GBP">British Pound (GBP)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tax Rates Card */}
      <Card className="border-slate-200 dark:border-slate-700 shadow-sm">
        <CardHeader>
          <CardTitle>Tax Configuration</CardTitle>
          <CardDescription>
            Manage tax rates for different regions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Existing Tax Rates */}
          {taxRates.length > 0 && (
            <div className="space-y-2">
              <Label>Current Tax Rates</Label>
              <div className="space-y-2">
                {taxRates.map((rate) => (
                  <div key={rate.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                    <div>
                      <span className="font-medium">{rate.name}</span>
                      <span className="text-muted-foreground ml-2">({rate.country}{rate.state ? `, ${rate.state}` : ''})</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-semibold">{rate.rate}%</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-600"
                        onClick={() => handleDeleteTaxRate(rate.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Add New Tax Rate */}
          <div className="border-t pt-4">
            <Label className="mb-3 block">Add New Tax Rate</Label>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="taxName" className="text-xs">Name</Label>
                <Input
                  id="taxName"
                  value={newTaxRate.name}
                  onChange={(e) => setNewTaxRate({ ...newTaxRate, name: e.target.value })}
                  placeholder="e.g. Sales Tax"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="taxRate" className="text-xs">Rate (%)</Label>
                <Input
                  id="taxRate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={newTaxRate.rate}
                  onChange={(e) => setNewTaxRate({ ...newTaxRate, rate: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="taxCountry" className="text-xs">Country</Label>
                <Input
                  id="taxCountry"
                  value={newTaxRate.country}
                  onChange={(e) => setNewTaxRate({ ...newTaxRate, country: e.target.value })}
                  placeholder="US"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="taxState" className="text-xs">State (Optional)</Label>
                <Input
                  id="taxState"
                  value={newTaxRate.state}
                  onChange={(e) => setNewTaxRate({ ...newTaxRate, state: e.target.value })}
                  placeholder="CA"
                />
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <Button onClick={handleAddTaxRate} disabled={saving}>
                {saving ? "Adding..." : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Add Tax Rate
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
